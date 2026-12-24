import { type Browser, chromium, expect, type Page, test, webkit } from "@playwright/test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");

function hasWrapped(): boolean {
  if (!existsSync(OUT)) return false;
  return readdirSync(OUT)
    .filter((name) => /^\d{4}$/.test(name))
    .some((season) => existsSync(join(OUT, season, "wrapped.json")));
}

const WRAPPED = hasWrapped();
const MAIN_HOME_GZIP_BYTES = 475077;
const GROWTH_LIMIT_BYTES = 1024;
const SIZES = [
  { width: 390, height: 660, browser: "webkit" },
  { width: 810, height: 980, browser: "webkit" },
  { width: 1080, height: 740, browser: "webkit" },
  { width: 1280, height: 800, browser: "chromium" },
] as const;

let server: { url: string; close: () => Promise<void> };
const browsers: Partial<Record<"webkit" | "chromium", Browser>> = {};
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server?.close();
  for (const name of ["webkit", "chromium"] as const) {
    await browsers[name]?.close();
    delete browsers[name];
  }
});

async function openHome(size: (typeof SIZES)[number]): Promise<Page> {
  browsers[size.browser] ??= await (size.browser === "webkit" ? webkit : chromium).launch();
  const context = await browsers[size.browser]!.newContext({
    viewport: { width: size.width, height: size.height },
    hasTouch: size.width < 1000,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto(`${server.url}/`);
  await expect(page.getByRole("button", { name: /Fantasy Season Wrapped/ })).toBeVisible();
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
  return page;
}

function layoutFaults(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const boxes: { el: Element; rect: DOMRect; text: string }[] = [];
    const shown = (el: Element, rect: DOMRect): DOMRect => {
      let [left, top, right, bottom] = [rect.left, rect.top, rect.right, rect.bottom];
      for (let up = el.parentElement; up; up = up.parentElement) {
        if (getComputedStyle(up).overflow === "visible") continue;
        const clip = up.getBoundingClientRect();
        [left, top] = [Math.max(left, clip.left), Math.max(top, clip.top)];
        [right, bottom] = [Math.min(right, clip.right), Math.min(bottom, clip.bottom)];
      }
      return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
    };
    for (const el of document.querySelectorAll(".wr-home *")) {
      const own = [...el.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== "",
      );
      if (!own) continue;
      for (const whole of el.getClientRects()) {
        const rect = shown(el, whole);
        if (rect.width > 1 && rect.height > 1)
          boxes.push({ el, rect, text: el.textContent!.trim().slice(0, 40) });
      }
    }
    const faults: string[] = boxes.length < 8 ? [`only ${boxes.length} text boxes`] : [];
    const edge = document.documentElement.clientWidth;
    for (const box of boxes)
      if (box.rect.right > edge + 0.5 || box.rect.left < -0.5)
        faults.push(`"${box.text}" leaves the page`);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (x > 1 && y > 1) faults.push(`"${a.text}" overlaps "${b.text}"`);
      }
    for (const art of document.querySelectorAll(".wr-tile-art")) {
      const box = art.getBoundingClientRect();
      for (const text of boxes) {
        const x = Math.min(box.right, text.rect.right) - Math.max(box.left, text.rect.left);
        const y = Math.min(box.bottom, text.rect.bottom) - Math.max(box.top, text.rect.top);
        if (x > 1 && y > 1) faults.push(`"${text.text}" sits on the outline year`);
      }
    }
    if (document.documentElement.scrollWidth > edge)
      faults.push(`the page scrolls sideways by ${document.documentElement.scrollWidth - edge}px`);
    return faults;
  });
}

test("the JavaScript that / loads before a deck opens grows at most 1 KB over main", async () => {
  test.skip(!WRAPPED, "this build has no wrapped.json");
  browsers.webkit ??= await webkit.launch();
  const context = await browsers.webkit.newContext({ viewport: { width: 390, height: 660 } });
  const page = await context.newPage();
  const sizes: Promise<number>[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() !== "script") return;
    sizes.push(
      response
        .body()
        .then((body) => gzipSync(body).length)
        .catch(() => 0),
    );
  });
  await page.goto(`${server.url}/`, { waitUntil: "networkidle" });
  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0);
  console.log(`/ loads ${sizes.length} scripts, ${total} B gzip; main ${MAIN_HOME_GZIP_BYTES} B`);
  expect(total - MAIN_HOME_GZIP_BYTES).toBeLessThanOrEqual(GROWTH_LIMIT_BYTES);
  await context.close();
});

for (const size of SIZES)
  test(`the Wrapped home fits ${size.width}x${size.height} in ${size.browser} with no overlap`, async () => {
    test.skip(!WRAPPED, "this build has no wrapped.json");
    const page = await openHome(size);
    expect(await page.getByRole("textbox").count()).toBe(0);
    expect(await layoutFaults(page)).toEqual([]);
    for (const name of [/^Your \d{4} Fantasy Season Wrapped$/, /^\d{4} .+ Wrapped$/]) {
      const box = (await page.getByRole("button", { name }).boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await page.context().close();
  });

test("the button of Your team opens the team picker first, then the deck of the pick", async () => {
  test.skip(!WRAPPED, "this build has no wrapped.json");
  const page = await openHome(SIZES[0]);
  await page.getByRole("button", { name: /^Your \d{4} Fantasy Season Wrapped$/ }).tap();
  const picker = page.getByRole("dialog", { name: "Which team is yours?" });
  await expect(picker).toBeVisible();
  const rows = picker.getByRole("radiogroup");
  await rows.evaluate((group) => {
    for (const rise of group.getAnimations({ subtree: true })) {
      rise.effect!.updateTiming({ delay: 0, duration: 600 });
      rise.currentTime = 0;
    }
  });
  await rows.evaluate((group) =>
    Promise.all(group.getAnimations({ subtree: true }).map((rise) => rise.finished)),
  );
  const first = picker.getByRole("radio").first();
  const name = (await first.textContent())!.replace(/\s*\d+-\d+.*$/, "").trim();
  await first.tap();
  await expect(
    page.getByRole("dialog", { name: new RegExp(`^Wrapped: ${name} \\d{4}$`) }),
  ).toBeVisible();
  await expect(page).toHaveURL(/[?&]wrapped=\d+/);
  await page.context().close();
});

test("a season with no wrapped.json keeps its home and shows no Wrapped button", async () => {
  test.skip(WRAPPED, "this build has wrapped.json");
  browsers.webkit ??= await webkit.launch();
  const context = await browsers.webkit.newContext({ viewport: { width: 390, height: 660 } });
  const page = await context.newPage();
  await page.goto(`${server.url}/`);
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("button", { name: /Fantasy Season Wrapped/ })).toHaveCount(0);
  await context.close();
});
