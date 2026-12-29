import { DARK_CLASS, THEME_KEY, type Theme } from "@cpc/design/lib/theme";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const PROSE_SELECTOR = "p, [data-prose]";
export const PROSE_MIN_PX = 16;
export const OTHER_MIN_PX = 11;
export const TARGET_MIN_PX = 44;
const TARGET_SELECTOR =
  "a[href], button, input:not([type=hidden]), select, textarea, summary, label[for], [role=button], [role=link], [role=tab]";
const PROXY_CONTROL_SELECTOR = `${TARGET_SELECTOR}, [role=radio], [role=checkbox], [role=switch]`;

export const HERO_SELECTOR = 'section:has(> [aria-hidden="true"] > [data-hero-art="texture"])';
export const HERO_MIN_RATIO = 4.5;
const PIXEL_REASONS = ["bgImage", "bgGradient", "bgOverlap", "shortTextContent"];
const BAND_REASON = "elmPartiallyObscuring";

export type TextScan = { failures: string[]; prose: number; other: number };
export type TargetScan = { failures: string[]; exempt: string[]; proxies: string[] };

const LIMITS = {
  proseSelector: PROSE_SELECTOR,
  proseMin: PROSE_MIN_PX,
  otherMin: OTHER_MIN_PX,
  targetSelector: TARGET_SELECTOR,
  targetMin: TARGET_MIN_PX,
  proxyControlSelector: PROXY_CONTROL_SELECTOR,
  heroSelector: HERO_SELECTOR,
};

// WARNING: Playwright sends this function to the page as source, so it cannot call any helper outside itself.
type InPage = {
  scan: "text" | "targets" | "scroll" | "words" | "heroes";
  limits: typeof LIMITS;
  scope?: string;
};

function inPage({ scan, limits, scope }: InPage): unknown {
  const describe = (el: Element) => {
    const cls =
      typeof el.className === "string" && el.className.trim()
        ? `.${el.className.trim().split(/\s+/)[0]}`
        : "";
    const text = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `${el.tagName.toLowerCase()}${cls} "${text}"`;
  };
  const visible = (el: Element) => {
    const box = el.getBoundingClientRect();
    return getComputedStyle(el).visibility !== "hidden" && box.width > 0 && box.height > 0;
  };

  if (scan === "scroll") {
    const root = document.documentElement;
    if (root.scrollWidth <= root.clientWidth) return [];
    const clipped = (el: Element) => {
      for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
        if (getComputedStyle(up).overflowX !== "visible") return true;
      }
      return false;
    };
    let widest: Element | null = null;
    let right = 0;
    for (const el of document.body.querySelectorAll("*")) {
      const edge = el.getBoundingClientRect().right;
      if (edge >= right && !clipped(el)) {
        widest = el;
        right = edge;
      }
    }
    const culprit = widest ? `, widest is ${describe(widest)} at ${Math.round(right)}px` : "";
    return [
      `the page scrolls sideways: ${root.scrollWidth}px wide in ${root.clientWidth}px${culprit}`,
    ];
  }

  if (scan === "words") {
    const failures: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      const text = node.textContent ?? "";
      if (!el || !text.trim() || !visible(el)) continue;
      for (const match of text.matchAll(/[^\s-]+-*/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const tops = [...range.getClientRects()]
          .filter((box) => box.width > 0)
          .map((box) => Math.round(box.top));
        const lines = new Set(tops).size;
        if (lines > 1)
          failures.push(`${describe(el)}: the word "${match[0]}" breaks over ${lines} lines`);
      }
    }
    return failures;
  }

  if (scan === "heroes") {
    const root = scope === undefined ? document.body : document.querySelector(scope);
    const heroes = [...document.querySelectorAll(limits.heroSelector)].filter(
      (hero) => root !== null && root.contains(hero) && visible(hero),
    );
    const probe = document.createElement("canvas").getContext("2d")!;
    const rgba = (color: string) => {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = color;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    // WARNING: Chrome resolves content attr() to a quoted string, and text after a slash is alt text that the screen never draws.
    const drawsText = (content: string) => {
      for (const [token, text] of content.matchAll(/"((?:[^"\\]|\\.)*)"|\//g)) {
        if (token === "/") return false;
        if (text !== "") return true;
      }
      return false;
    };
    return heroes.map((hero, h) => {
      (hero as HTMLElement).dataset.floorHero = String(h);
      for (const el of hero.querySelectorAll<HTMLElement>("*")) {
        if (drawsText(getComputedStyle(el, "::before").content)) el.dataset.floorBefore = "";
        if (drawsText(getComputedStyle(el, "::after").content)) el.dataset.floorAfter = "";
      }
      const texts = new Map<Element, number[][]>();
      const walker = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim() || el.closest("svg") || !visible(el)) continue;
        const clips: DOMRect[] = [];
        for (let up: Element | null = el; up && up !== hero.parentElement; up = up.parentElement) {
          const style = getComputedStyle(up);
          if (style.overflowX !== "visible" || style.overflowY !== "visible")
            clips.push(up.getBoundingClientRect());
        }
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const line of range.getClientRects()) {
          let [left, top, right, bottom] = [line.left, line.top, line.right, line.bottom];
          for (const clip of clips) {
            [left, top] = [Math.max(left, clip.left), Math.max(top, clip.top)];
            [right, bottom] = [Math.min(right, clip.right), Math.min(bottom, clip.bottom)];
          }
          if (right - left < 2 || bottom - top < 2) continue;
          texts.set(el, [
            ...(texts.get(el) ?? []),
            [left + scrollX, top + scrollY, right - left, bottom - top],
          ]);
        }
      }
      const list = [...texts].flatMap(([el, boxes]) => {
        let opacity = 1;
        for (
          let up: Element | null = el;
          up && up !== document.documentElement;
          up = up.parentElement
        )
          opacity *= parseFloat(getComputedStyle(up).opacity);
        if (opacity === 0) return [];
        (el as HTMLElement).dataset.floorText = "";
        const [r, g, b, a] = rgba(getComputedStyle(el).color);
        return [{ label: describe(el), color: [r, g, b, a * opacity], boxes }];
      });
      const name = hero.getAttribute("aria-label") ?? describe(hero);
      return { name, texts: list };
    });
  }

  if (scan === "targets") {
    const failures: string[] = [];
    const exempt: string[] = [];
    const proxies: string[] = [];
    const size = (box: DOMRect) => `${Math.round(box.width)}x${Math.round(box.height)}px`;
    for (const el of document.querySelectorAll(limits.targetSelector)) {
      if (!visible(el)) continue;
      if (el.tagName === "A" && el.closest(limits.proseSelector)) {
        exempt.push(describe(el));
        continue;
      }
      const control = el.previousElementSibling;
      const proxy =
        el.tagName === "INPUT" &&
        el.getAttribute("aria-hidden") === "true" &&
        el.getAttribute("tabindex") === "-1" &&
        getComputedStyle(el).pointerEvents === "none";
      if (
        proxy &&
        control !== null &&
        control.matches(limits.proxyControlSelector) &&
        visible(control)
      ) {
        const box = control.getBoundingClientRect();
        if (box.width >= limits.targetMin && box.height >= limits.targetMin) {
          proxies.push(`${describe(el)} is the form proxy of ${describe(control)} at ${size(box)}`);
          continue;
        }
      }
      const box = el.getBoundingClientRect();
      if (box.width < limits.targetMin || box.height < limits.targetMin) {
        failures.push(
          `${describe(el)} is ${size(box)}, under the tap floor of ${limits.targetMin}px`,
        );
      }
    }
    return { failures, exempt, proxies };
  }

  const failures: string[] = [];
  const seen = new Map<Element, boolean>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!el || seen.has(el) || !node.textContent?.trim() || !visible(el)) continue;
    const prose = el.closest(limits.proseSelector) !== null;
    seen.set(el, prose);
    const size = parseFloat(getComputedStyle(el).fontSize);
    const min = prose ? limits.proseMin : limits.otherMin;
    if (size < min) {
      failures.push(
        `${describe(el)} is ${size}px, under the ${prose ? "prose" : "other text"} floor of ${min}px`,
      );
    }
  }
  const tiers = [...seen.values()];
  return { failures, prose: tiers.filter(Boolean).length, other: tiers.filter((p) => !p).length };
}

export async function scanText(page: Page): Promise<TextScan> {
  return (await page.evaluate<unknown, InPage>(inPage, {
    scan: "text",
    limits: LIMITS,
  })) as TextScan;
}

export async function scanTargets(page: Page): Promise<TargetScan> {
  return (await page.evaluate<unknown, InPage>(inPage, {
    scan: "targets",
    limits: LIMITS,
  })) as TargetScan;
}

export async function scanScroll(page: Page): Promise<string[]> {
  return (await page.evaluate<unknown, InPage>(inPage, {
    scan: "scroll",
    limits: LIMITS,
  })) as string[];
}

export async function scanWords(page: Page): Promise<string[]> {
  return (await page.evaluate<unknown, InPage>(inPage, {
    scan: "words",
    limits: LIMITS,
  })) as string[];
}

type HeroText = { label: string; color: number[]; boxes: number[][] };
type HeroScan = { name: string; texts: HeroText[] };

async function axeContrast(page: Page, scope?: string): Promise<string[]> {
  const builder = new AxeBuilder({ page }).withRules(["color-contrast"]);
  const result = await (scope === undefined ? builder : builder.include(scope)).analyze();
  const reason = (node: (typeof result.incomplete)[number]["nodes"][number]) =>
    [...node.any, ...node.all, ...node.none]
      .map((check) => (check.data as { messageKey?: string } | null)?.messageKey)
      .find(Boolean);
  const candidates = result.incomplete
    .flatMap((rule) => rule.nodes)
    .filter((node) => PIXEL_REASONS.includes(reason(node) ?? ""));
  const inHero = await page.evaluate(
    ([targets, selector]) =>
      targets.map((target) => {
        const node = target.length === 1 ? document.querySelector(target[0]) : null;
        return node !== null && node.closest(selector) !== null && node.closest("svg") === null;
      }),
    [candidates.map((node) => node.target.map(String)), HERO_SELECTOR] as const,
  );
  const handed = new Set(candidates.filter((_, i) => inHero[i]));
  const banded = result.incomplete
    .flatMap((rule) => rule.nodes)
    .filter((node) => reason(node) === BAND_REASON && node.target.length === 1);
  const onBand = await page.evaluate(
    ([targets]) => {
      const canvas = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
      const opaque = (color: string) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        return canvas.getImageData(0, 0, 1, 1).data[3] === 255;
      };
      return targets.map((target) => {
        const node = document.querySelector(target);
        if (node === null || window.scrollY === 0) return false;
        let band: Element | null = null;
        for (let el: Element | null = node; el !== null; el = el.parentElement) {
          const style = getComputedStyle(el);
          if (style.opacity !== "1") return false;
          if (band === null && (style.position === "sticky" || style.position === "fixed"))
            band = el;
        }
        if (band === null) return false;
        const style = getComputedStyle(band);
        return style.backgroundImage === "none" && opaque(style.backgroundColor);
      });
    },
    [banded.map((node) => String(node.target[0]))] as const,
  );
  const atTop = banded.filter((_, i) => onBand[i]);
  for (const node of atTop) handed.add(node);
  const lines = (kind: string, items: typeof result.violations, skip: Set<unknown>) =>
    items.flatMap((rule) =>
      rule.nodes
        .filter((node) => !skip.has(node))
        .map((node) =>
          `${kind}: ${node.target.join(" ")} ${node.failureSummary ?? rule.help}`.replace(
            /\s+/g,
            " ",
          ),
        ),
    );
  const found = [
    ...lines("violation", result.violations, handed),
    ...lines("incomplete", result.incomplete, handed),
  ];
  if (atTop.length === 0) return found;
  const scroll = await page.evaluate(() => {
    const at = { left: window.scrollX, top: window.scrollY };
    window.scrollTo({ left: 0, top: 0, behavior: "instant" });
    return at;
  });
  const again = await atTop
    .reduce(
      (top, node) => top.include(String(node.target[0])),
      new AxeBuilder({ page }).withRules(["color-contrast"]),
    )
    .analyze();
  await page.evaluate((at) => window.scrollTo({ ...at, behavior: "instant" }), scroll);
  return [
    ...found,
    ...lines("violation", again.violations, new Set()),
    ...lines("incomplete", again.incomplete, new Set()),
  ];
}

// WARNING: A Playwright full-page shot draws the sticky top band at the current scroll, so the scan runs at the top.
export async function scanHeroPixels(page: Page, scope?: string): Promise<string[]> {
  const scroll = await page.evaluate(() => [scrollX, scrollY] as const);
  try {
    await page.evaluate(() => scrollTo({ left: 0, top: 0, behavior: "instant" }));
    return await scanHeroPixelsHere(page, scope);
  } finally {
    await page.evaluate(([left, top]) => scrollTo({ left, top, behavior: "instant" }), scroll);
  }
}

async function scanHeroPixelsHere(page: Page, scope?: string): Promise<string[]> {
  const heroes = (await page.evaluate<unknown, InPage>(inPage, {
    scan: "heroes",
    limits: LIMITS,
    scope,
  })) as HeroScan[];
  if (heroes.length === 0) return [];
  const hide = await page.addStyleTag({
    content:
      "[data-floor-text] { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } " +
      "[data-floor-before]::before, [data-floor-after]::after { visibility: hidden !important; }",
  });
  try {
    // WARNING: The browser paints the style change only after two animation frames, so the screenshot waits for both.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    const shot = await page.screenshot({ fullPage: true, caret: "hide" });
    const rated = await page.evaluate(rateHeroText, { png: shot.toString("base64"), heroes });
    const failures: string[] = [];
    for (const [h, hero] of heroes.entries()) {
      const read = rated[h].flatMap((text) => (text.ratio === null ? [] : [text.ratio]));
      if (read.length === 0) {
        failures.push(`pixel: hero "${hero.name}": the pixel scan finds no text`);
        continue;
      }
      console.log(
        `pixel scan: hero "${hero.name}": ${read.length} texts, worst ${Math.min(...read).toFixed(2)}:1`,
      );
      for (const [t, text] of rated[h].entries()) {
        if (text.ratio === null || text.ratio >= HERO_MIN_RATIO) continue;
        failures.push(
          `pixel: hero "${hero.name}" ${hero.texts[t].label} is ${text.ratio.toFixed(2)}:1 on ${text.pixel}, under ${HERO_MIN_RATIO}:1`,
        );
      }
    }
    return failures;
  } finally {
    await hide.evaluate((el) => (el as Element).remove());
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>(
        "[data-floor-hero], [data-floor-text], [data-floor-before], [data-floor-after]",
      )) {
        delete el.dataset.floorHero;
        delete el.dataset.floorText;
        delete el.dataset.floorBefore;
        delete el.dataset.floorAfter;
      }
    });
  }
}

async function rateHeroText({ png, heroes }: { png: string; heroes: HeroScan[] }) {
  const bytes = Uint8Array.from(atob(png), (ch) => ch.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  const canvas = new OffscreenCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const scale = devicePixelRatio;
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (r: number, g: number, b: number) =>
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  const hex = (r: number, g: number, b: number) =>
    "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const rate = ({ color: [tr, tg, tb, alpha], boxes }: HeroText) => {
    let ratio: number | null = null;
    let pixel = "";
    for (const [x, y, w, h] of boxes) {
      const left = Math.max(0, Math.floor(x * scale));
      const top = Math.max(0, Math.floor(y * scale));
      const right = Math.min(image.width, Math.ceil((x + w) * scale));
      const bottom = Math.min(image.height, Math.ceil((y + h) * scale));
      if (right <= left || bottom <= top) continue;
      const data = ctx.getImageData(left, top, right - left, bottom - top).data;
      for (let k = 0; k < data.length; k += 4) {
        const [br, bg, bb] = [data[k], data[k + 1], data[k + 2]];
        const text = luminance(
          tr * alpha + br * (1 - alpha),
          tg * alpha + bg * (1 - alpha),
          tb * alpha + bb * (1 - alpha),
        );
        const ground = luminance(br, bg, bb);
        const r = (Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05);
        if (ratio === null || r < ratio) {
          ratio = r;
          pixel = hex(br, bg, bb);
        }
      }
    }
    return { ratio, pixel };
  };
  return heroes.map((hero) => hero.texts.map(rate));
}

export async function scanContrast(page: Page, scope?: string): Promise<string[]> {
  return [...(await axeContrast(page, scope)), ...(await scanHeroPixels(page, scope))];
}

export async function scanContrastInSteps(page: Page, scope?: string): Promise<string[]> {
  const listSelector = '[role="dialog"] ul';
  const metrics = await page.evaluate(
    ([selector]) => {
      const list = document.querySelector(selector);
      return list
        ? {
            overflow: list.scrollHeight > list.clientHeight,
            height: list.clientHeight,
            max: list.scrollHeight - list.clientHeight,
            rows: list.children.length,
          }
        : null;
    },
    [listSelector],
  );
  if (metrics === null || !metrics.overflow) return scanContrast(page, scope);

  const failures = new Set<string>();
  const incomplete = new Map<number, string[]>();
  const cleared = new Set<number>();
  const step = Math.max(1, Math.floor(metrics.height / 2));
  for (let top = 0; ; top = Math.min(top + step, metrics.max)) {
    const inView = await page.evaluate(
      ([selector, scrollTop]) => {
        const list = document.querySelector(selector) as HTMLElement;
        list.scrollTop = scrollTop;
        const box = list.getBoundingClientRect();
        return ([...list.children] as HTMLElement[]).flatMap((row, index) => {
          const rect = row.getBoundingClientRect();
          return rect.top >= box.top && rect.bottom <= box.bottom ? [index + 1] : [];
        });
      },
      [listSelector, top] as const,
    );
    const reported = new Set<number>();
    for (const line of await axeContrast(page, scope)) {
      const row = /^(violation|incomplete): li:nth-child\((\d+)\) > /.exec(line);
      if (row === null || row[1] === "violation") failures.add(line);
      if (row === null) continue;
      reported.add(Number(row[2]));
      if (row[1] === "incomplete")
        incomplete.set(Number(row[2]), [...(incomplete.get(Number(row[2])) ?? []), line]);
    }
    for (const row of inView) if (!reported.has(row)) cleared.add(row);
    if (top >= metrics.max) break;
  }
  await page.evaluate(
    ([selector]) => ((document.querySelector(selector) as HTMLElement).scrollTop = 0),
    [listSelector],
  );
  for (const [row, lines] of incomplete)
    if (!cleared.has(row)) for (const line of lines) failures.add(line);
  for (let row = 1; row <= metrics.rows; row++)
    if (!cleared.has(row))
      failures.add(`row ${row} of the scrolled list was never judged in full view`);
  for (const line of await scanHeroPixels(page, scope)) failures.add(line);
  return [...failures];
}

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export type AxeScan = { violations: string[]; incomplete: string[] };

export async function scanAxe(page: Page, scope?: string): Promise<AxeScan> {
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  const result = await (scope === undefined ? builder : builder.include(scope)).analyze();
  const lines = (kind: string, items: typeof result.violations) =>
    items.flatMap((rule) =>
      rule.nodes.map((node) =>
        `${kind}: ${node.target.join(" ")} ${rule.id}: ${node.failureSummary ?? rule.help}`.replace(
          /\s+/g,
          " ",
        ),
      ),
    );
  return {
    violations: lines("violation", result.violations),
    incomplete: lines("incomplete", result.incomplete),
  };
}

const ROSTER_IDS = Array.from({ length: 32 }, (_, index) => index + 1);

export async function renameTeams(page: Page, name: string): Promise<void> {
  const answers = {
    rosters: ROSTER_IDS.map((id) => ({ roster_id: id, owner_id: String(id) })),
    users: ROSTER_IDS.map((id) => ({ user_id: String(id), display_name: name })),
  };
  for (const [path, json] of Object.entries(answers))
    await page.route(`https://api.sleeper.app/v1/league/*/${path}`, (route) =>
      route.fulfill({ json, headers: { "access-control-allow-origin": "*" } }),
    );
}

const ANIMATION_WAIT_CAP_MS = 5_000;

export async function openPage(page: Page, url: string, theme: Theme): Promise<void> {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    THEME_KEY,
    theme,
  ] as const);
  await page.goto(url);
  const html = page.locator("html");
  const dark = new RegExp(`(^|\\s)${DARK_CLASS}(\\s|$)`);
  await (theme === "dark" ? expect(html).toHaveClass(dark) : expect(html).not.toHaveClass(dark));
  await page.evaluate(
    (cap) =>
      Promise.race([
        Promise.all(
          document
            .getAnimations()
            .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
            .map((animation) => animation.finished.catch(() => undefined)),
        ),
        new Promise((done) => setTimeout(done, cap)),
      ]),
    ANIMATION_WAIT_CAP_MS,
  );
}
