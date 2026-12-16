import { devices, type BrowserContextOptions, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { overlappingLines, type TextLine } from "../properties/layout.ts";

export type Size = {
  id: "phone" | "tablet" | "tablet-wide" | "desktop";
  name: string;
  browser: "webkit" | "chromium";
  width: number;
  context: BrowserContextOptions;
};

const { defaultBrowserType: _phoneBrowser, ...phone } = devices["iPhone 15"];
const { defaultBrowserType: _tabletBrowser, ...tablet } = devices["iPad Pro 11"];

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

export function sizesOf(feature: { claude: boolean; layout: boolean }): readonly Size[] {
  if (feature.claude) return [PHONE];
  return feature.layout ? [PHONE, ...TABLETS, DESKTOP] : [PHONE, DESKTOP];
}

export const THEME = "light";

export const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function tradesClosedOf(clientValuesFile: string): boolean {
  const match = /"tradesClosed": (true|false)/.exec(readFileSync(clientValuesFile, "utf8"));
  if (!match) throw new Error(`${clientValuesFile}: no tradesClosed value`);
  return match[1] === "true";
}

export async function findOverlap(page: Page): Promise<string | null> {
  const { lines, names } = await page.evaluate(() => {
    const owners = new Map<Element, number>();
    const names: string[] = [];
    const describe = (element: Element) => {
      const id = element.id ? `#${element.id}` : "";
      const text = (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
      return `<${element.tagName.toLowerCase()}${id}> "${text}"`;
    };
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
    const layers = [...document.querySelectorAll('[aria-modal="true"]')].filter((layer) =>
      layer.checkVisibility(),
    );
    const lines: TextLine[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owner = node.parentElement;
      if (!owner || !node.textContent?.trim() || owner.closest("script, style, noscript")) continue;
      if (!owner.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (layers.length > 0 && !layers.some((layer) => layer.contains(owner))) continue;
      if (!owners.has(owner)) {
        owners.set(owner, names.length);
        names.push(describe(owner));
      }
      const clip = clipOf(owner);
      const lineHeight = parseFloat(getComputedStyle(owner).lineHeight);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) {
        const trim = Number.isNaN(lineHeight) ? 0 : Math.max(0, (line.height - lineHeight) / 2);
        lines.push({
          owner: owners.get(owner)!,
          top: Math.max(line.top + trim, clip.top),
          bottom: Math.min(line.bottom - trim, clip.bottom),
          left: Math.max(line.left, clip.left),
          right: Math.min(line.right, clip.right),
        });
      }
    }
    return { lines, names };
  });
  const pair = overlappingLines(lines);
  return pair && `${names[pair[0].owner]} and ${names[pair[1].owner]}`;
}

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

const WEBKIT_VIEWPORT_KEY =
  'Viewport argument key "interactive-widget" not recognized and ignored.';

function isWebKitViewportKey(text: string): boolean {
  return text === WEBKIT_VIEWPORT_KEY;
}

function isOtherHostLoad(text: string, from: string, site: string, api: string): boolean {
  return (
    text.startsWith("Failed to load resource") &&
    from !== "" &&
    !from.startsWith(site) &&
    !from.startsWith(api)
  );
}

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"];

function isForeignLocal(target: string, site: string, api: string): boolean {
  const { hostname, origin, protocol } = new URL(target);
  if (!protocol.startsWith("http") || !LOCAL_HOSTS.includes(hostname)) return false;
  return origin !== new URL(site).origin && origin !== new URL(api).origin;
}
