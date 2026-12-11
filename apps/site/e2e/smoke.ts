/**
 * The checks of the smoke run of the verify skill. scripts/verify/smoke.mjs drives the recipe of each picked feature at
 * the smoke sizes, in the light theme, and these checks fail a size: a page error, a console error, an API error, a call
 * to a foreign local server, or an overlap of two texts.
 */
import { devices, type BrowserContextOptions, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/* One size of a smoke run: its name in the CLI, its name in the log, its browser, and its context. */
export type Size = {
  id: "phone" | "tablet" | "tablet-wide" | "desktop";
  name: string;
  browser: "webkit" | "chromium";
  width: number;
  context: BrowserContextOptions;
};

// The iPhone and iPad profiles with no browser type, because the size names its own browser.
const { defaultBrowserType: _phoneBrowser, ...phone } = devices["iPhone 15"];
const { defaultBrowserType: _tabletBrowser, ...tablet } = devices["iPad Pro 11"];

/*
 * The two smoke sizes of each feature: the iPhone in WebKit at 390x660, the screen that Safari leaves under its bars, and the
 * desktop at 1280x800. The acceptance rounds of the evidence runner keep their own sizes.
 */
const PHONE: Size = {
  id: "phone",
  name: "390x660",
  browser: "webkit",
  width: 390,
  context: { ...phone, viewport: { width: 390, height: 660 } },
};
const DESKTOP: Size = {
  id: "desktop",
  name: "1280x800",
  browser: "chromium",
  width: 1280,
  context: { viewport: { width: 1280, height: 800 } },
};

/* The two iPad sizes of a layout feature, in WebKit as on an iPad: upright at 810x980, and on its side at 1080x740. */
const TABLETS: readonly Size[] = [
  {
    id: "tablet",
    name: "810x980",
    browser: "webkit",
    width: 810,
    context: { ...tablet, viewport: { width: 810, height: 980 } },
  },
  {
    id: "tablet-wide",
    name: "1080x740",
    browser: "webkit",
    width: 1080,
    context: { ...tablet, viewport: { width: 1080, height: 740 } },
  },
];

/*
 * The sizes of one feature. A feature that calls Claude runs once, on the iPhone, so a smoke run costs a few cents, and
 * the Claude flag wins over the layout flag. A layout feature adds the two iPad sizes between the iPhone and the desktop.
 */
export function sizesOf(feature: { claude: boolean; layout: boolean }): readonly Size[] {
  if (feature.claude) return [PHONE];
  return feature.layout ? [PHONE, ...TABLETS, DESKTOP] : [PHONE, DESKTOP];
}

/* The smoke run uses the light theme only. */
export const THEME = "light";

/* Two text boxes overlap when they share more than this many px on each axis. Less is the touch of two near lines. */
const OVERLAP_PX = 2;

/* The folder name of a feature: its name in lower case, with a hyphen for each run of other characters. */
export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/*
 * Whether the build of the client has Trades closed. The client build writes the value into the generated client values, so
 * the run reads that file and never the clock.
 */
export function tradesClosedOf(clientValuesFile: string): boolean {
  const match = /"tradesClosed": (true|false)/.exec(readFileSync(clientValuesFile, "utf8"));
  if (!match) throw new Error(`${clientValuesFile}: no tradesClosed value`);
  return match[1] === "true";
}

/*
 * Finds the first two texts that overlap on the page, and names each one. A text is the box of each line of a visible
 * text node, cut to the boxes of its ancestors that clip it. Two texts of one element never count. While a modal layer
 * shows, such as a Stop card of the Tour or a sheet, only the texts inside it count: the layer makes the page under it
 * inert and covers it by design, so a text of the page under the layer is no text that a person reads then.
 */
export async function findOverlap(page: Page): Promise<string | null> {
  return page.evaluate((limit) => {
    type Box = { owner: Element; top: number; bottom: number; left: number; right: number };
    const describe = (element: Element) => {
      const id = element.id ? `#${element.id}` : "";
      const text = (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
      return `<${element.tagName.toLowerCase()}${id}> "${text}"`;
    };
    // The clip box of an element: the box of the element and of each ancestor with an overflow that is not visible, cut
    // together. The element counts too, so the 1 px box of a screen-reader text clips its own text away.
    const clipOf = (element: Element) => {
      let clip = { top: -Infinity, bottom: Infinity, left: -Infinity, right: Infinity };
      for (
        let at: Element | null = element;
        at && at !== document.documentElement;
        at = at.parentElement
      ) {
        const style = getComputedStyle(at);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const box = at.getBoundingClientRect();
        clip = {
          top: Math.max(clip.top, box.top),
          bottom: Math.min(clip.bottom, box.bottom),
          left: Math.max(clip.left, box.left),
          right: Math.min(clip.right, box.right),
        };
      }
      return clip;
    };
    // The open modal layers, by the layer rule of the front door: an element with aria-modal="true" that shows.
    const layers = [...document.querySelectorAll('[aria-modal="true"]')].filter((layer) =>
      layer.checkVisibility(),
    );
    const boxes: Box[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owner = node.parentElement;
      if (!owner || !node.textContent?.trim() || owner.closest("script, style, noscript")) continue;
      if (!owner.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (layers.length > 0 && !layers.some((layer) => layer.contains(owner))) continue;
      const clip = clipOf(owner);
      // A glyph box can be taller than the line height, so with tight leading two lines of one paragraph share a few px.
      // Each line keeps only its line height, cut evenly from the top and the bottom. A line height of "normal" cuts none.
      const lineHeight = parseFloat(getComputedStyle(owner).lineHeight);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) {
        const trim = Number.isNaN(lineHeight) ? 0 : Math.max(0, (line.height - lineHeight) / 2);
        const box = {
          owner,
          top: Math.max(line.top + trim, clip.top),
          bottom: Math.min(line.bottom - trim, clip.bottom),
          left: Math.max(line.left, clip.left),
          right: Math.min(line.right, clip.right),
        };
        if (box.bottom - box.top > limit && box.right - box.left > limit) boxes.push(box);
      }
    }
    boxes.sort((a, b) => a.top - b.top);
    for (const [index, a] of boxes.entries()) {
      for (const b of boxes.slice(index + 1)) {
        if (b.top >= a.bottom - limit) break;
        if (a.owner === b.owner) continue;
        const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const down = Math.min(a.bottom, b.bottom) - b.top;
        if (across > limit && down > limit) return `${describe(a.owner)} and ${describe(b.owner)}`;
      }
    }
    return null;
  }, OVERLAP_PX);
}

/*
 * Listens on the page for each cause that fails a size, from the first load, so an error before the first command still
 * fails the size. The list fills while the page runs.
 */
export function watchPage(page: Page, site: string, api: string): string[] {
  const causes: string[] = [];
  page.on("pageerror", (error) => causes.push(`page error: ${error.message}`));
  page.on("console", (message) => {
    if (
      message.type() !== "error" ||
      isOtherHostLoad(message.text(), message.location().url, site, api) ||
      isWebKitViewportKey(message.text())
    )
      return;
    causes.push(`console error: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.url().startsWith(api) && response.status() >= 400) {
      causes.push(
        `API error: ${response.status()} ${response.request().method()} ${response.url()}`,
      );
    }
  });
  page.on("request", (request) => {
    if (isForeignLocal(request.url(), site, api))
      causes.push(`foreign local call: ${request.method()} ${request.url()}`);
  });
  page.on("requestfailed", (request) => {
    if (request.url().startsWith(api))
      causes.push(
        `API error: ${request.method()} ${request.url()} failed: ${request.failure()?.errorText}`,
      );
  });
  return causes;
}

/*
 * WebKit logs this exact line for the viewport key interactive-widget. Chrome on Android uses that key, so the site
 * keeps it. The log is no fault of the page. A different console error still fails the size.
 */
const WEBKIT_VIEWPORT_KEY =
  'Viewport argument key "interactive-widget" not recognized and ignored.';

function isWebKitViewportKey(text: string): boolean {
  return text === WEBKIT_VIEWPORT_KEY;
}

/*
 * Whether a console error is the load log of a file of another host, such as a headshot of the CDN of Sleeper. The site
 * swaps a failed image of another host for its default, so the log is no fault of the page. A failed file of the site or
 * of the API still fails the size.
 */
function isOtherHostLoad(text: string, from: string, site: string, api: string): boolean {
  return (
    text.startsWith("Failed to load resource") &&
    from !== "" &&
    !from.startsWith(site) &&
    !from.startsWith(api)
  );
}

/* The host names of this machine. A server on one of them is a server of this run or of another session. */
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"];

/*
 * Whether a request goes to a local server that is not the site or the API of this run. Another session can run its
 * own site or API on this machine, and a call to it tests the code of that session, so the call fails the size.
 */
function isForeignLocal(target: string, site: string, api: string): boolean {
  const { hostname, origin, protocol } = new URL(target);
  if (!protocol.startsWith("http") || !LOCAL_HOSTS.includes(hostname)) return false;
  return origin !== new URL(site).origin && origin !== new URL(api).origin;
}
