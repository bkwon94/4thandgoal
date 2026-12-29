import { type Browser, type Page, devices, expect, test } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
const PLAYER_PICTURE = join(OUT, "images", "headshot-default.svg");

test.use({ browserName: "webkit" });

const { defaultBrowserType: _browser, ...IPHONE } = devices["iPhone 13"];
const SIZES = [
  { name: "phone 390x660", context: { ...IPHONE, viewport: { width: 390, height: 660 } } },
  { name: "tablet 810x980", context: { viewport: { width: 810, height: 980 } } },
  { name: "tablet 1080x740", context: { viewport: { width: 1080, height: 740 } } },
  { name: "desktop 1280x800", context: { viewport: { width: 1280, height: 800 } } },
];

function deckKeys(): string[] {
  const seasons = existsSync(OUT) ? readdirSeasons() : [];
  const file = seasons.map((season) => join(OUT, season, "wrapped.json")).find(existsSync);
  if (!file) return [];
  const wrapped = JSON.parse(readFileSync(file, "utf8")) as {
    managers: { team: { roster_id: number } }[];
  };
  return ["league", ...wrapped.managers.map((deck) => String(deck.team.roster_id))];
}

function readdirSeasons(): string[] {
  return readdirSync(OUT).filter((name) => /^\d{4}$/.test(name));
}

function faultsOfCard(): string[] {
  const card = document.querySelector('.wr-card[data-role="current"]');
  if (!card) return ["no card shows"];
  const name = (element: Element) =>
    `${card.querySelector(".wr-card-in")?.getAttribute("data-id")} ${element.tagName.toLowerCase()}.${String(element.getAttribute("class") ?? "").split(" ")[0]} "${(element.textContent ?? "").trim().slice(0, 30)}"`;
  const inside = (r: DOMRect, box: DOMRect) =>
    r.left >= box.left - 1 &&
    r.right <= box.right + 1 &&
    r.top >= box.top - 1 &&
    r.bottom <= box.bottom + 1;
  const hit = (a: DOMRect, b: DOMRect) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const shown = (element: Element) =>
    !element.closest(".sr-only, .wr-dg, svg *, .wr-slab") &&
    getComputedStyle(element).visibility !== "hidden" &&
    element.getBoundingClientRect().width > 0;
  const nearCircle = (r: DOMRect, circle: DOMRect) => {
    const radius = circle.width / 2;
    const [x, y] = [circle.left + radius, circle.top + radius];
    const dx = x - Math.max(r.left, Math.min(x, r.right));
    const dy = y - Math.max(r.top, Math.min(y, r.bottom));
    return Math.hypot(dx, dy) < radius + 4;
  };
  const faults: string[] = [];
  const box = card.getBoundingClientRect();
  const elements = [...card.querySelectorAll("*")].filter(shown);
  for (const element of elements) {
    if (!inside(element.getBoundingClientRect(), box))
      faults.push(`leaves the card: ${name(element)}`);
  }
  const viz = card.querySelector<HTMLElement>(".wr-viz");
  if (!viz) return [...faults, "no data area"];
  if (viz.scrollHeight > viz.clientHeight + 1) {
    faults.push(`the data area overflows by ${viz.scrollHeight - viz.clientHeight} px`);
  }
  const area = viz.getBoundingClientRect();
  for (const element of [...viz.querySelectorAll("*")].filter(shown)) {
    if (!inside(element.getBoundingClientRect(), area))
      faults.push(`leaves the data area: ${name(element)}`);
  }
  const texts = elements.filter((element) =>
    [...element.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    ),
  );
  texts.forEach((a, index) => {
    for (const b of texts.slice(index + 1)) {
      if (a.contains(b) || b.contains(a)) continue;
      if (hit(a.getBoundingClientRect(), b.getBoundingClientRect())) {
        faults.push(`text on text: ${name(a)} and ${name(b)}`);
      }
    }
  });
  const discs = [...card.querySelectorAll(".wr-disc")].map((disc) => disc.getBoundingClientRect());
  for (const text of texts) {
    if (discs.some((disc) => nearCircle(text.getBoundingClientRect(), disc))) {
      faults.push(`text on a headshot: ${name(text)}`);
    }
  }
  const lineOf = (glyphs: DOMRect, element: Element) => {
    const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
    const height = Number.isFinite(lineHeight)
      ? Math.min(glyphs.height, lineHeight)
      : glyphs.height;
    const middle = glyphs.top + glyphs.height / 2;
    return new DOMRect(glyphs.left, middle - height / 2, glyphs.width, height);
  };
  const opaque = (element: Element) => {
    for (let node: Element | null = element; node && node !== card; node = node.parentElement) {
      if (Number(getComputedStyle(node).opacity) < 0.05) return false;
    }
    return true;
  };
  const lines: { rect: DOMRect; block: Element; text: string }[] = [];
  for (const element of texts.filter(opaque)) {
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const glyphs of range.getClientRects()) {
        if (glyphs.width < 0.5 || glyphs.height < 0.5) continue;
        lines.push({
          rect: lineOf(glyphs, element),
          block: element.closest("p, h1, h2, h3") ?? element,
          text: `${name(element)} line "${node.textContent.trim().slice(0, 24)}"`,
        });
      }
    }
  }
  const touch = (a: DOMRect, b: DOMRect) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const related = (a: Element, b: Element) => a === b || a.contains(b) || b.contains(a);
  const marks = [...card.querySelectorAll("[data-mark]")]
    .filter((mark) => shown(mark) && opaque(mark))
    .map((mark) => ({ mark, rect: mark.getBoundingClientRect() }));
  lines.forEach((line, index) => {
    if (!inside(line.rect, box)) faults.push(`a text line leaves the card: ${line.text}`);
    for (const other of lines.slice(index + 1)) {
      if (!related(line.block, other.block) && touch(line.rect, other.rect)) {
        faults.push(`a text line touches a text line: ${line.text} and ${other.text}`);
      }
    }
    for (const { mark, rect } of marks) {
      if (!related(line.block, mark) && touch(line.rect, rect)) {
        faults.push(`a text line touches a mark: ${line.text} and ${name(mark)}`);
      }
    }
  });
  const id = card.querySelector(".wr-card-in")?.getAttribute("data-id");
  if (id === "L4" || id === "L5") {
    const blocks = Object.entries({
      title: ".wr-head",
      hero: '[data-block="hero"]',
      visual: '[data-block="visual"]',
      text: ".wr-text",
    }).flatMap(([block, selector]) => {
      const rects = [...card.querySelectorAll(selector)]
        .filter(shown)
        .map((element) => element.getBoundingClientRect());
      if (rects.length === 0) return [];
      return [
        {
          block,
          top: Math.min(...rects.map((r) => r.top)),
          bottom: Math.max(...rects.map((r) => r.bottom)),
          left: Math.min(...rects.map((r) => r.left)),
          right: Math.max(...rects.map((r) => r.right)),
        },
      ];
    });
    if (blocks.length < 4) faults.push(`${id} has ${blocks.length} of the 4 blocks`);
    blocks.forEach((a, index) => {
      for (const b of blocks.slice(index + 1)) {
        const gap = Math.max(
          b.top - a.bottom,
          a.top - b.bottom,
          b.left - a.right,
          a.left - b.right,
        );
        if (gap < 23.5)
          faults.push(
            `${id} gap of ${gap.toFixed(1)} px between the ${a.block} and the ${b.block}`,
          );
      }
    });
  }
  const chrome = [...document.querySelectorAll(".wr-bars, .wr-close")].map((element) =>
    element.getBoundingClientRect(),
  );
  for (const text of texts) {
    if (chrome.some((part) => hit(text.getBoundingClientRect(), part))) {
      faults.push(`text under the bars or the close button: ${name(text)}`);
    }
  }
  return faults;
}

async function faultsOfDeck(page: Page, url: string, key: string): Promise<string[]> {
  await page.goto(`${url}/?wrapped=${key}`);
  await expect(page.getByTestId("wrapped-player")).toBeVisible();
  const count = await page.locator(".wr-bar").count();
  const faults: string[] = [];
  for (let number = 1; number <= count; number++) {
    await expect(page.getByRole("group", { name: `Card ${number} of ${count}` })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.wr-card[data-role="current"]').evaluate((card) =>
      Promise.all(
        card
          .getAnimations({ subtree: true })
          .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
          .map((animation) => animation.finished),
      ),
    );
    let last: string[] = [];
    await expect
      .poll(async () => (last = await page.evaluate(faultsOfCard)), { timeout: 3000 })
      .toEqual([])
      .catch(() => faults.push(...last.map((fault) => `deck ${key}, card ${number}: ${fault}`)));
    if (number < count) await page.keyboard.press("ArrowRight");
  }
  return faults;
}

async function faultsAt(
  browser: Browser,
  size: (typeof SIZES)[number],
  url: string,
  keys: string[],
) {
  const context = await browser.newContext({ ...size.context, reducedMotion: "reduce" });
  await context.route("https://sleepercdn.com/**", (route) =>
    route.fulfill({ path: PLAYER_PICTURE }),
  );
  const page = await context.newPage();
  const faults: string[] = [];
  for (const key of keys) faults.push(...(await faultsOfDeck(page, url, key)));
  await context.close();
  return faults;
}

const KEYS = deckKeys();

for (const size of SIZES) {
  test(`each card of each Wrapped deck fits at ${size.name}, data area included`, async ({
    browser,
  }) => {
    test.skip(KEYS.length === 0, "this build has no wrapped.json");
    test.setTimeout(240_000);
    const server = await serveDir(OUT);
    try {
      expect(await faultsAt(browser, size, server.url, KEYS)).toEqual([]);
    } finally {
      await server.close();
    }
  });
}
