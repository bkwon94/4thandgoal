import { type Browser, expect, type Page, test } from "@playwright/test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");

function hasWrapped(): boolean {
  if (!existsSync(OUT)) return false;
  return readdirSync(OUT)
    .filter((name) => /^\d{4}$/.test(name))
    .some((season) => existsSync(join(OUT, season, "wrapped.json")));
}

export const WRAPPED = hasWrapped();
export const SIZES = [
  { width: 390, height: 660, browser: "webkit" },
  { width: 810, height: 980, browser: "webkit" },
  { width: 1080, height: 740, browser: "webkit" },
  { width: 1280, height: 800, browser: "chromium" },
] as const;
type Size = (typeof SIZES)[number];

export function serveHome(): () => string {
  let server: { url: string; close: () => Promise<void> };
  test.beforeAll(async () => {
    server = await serveDir(OUT);
  });
  test.afterAll(async () => {
    await server?.close();
  });
  return () => server.url;
}

export async function openHome(browser: Browser, url: string, size: Size): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    hasTouch: size.width < 1000,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto(`${url}/`);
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

export function fitTests(browserName: Size["browser"], url: () => string) {
  for (const size of SIZES.filter((size) => size.browser === browserName))
    test(`the Wrapped home fits ${size.width}x${size.height} in ${size.browser} with no overlap`, async ({
      browser,
    }) => {
      test.skip(!WRAPPED, "this build has no wrapped.json");
      const page = await openHome(browser, url(), size);
      expect(await page.getByRole("textbox").count()).toBe(0);
      expect(await layoutFaults(page)).toEqual([]);
      for (const name of [/^Your \d{4} Fantasy Season Wrapped$/, /^\d{4} .+ Wrapped$/]) {
        const box = (await page.getByRole("button", { name }).boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await page.context().close();
    });
}
