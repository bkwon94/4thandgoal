/**
 * The layout of each playoff week of the static export in out/ of the current CLIENT: no two texts overlap and the page
 * has no sideways scroll, at the phone, the two tablet, and the desktop sizes, in both themes. The phone runs in WebKit.
 * It also holds the size probe of a playoff week page. An export with no playoff week skips each test.
 */
import { THEME_KEY, type Theme } from "@cpc/design/lib/theme";
import { type Browser, chromium, expect, test, type Page, webkit } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");

/* The route of each week page of the export with the playoff edition. */
function playoffRoutes(): string[] {
  if (!existsSync(OUT)) return [];
  return readdirSync(OUT)
    .filter((season) => /^\d{4}$/.test(season))
    .flatMap((season) =>
      readdirSync(join(OUT, season))
        .filter((week) => /^week-\d{2}$/.test(week))
        .filter((week) => {
          const file = join(OUT, season, week, "page.json");
          return existsSync(file) && JSON.parse(readFileSync(file, "utf8")).edition === "playoff";
        })
        .map((week) => `/${season}/${week}/`),
    );
}

const ROUTES = playoffRoutes();
const THEMES: readonly Theme[] = ["light", "dark"];
const SIZES = [
  { width: 390, height: 660, browser: "webkit" },
  { width: 810, height: 980, browser: "webkit" },
  { width: 1080, height: 740, browser: "webkit" },
  { width: 1280, height: 800, browser: "chromium" },
] as const;

/* The size limit of a week page: the gzip -9 size of its HTML. The week 14 page of cpc is 26.2 KB. */
const PAGE_LIMIT_KB = 35;

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server?.close();
});

/* Each pair of visible text boxes of the page that overlap, and each text box past the right edge of the view. A text
   box is an element with its own text. A box inside another, such as a name inside its row, is not a pair. */
function layoutFaults(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const boxes: { el: Element; rect: DOMRect; text: string }[] = [];
    for (const el of document.querySelectorAll("main *")) {
      const own = [...el.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== "",
      );
      if (!own || el.closest(".sr-only, [hidden]")) continue;
      for (const rect of el.getClientRects())
        if (rect.width > 1 && rect.height > 1)
          boxes.push({ el, rect, text: el.textContent!.trim().slice(0, 40) });
    }
    const faults: string[] = boxes.length < 50 ? [`only ${boxes.length} text boxes in main`] : [];
    const edge = document.documentElement.clientWidth;
    for (const box of boxes)
      if (box.rect.right > edge + 0.5) faults.push(`"${box.text}" ends past the right edge`);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (x > 1 && y > 1) faults.push(`"${a.text}" overlaps "${b.text}"`);
      }
    if (document.documentElement.scrollWidth > edge)
      faults.push(`the page scrolls sideways by ${document.documentElement.scrollWidth - edge}px`);
    return faults;
  });
}

/* Each header of a bracket that breaks onto a second line: a round title, or the header of a place game. */
function wrappedHeaders(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("[data-bracket-header]")].flatMap((header) => {
      const parts = [...header.children].filter((part) => part.getBoundingClientRect().height > 1);
      const tops = new Set(parts.map((part) => Math.round(part.getBoundingClientRect().top)));
      const tall = parts.some(
        (part) =>
          part.getBoundingClientRect().height > parseFloat(getComputedStyle(part).lineHeight) * 1.5,
      );
      return tops.size > 1 || tall ? [`"${header.textContent}" wraps`] : [];
    }),
  );
}

/* Each line between two rounds that ends in the air, from the tablet tier. The elbow of a pair meets in the middle of
   the pair, and the line into the fed game starts where the elbow is and at the height of the middle of its box. */
function looseLines(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const faults: string[] = [];
    const line = (game: Element, kind: string) => {
      const el = game.querySelector(`:scope > [data-line="${kind}"]`);
      const box = el?.getBoundingClientRect();
      return box && box.width > 0 && box.height > 0 ? box : null;
    };
    for (const tree of document.querySelectorAll('ul[aria-label="The tree"]')) {
      const columns = [...tree.children].map((column) => [
        ...column.querySelectorAll("[data-tree-game]"),
      ]);
      for (let index = 0; index + 1 < columns.length; index++) {
        const [games, fed] = [columns[index], columns[index + 1]];
        for (const game of games)
          if (line(game, "out") === null)
            faults.push(`a game of column ${index + 1} has no line out`);
        if (fed.length * 2 !== games.length) continue;
        for (let pair = 0; pair < fed.length; pair++) {
          const top = line(games[pair * 2], "elbow");
          const bottom = line(games[pair * 2 + 1], "elbow");
          const into = line(fed[pair], "in");
          const box = fed[pair].firstElementChild!.getBoundingClientRect();
          const middle = box.top + box.height / 2;
          if (top === null || bottom === null || into === null) {
            faults.push(`the elbow into column ${index + 2} is missing`);
            continue;
          }
          if (Math.abs(top.bottom - bottom.top) > 1.5)
            faults.push(
              `the elbow of column ${index + 1} has a gap of ${bottom.top - top.bottom}px`,
            );
          if (Math.abs(top.bottom - middle) > 1.5)
            faults.push(
              `the elbow of column ${index + 1} meets ${top.bottom - middle}px off the middle of the box it feeds`,
            );
          if (
            Math.abs(into.top - middle) > 1.5 ||
            Math.abs(into.left - top.left) > 1.5 ||
            Math.abs(into.right - box.left) > 1.5
          )
            faults.push(`the line into column ${index + 2} does not join the elbow and the box`);
        }
      }
    }
    return faults;
  });
}

for (const size of SIZES) {
  // The engine of a size is a launch of its own, because a describe group cannot change the browser of its tests.
  test.describe(`playoff week at ${size.width}x${size.height}`, () => {
    let browser: Browser;
    test.beforeAll(async () => {
      browser = await (size.browser === "webkit" ? webkit : chromium).launch();
    });
    test.afterAll(async () => {
      await browser?.close();
    });
    for (const route of ROUTES)
      for (const theme of THEMES)
        test(`${route} has no overlap and no sideways scroll, ${theme}`, async () => {
          const context = await browser.newContext({
            viewport: { width: size.width, height: size.height },
            reducedMotion: "reduce",
          });
          const page = await context.newPage();
          await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
            THEME_KEY,
            theme,
          ] as const);
          await page.goto(server.url + route);
          await expect(page.getByRole("region", { name: "Winners bracket" })).toBeVisible();
          // Each card with a recap opens, so the open panels count too.
          for (const head of await page
            .locator('button[aria-controls^="recap-"]:not([aria-label])')
            .all())
            await head.click();
          const faults = [...(await layoutFaults(page)), ...(await wrappedHeaders(page))];
          if (size.width >= 640) faults.push(...(await looseLines(page)));
          await context.close();
          expect(faults).toEqual([]);
        });
  });
}

test("each playoff week page is at most 35 KB of HTML after gzip -9", () => {
  test.skip(ROUTES.length === 0, "the export holds no playoff week");
  for (const route of ROUTES) {
    const html = readFileSync(join(OUT, route, "index.html"));
    const kb = gzipSync(html, { level: 9 }).length / 1024;
    console.log(`${route}: ${kb.toFixed(1)} KB after gzip -9`);
    expect(kb, route).toBeLessThanOrEqual(PAGE_LIMIT_KB);
  }
});
