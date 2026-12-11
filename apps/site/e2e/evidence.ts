/**
 * The shared parts of a run on a local API: the local API URL, the env of a build against it, the start of a browser, and
 * the full-page shot. The smoke run, the launch of the CLI verify, and its shot --full use them.
 */
import type { Browser, BrowserType, Page } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { crc32, deflateSync, inflateSync } from "node:zlib";

/* The longest reveal of the site, with its stagger, in ms. The shot waits this long after the scroll pass. */
const SETTLE_MS = 1200;

/*
 * The local API of make -C apps/api api-evidence with its default port, for the route stubs of the grade-bar project.
 * A smoke run and a launch of the CLI verify start their own API on a free port instead.
 * LOCAL_API_URL moves it to a local API on another port, when a second API already holds port 8080.
 */
export const LOCAL_API = process.env.LOCAL_API_URL ?? "http://localhost:8080";

/*
 * The default port of a site server for the local API. The API answers only the origins it allows, and
 * make -C apps/api api-evidence allows EVIDENCE_ORIGIN when the caller sets no API_ORIGIN. A smoke run and a launch of the
 * CLI verify serve on a free port.
 */
export const EVIDENCE_PORT = 4173;
export const EVIDENCE_ORIGIN = `http://127.0.0.1:${EVIDENCE_PORT}`;

/*
 * The env of the build of one client against a local API: the caller env, the client, and always the API URL. The build
 * bakes the API URL into the export, and with no value the site calls the production API. A run must never call
 * production, so the build always sets this URL.
 */
export function buildEnv(
  client: string,
  api: string,
  env: Partial<NodeJS.ProcessEnv> = process.env,
): NodeJS.ProcessEnv {
  // The types of Next mark NODE_ENV as required, but a build of the site sets it itself.
  return { ...env, CLIENT: client, NEXT_PUBLIC_API_URL: api } as NodeJS.ProcessEnv;
}

/* Starts one browser and logs the start, so the log of a run shows each browser start. */
export async function startBrowser(
  type: BrowserType,
  log: (line: string) => void,
): Promise<Browser> {
  const browser = await type.launch();
  log(`browser ${type.name()}: start`);
  return browser;
}

/*
 * Scrolls the page down one half screen at a time to the end, then back to the scroll position it started at. A section
 * that reveals on scroll plays only when it enters the viewport, and a full-page shot does not scroll, so with no pass it
 * stays hidden. The pass ends where it started, so a shot after a scroll shows the sticky parts in their scrolled state.
 */
async function scrollPass(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const pause = () => new Promise((done) => setTimeout(done, 50));
    const start = window.scrollY;
    const step = Math.max(window.innerHeight / 2, 100);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await pause();
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await pause();
    window.scrollTo(0, start);
  });
  await page.waitForTimeout(SETTLE_MS);
}

/*
 * Takes one full-page shot, after the scroll pass, so each section that reveals on scroll shows. The pass returns to the
 * scroll position before the shot, so the shot shows the page at that position.
 */
export async function takeShot(page: Page, path: string): Promise<void> {
  await scrollPass(page);
  await writePageShot(page, path);
}

/* WebKit throws when a screenshot side is over this many px. */
const SHOT_LIMIT = 32767;

function isShotLimit(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("Cannot take screenshot larger than 32767 pixels on any dimension");
}

type CssBox = { width: number; height: number };

/* The CSS size of the full page. A segment is this size, split so each bitmap side stays within the limit. */
async function pageCssBox(page: Page): Promise<CssBox> {
  return page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body ?? root;
    return {
      width: Math.max(
        body.scrollWidth,
        root.scrollWidth,
        body.offsetWidth,
        root.offsetWidth,
        body.clientWidth,
        root.clientWidth,
      ),
      height: Math.max(
        body.scrollHeight,
        root.scrollHeight,
        body.offsetHeight,
        root.offsetHeight,
        body.clientHeight,
        root.clientHeight,
      ),
    };
  });
}

/* A small shot gives the bitmap scale. WebKit applies this scale to each side of the shot. */
async function bitmapScale(page: Page): Promise<number> {
  const viewport = page.viewportSize();
  const css = Math.max(1, Math.min(8, viewport?.width ?? 8, viewport?.height ?? 8));
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: css, height: css } });
  const scale = shot.readUInt32BE(20) / css;
  return scale > 0 ? scale : 1;
}

/* One band of the page, in CSS px. Each band stays within the WebKit bitmap limit. */
async function captureGrid(page: Page, box: CssBox, maxSide: number): Promise<Buffer[][]> {
  const grid: Buffer[][] = [];
  for (let y = 0; y < box.height; y += maxSide) {
    const row: Buffer[] = [];
    const height = Math.min(maxSide, box.height - y);
    for (let x = 0; x < box.width; x += maxSide) {
      const width = Math.min(maxSide, box.width - x);
      row.push(await page.screenshot({ fullPage: true, clip: { x, y, width, height } }));
    }
    grid.push(row);
  }
  if (grid.length === 0 || grid[0].length === 0) throw new Error("the page has no area to shoot");
  return grid;
}

type Pixels = { width: number; height: number; channels: number; rows: Buffer };

const PNG_CHANNELS: Record<number, number> = { 2: 3, 6: 4 };

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const leftDelta = Math.abs(estimate - left);
  const upDelta = Math.abs(estimate - up);
  const upLeftDelta = Math.abs(estimate - upLeft);
  if (leftDelta <= upDelta && leftDelta <= upLeftDelta) return left;
  if (upDelta <= upLeftDelta) return up;
  return upLeft;
}

/* Adds the PNG predictor back, in place. prior is the row above, or zeros for the first row. */
function unfilter(filter: number, row: Buffer, prior: Buffer, channels: number): void {
  if (filter === 0) return;
  for (let index = 0; index < row.length; index += 1) {
    const left = index >= channels ? row[index - channels] : 0;
    const up = prior[index];
    const upLeft = index >= channels ? prior[index - channels] : 0;
    let predict = 0;
    if (filter === 1) predict = left;
    else if (filter === 2) predict = up;
    else if (filter === 3) predict = (left + up) >> 1;
    else if (filter === 4) predict = paeth(left, up, upLeft);
    else throw new Error(`png filter ${filter}`);
    row[index] = (row[index] + predict) & 255;
  }
}

/* The pixels of one Playwright PNG. Shots are 8-bit RGB or RGBA, with no interlace. */
function decodePng(buf: Buffer): Pixels {
  if (buf.toString("ascii", 12, 16) !== "IHDR") throw new Error("the shot is not a png");
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const depth = buf[24];
  const color = buf[25];
  const channels = PNG_CHANNELS[color];
  if (depth !== 8 || buf[28] !== 0 || channels === undefined) {
    throw new Error(`png depth ${depth} color ${color} interlace ${buf[28]}`);
  }
  const parts: Buffer[] = [];
  let offset = 8;
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const start = offset + 8;
    if (type === "IDAT") parts.push(buf.subarray(start, start + length));
    offset = start + length + 4;
    if (type === "IEND") break;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  if (raw.length < height * (stride + 1)) throw new Error("the shot png is short");
  const rows = Buffer.alloc(height * stride);
  const prior = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const row = Buffer.from(raw.subarray(pos, pos + stride));
    pos += stride;
    unfilter(filter, row, prior, channels);
    prior.set(row);
    row.copy(rows, y * stride);
  }
  return { width, height, channels, rows };
}

function stitchAcross(tiles: Pixels[]): Pixels {
  const height = tiles[0].height;
  const channels = tiles[0].channels;
  for (const tile of tiles) {
    if (tile.height !== height || tile.channels !== channels) {
      throw new Error(`shot tiles do not line up: ${tile.width}x${tile.height}`);
    }
  }
  const width = tiles.reduce((sum, tile) => sum + tile.width, 0);
  const stride = width * channels;
  const rows = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    let x = 0;
    for (const tile of tiles) {
      const source = y * tile.width * channels;
      tile.rows.copy(rows, y * stride + x, source, source + tile.width * channels);
      x += tile.width * channels;
    }
  }
  return { width, height, channels, rows };
}

function stitchDown(tiles: Pixels[]): Pixels {
  const width = tiles[0].width;
  const channels = tiles[0].channels;
  const height = tiles.reduce((sum, tile) => sum + tile.height, 0);
  const rows = Buffer.alloc(height * width * channels);
  let offset = 0;
  for (const tile of tiles) {
    if (tile.width !== width || tile.channels !== channels) {
      throw new Error(`shot tiles do not line up: ${tile.width}x${tile.height}`);
    }
    tile.rows.copy(rows, offset);
    offset += tile.rows.length;
  }
  return { width, height, channels, rows };
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngChunk(type: string, data: Buffer): Buffer {
  const name = Buffer.from(type);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])) >>> 0);
  return Buffer.concat([size, name, data, crc]);
}

function encodePng(image: Pixels): Buffer {
  const stride = image.width * image.channels;
  const raw = Buffer.alloc(image.height * (stride + 1));
  for (let y = 0; y < image.height; y += 1) {
    const at = y * (stride + 1);
    raw[at] = 0;
    image.rows.copy(raw, at + 1, y * stride, y * stride + stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header[8] = 8;
  header[9] = image.channels === 4 ? 6 : 2;
  return Buffer.concat([
    PNG_SIG,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function stitchPng(grid: Buffer[][]): Buffer {
  const rows = grid.map((row) => stitchAcross(row.map((tile) => decodePng(tile))));
  return encodePng(stitchDown(rows));
}

async function writeStitchedShot(page: Page, path: string): Promise<void> {
  const box = await pageCssBox(page);
  const scale = await bitmapScale(page);
  let maxSide = Math.max(1, Math.floor(SHOT_LIMIT / scale));
  for (;;) {
    try {
      writeFileSync(path, stitchPng(await captureGrid(page, box, maxSide)));
      return;
    } catch (error) {
      if (!isShotLimit(error) || maxSide === 1) throw error;
      maxSide = Math.max(1, Math.floor(maxSide / 2));
    }
  }
}

/* Writes one full-page image. When WebKit refuses the bitmap, this function stitches segments into that same file. */
export async function writePageShot(page: Page, path: string): Promise<void> {
  try {
    await page.screenshot({ path, fullPage: true });
  } catch (error) {
    if (!isShotLimit(error)) throw error;
    await writeStitchedShot(page, path);
  }
}
