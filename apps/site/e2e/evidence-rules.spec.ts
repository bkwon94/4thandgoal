/**
 * Proves the full-page shot of takeShot, which the shot --full of the CLI verify takes: a section that reveals on scroll
 * shows, a shot after a scroll shows the page at its scroll position, and a page taller than the WebKit limit gives one
 * image. It also proves the env of a build against a local API.
 */
import { BOOT_SCRIPT, DARK_CLASS } from "@cpc/design/lib/theme";
import {
  chromium,
  devices,
  expect,
  test,
  webkit,
  type Browser,
  type BrowserContextOptions,
} from "@playwright/test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { buildEnv, takeShot } from "./evidence";
import { serveDir } from "./serve";

// The shot --full turns motion on, so the scroll pass, not reduced motion, is what shows a section that reveals on scroll.
test.use({ reducedMotion: "no-preference" });

/* A page in the shape of the site: dark by default, the shipped boot script, and a light and a dark color set. */
function sitePage(body: string): string {
  return `<html class="${DARK_CLASS}"><head><script>${BOOT_SCRIPT}</script><style>
    body { margin: 0; background: #ffffff; color: #111111; }
    html.${DARK_CLASS} body { background: #000000; color: #eeeeee; }
  </style></head><body>${body}</body></html>`;
}

/* A section far below the fold that fades in when it enters the viewport, as the Reveal of the site does. */
const REVEAL_PAGE = sitePage(`<main style="height:3000px">Home</main>
  <section id="late" style="height:400px;background:#ff0000;opacity:0;transition:opacity 0.2s">Late section</section>
  <script>
    new IntersectionObserver((entries, observer) => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.style.opacity = "1"; observer.disconnect(); }
    }).observe(document.getElementById("late"));
  </script>`);

/* The temp roots of the running test. The hook below removes them, so no test cleans up for itself. */
const roots: string[] = [];

test.afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

/* A temp site with one page at the route of each entry, and a folder for the shots. */
async function siteOf(pages: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "evidence-"));
  roots.push(root);
  for (const [path, html] of Object.entries(pages)) {
    mkdirSync(join(root, "site", path), { recursive: true });
    writeFileSync(join(root, "site", path, "index.html"), html);
  }
  return { root, server: await serveDir(join(root, "site")) };
}

/* The color of one pixel of a PNG as [r, g, b]. The browser decodes the file, so the test needs no image package. */
async function pixel(
  page: import("@playwright/test").Page,
  file: string,
  x: number,
  y: number,
): Promise<number[]> {
  const data = readFileSync(file).toString("base64");
  return page.evaluate(
    async ({ data, x, y }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return [...context.getImageData(x, y, 1, 1).data.slice(0, 3)];
    },
    { data, x, y },
  );
}

test("a section that reveals on scroll shows in the full-page shot", async ({ browser, page }) => {
  const { root, server } = await siteOf({ "": REVEAL_PAGE });
  const shooter = await browser.newPage({ viewport: { width: 375, height: 900 } });
  try {
    await shooter.goto(`${server.url}/`);
    await takeShot(shooter, join(root, "shot.png"));
  } finally {
    await shooter.close();
    await server.close();
  }
  // The late section sits at 3000px to 3400px. Shown, it is red; hidden, the page background shows through.
  expect(await pixel(page, join(root, "shot.png"), 100, 3200)).toEqual([255, 0, 0]);
});

/*
 * A page with a fixed band, as the sticky dock and the chapter rail of the site. The band reads window.scrollY on each
 * scroll: it is red at the top, with "Top", and blue below the top, with "Scrolled".
 */
const STICKY_PAGE =
  sitePage(`<div id="band" style="position:fixed;top:0;left:0;right:0;height:100px;background:#ff0000">Top</div>
  <main style="height:4000px"></main>
  <script>
    const band = document.getElementById("band");
    addEventListener("scroll", () => {
      band.style.background = window.scrollY > 0 ? "#0000ff" : "#ff0000";
      band.textContent = window.scrollY > 0 ? "Scrolled" : "Top";
    });
  </script>`);

test("a shot after a scroll shows the page at its scroll position, not at the top", async ({
  browser,
  page,
}) => {
  const { root, server } = await siteOf({ sticky: STICKY_PAGE });
  const shooter = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    await shooter.goto(`${server.url}/sticky/`);
    await takeShot(shooter, join(root, "top.png"));
    await shooter.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await takeShot(shooter, join(root, "end.png"));
  } finally {
    await shooter.close();
    await server.close();
  }
  const band = async (name: string) => {
    // The full-page shot draws the fixed band where the viewport sits. The band is 100px high, so a row every 100px meets it.
    const rows = [];
    for (let y = 50; y < 4000; y += 100) rows.push(await pixel(page, join(root, name), 300, y));
    return rows;
  };
  expect(await band("top.png")).toContainEqual([255, 0, 0]);
  expect(await band("top.png")).not.toContainEqual([0, 0, 255]);
  expect(await band("end.png")).toContainEqual([0, 0, 255]);
  expect(await band("end.png")).not.toContainEqual([255, 0, 0]);
});

test("the evidence build calls the API of its run, even when the caller env names the production API", () => {
  const env = buildEnv("norcal", "http://127.0.0.1:51234", {
    NEXT_PUBLIC_API_URL: "https://api.4thandgoal.app",
    HOME: "/home/reader",
  });
  expect(env).toMatchObject({
    CLIENT: "norcal",
    NEXT_PUBLIC_API_URL: "http://127.0.0.1:51234",
    HOME: "/home/reader",
  });
});

/* WebKit refuses a screenshot whose bitmap is over this many px on one side. */
const SHOT_LIMIT = 32767;

/* The top band is red. The bottom band is blue. Both ends of the shot must keep that color. */
const BAND = 100;
const TOP = [255, 0, 0];
const BOTTOM = [0, 0, 255];

/* A page of cssHeight px. The top band is red and the bottom band is blue. */
function tallPage(cssHeight: number): string {
  const middle = cssHeight - BAND * 2;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;padding:0}</style></head><body>
    <div style="height:${BAND}px;background:#ff0000"></div>
    <div style="height:${middle}px;background:#ffffff"></div>
    <div style="height:${BAND}px;background:#0000ff"></div>
  </body></html>`;
}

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

/* Rebuilds one PNG row. The bytes of row change in place. prior is the row above, or zeros. */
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

type Raster = { width: number; height: number; data: Buffer };

/* The pixels of one PNG. Playwright shots are 8-bit RGB or RGBA, with no interlace. */
function rasterOf(file: string): Raster {
  const buf = readFileSync(file);
  if (buf.toString("ascii", 12, 16) !== "IHDR") throw new Error(`${file} is not a png`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const depth = buf[24];
  const color = buf[25];
  const channels = PNG_CHANNELS[color];
  if (depth !== 8 || buf[28] !== 0 || channels === undefined) {
    throw new Error(`${file}: depth ${depth} color ${color} interlace ${buf[28]}`);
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
  if (raw.length < height * (stride + 1)) throw new Error(`${file}: short png data`);
  const data = Buffer.alloc(width * height * 4);
  const prior = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const row = Buffer.from(raw.subarray(pos, pos + stride));
    pos += stride;
    unfilter(filter, row, prior, channels);
    prior.set(row);
    for (let x = 0; x < width; x += 1) {
      const source = x * channels;
      const dest = (y * width + x) * 4;
      data[dest] = row[source];
      data[dest + 1] = row[source + 1];
      data[dest + 2] = row[source + 2];
      data[dest + 3] = channels === 4 ? row[source + 3] : 255;
    }
  }
  return { width, height, data };
}

function rgbAt(raster: Raster, x: number, y: number): number[] {
  const index = (y * raster.width + x) * 4;
  return [raster.data[index], raster.data[index + 1], raster.data[index + 2]];
}

const { defaultBrowserType: _phoneBrowser, ...phone } = devices["iPhone 15"];

/*
 * Opens one tall page, calls takeShot, and checks the one image.
 * above: the CSS height is over the WebKit limit. below: the CSS height is under it.
 * scale is the device scale of the context. The bitmap side is the CSS size times scale.
 */
async function expectFullPageShot(
  browser: Browser,
  url: string,
  context: BrowserContextOptions,
  dir: string,
  cssHeight: number,
  range: "above" | "below",
  scale: number,
): Promise<void> {
  mkdirSync(dir);
  const opened = await browser.newContext(context);
  try {
    const page = await opened.newPage();
    await page.goto(url);
    const size = await page.evaluate(() =>
      Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0),
    );
    expect(size).toBe(cssHeight);
    if (range === "above") expect(size).toBeGreaterThan(SHOT_LIMIT);
    else expect(size).toBeLessThan(SHOT_LIMIT);
    expect(size * scale).toBeGreaterThan(SHOT_LIMIT);
    const path = join(dir, "shot.png");
    await takeShot(page, path);
    expect(readdirSync(dir)).toEqual(["shot.png"]);
    const raster = rasterOf(path);
    expect(raster.height).toBeGreaterThanOrEqual(Math.round(size * scale) - 2);
    expect(raster.height).toBeGreaterThan(SHOT_LIMIT);
    expect(rgbAt(raster, 4, 0)).toEqual(TOP);
    expect(rgbAt(raster, 4, raster.height - 1)).toEqual(BOTTOM);
  } finally {
    await opened.close();
  }
}

test("takeShot writes one image for a WebKit page taller than 32767 px and Chromium still writes one full-page image", async () => {
  test.setTimeout(120_000);
  const root = mkdtempSync(join(tmpdir(), "evidence-tall-"));
  roots.push(root);
  const site = join(root, "site");
  mkdirSync(join(site, "phone"), { recursive: true });
  writeFileSync(join(site, "index.html"), tallPage(40_000));
  writeFileSync(join(site, "phone", "index.html"), tallPage(12_000));
  const server = await serveDir(site);
  const desktop = { viewport: { width: 480, height: 800 }, deviceScaleFactor: 1 };
  const handset = { ...phone, viewport: { width: 390, height: 660 } };
  expect(handset.deviceScaleFactor).toBe(3);
  const chrome = await chromium.launch();
  const web = await webkit.launch();
  try {
    await expectFullPageShot(
      chrome,
      `${server.url}/`,
      desktop,
      join(root, "chromium"),
      40_000,
      "above",
      1,
    );
    await expectFullPageShot(
      web,
      `${server.url}/`,
      desktop,
      join(root, "webkit"),
      40_000,
      "above",
      1,
    );
    await expectFullPageShot(
      web,
      `${server.url}/phone/`,
      handset,
      join(root, "webkit-phone"),
      12_000,
      "below",
      handset.deviceScaleFactor,
    );
  } finally {
    await web.close();
    await chrome.close();
    await server.close();
  }
});
