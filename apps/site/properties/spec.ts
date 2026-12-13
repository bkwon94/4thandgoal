/**
 * The specification of a property run (ADR 0044). Bombadil checks each exported property in each state, and picks each
 * action from the exported action generators. `bin/verify property-run` passes this file to Bombadil.
 */
import { always, eventually, next, now } from "@antithesishq/bombadil";
import { actions, extract, registerCustomAction, weighted } from "@antithesishq/bombadil/browser";
import { defaultActions } from "@antithesishq/bombadil/browser/defaults";
import { lastAction } from "@antithesishq/bombadil/browser/defaults/actions";

export {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults/properties";
import {
  blankValueTexts,
  internalNameTexts,
  outOfRangeRecordOrPercentTexts,
  rawErrorTexts,
  showsOneHeading,
  titleMatchesWeek,
  type PageText,
} from "./text.ts";
import {
  brokenImages,
  coveredButtons,
  overlappingLines,
  scrollsSideways,
  type ButtonView,
  type ImageView,
  type PageLayout,
  type PointHit,
  type TextLine,
} from "./layout.ts";
import {
  backReturns,
  isBusy,
  isCloseControl,
  keptRosterId,
  leftByLink,
  reloadKeeps,
  showsMoreThanOneDialog,
  showsOtherTeam,
  waitsOnClose,
  type CloseClick,
  type PageState,
  type TeamView,
} from "./state.ts";

const PASSPHRASE_KEY = "cpc.passphrase";
const LOCAL_PASSPHRASE = "localtest";

const keepPassphrase = registerCustomAction("keepPassphrase", async (_document, window) => {
  window.localStorage.setItem(PASSPHRASE_KEY, LOCAL_PASSPHRASE);
});

const keptPassphrase = extract((state) => state.window.localStorage.getItem(PASSPHRASE_KEY));

const firstAction = actions(() =>
  keptPassphrase.current === LOCAL_PASSPHRASE ? [] : [keepPassphrase()],
);

export const siteActions = weighted([
  [1000, firstAction],
  [1, defaultActions],
]);

const shows = (element: Element) =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

const pageText = extract((state): PageText => {
  const { document, window } = state;
  const texts: string[] = [];
  if (document.body) {
    const walker = document.createTreeWalker(
      document.body,
      (window as Window & typeof globalThis).NodeFilter.SHOW_TEXT,
    );
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owner = node.parentElement;
      const text = node.textContent?.trim();
      if (!owner || !text || owner.closest("script, style, noscript") || !shows(owner)) continue;
      texts.push(text.replace(/\s+/g, " "));
    }
  }
  return {
    url: window.location.href,
    title: document.title,
    texts,
    headings: [...document.querySelectorAll("h1")]
      .filter(shows)
      .map((heading) => (heading.textContent ?? "").trim()),
  };
});

export const noBlankValueText = always(() => blankValueTexts(pageText.current).length === 0);

export const noRivalOrInternalNameText = always(
  () => internalNameTexts(pageText.current).length === 0,
);

export const noNegativeRecordOrPercentOutOfRange = always(
  () => outOfRangeRecordOrPercentTexts(pageText.current).length === 0,
);

export const oneHeadingOnEachPageButHome = always(
  eventually(() => showsOneHeading(pageText.current)).within(3, "seconds"),
);

export const weekPageTitleMatchesItsUrl = always(() => titleMatchesWeek(pageText.current));

export const noRawErrorText = always(() => rawErrorTexts(pageText.current).length === 0);

const SETTLE_SECONDS = 3;
const INSET_PX = 2;
const LEAST_BUTTON_PX = 4;

const isPinned = (element: Element | null, window: Window) => {
  for (let at = element; at; at = at.parentElement) {
    const { position } = window.getComputedStyle(at);
    if (position === "fixed" || position === "sticky") return true;
  }
  return false;
};

const clipOf = (element: Element, document: Document, window: Window) => {
  let clip = { top: -Infinity, bottom: Infinity, left: -Infinity, right: Infinity };
  for (
    let at: Element | null = element;
    at && at !== document.documentElement;
    at = at.parentElement
  ) {
    const style = window.getComputedStyle(at);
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

const reaches = (element: Element, document: Document) => {
  const box = element.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return !!hit && (element.contains(hit) || hit.contains(element));
};

const textLinesOf = (document: Document, window: Window, layers: Element[]): TextLine[] => {
  const owners = new Map<Element, number>();
  const lines: TextLine[] = [];
  const walker = document.createTreeWalker(
    document.body,
    (window as Window & typeof globalThis).NodeFilter.SHOW_TEXT,
  );
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const owner = node.parentElement;
    if (!owner || !node.textContent?.trim() || owner.closest("script, style, noscript")) continue;
    if (!shows(owner)) continue;
    if (layers.length > 0 && !layers.some((layer) => layer.contains(owner))) continue;
    if (!owners.has(owner) && !reaches(owner, document)) continue;
    owners.set(owner, owners.get(owner) ?? owners.size);
    const clip = clipOf(owner, document, window);
    const lineHeight = parseFloat(window.getComputedStyle(owner).lineHeight);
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
  return lines;
};

const imagesOf = (document: Document): ImageView[] =>
  [...document.querySelectorAll("img")]
    .filter((image) => shows(image) && image.getBoundingClientRect().width > 0)
    .map((image) => ({
      src: image.getAttribute("src") ?? "",
      complete: image.complete,
      naturalWidth: image.naturalWidth,
    }));

const buttonsOf = (document: Document, window: Window, layer: Element | undefined): ButtonView[] =>
  [...document.querySelectorAll("button:not(:disabled), [role=button]:not([aria-disabled=true])")]
    .filter((button) => shows(button) && (!layer || layer.contains(button)))
    .flatMap((button) => {
      const box = button.getBoundingClientRect();
      if (
        box.width < LEAST_BUTTON_PX ||
        box.height < LEAST_BUTTON_PX ||
        box.top < 0 ||
        box.left < 0 ||
        box.bottom > window.innerHeight ||
        box.right > window.innerWidth
      )
        return [];
      const points = [
        [box.left + box.width / 2, box.top + box.height / 2],
        [box.left + INSET_PX, box.top + INSET_PX],
        [box.right - INSET_PX, box.top + INSET_PX],
        [box.left + INSET_PX, box.bottom - INSET_PX],
        [box.right - INSET_PX, box.bottom - INSET_PX],
      ].map(([x, y]): PointHit => {
        const hit = document.elementFromPoint(x!, y!);
        if (!hit) return "nothing";
        if (button.contains(hit) || hit.contains(button)) return "button";
        return isPinned(hit, window) ? "pinned" : "other";
      });
      return [
        {
          name: (button.getAttribute("aria-label") ?? button.textContent ?? "").trim(),
          pinned: isPinned(button, window),
          points,
        },
      ];
    });

const pageLayout = extract((state): PageLayout => {
  const { document, window } = state;
  const page = document.scrollingElement ?? document.documentElement;
  const layers = [...document.querySelectorAll('[aria-modal="true"]')].filter((layer) =>
    layer.checkVisibility(),
  );
  return {
    lines: document.body ? textLinesOf(document, window, layers) : [],
    scrollWidth: page.scrollWidth,
    clientWidth: page.clientWidth,
    images: imagesOf(document),
    buttons: buttonsOf(document, window, layers.at(-1)),
  };
});

export const noOverlappingText = always(
  eventually(() => overlappingLines(pageLayout.current.lines) === null).within(
    SETTLE_SECONDS,
    "seconds",
  ),
);

export const noSidewaysScroll = always(
  eventually(() => !scrollsSideways(pageLayout.current)).within(SETTLE_SECONDS, "seconds"),
);

export const noBrokenImage = always(
  eventually(() => brokenImages(pageLayout.current).length === 0).within(SETTLE_SECONDS, "seconds"),
);

export const noCoveredButton = always(
  eventually(() => coveredButtons(pageLayout.current).length === 0).within(
    SETTLE_SECONDS,
    "seconds",
  ),
);

const BUSY_SECONDS = 30;
const YOUR_TEAM_KEY = "cpc.your-team";
const TEAM_NAMES_KEY = "property.team-names";

const nameOf = (element: Element, document: Document) => {
  const labelledBy = element.getAttribute("aria-labelledby");
  const label =
    element.getAttribute("aria-label") ??
    (labelledBy ? document.getElementById(labelledBy)?.textContent : null) ??
    element.textContent ??
    "";
  return label.trim().replace(/\s+/g, " ");
};

const shortOf = (element: Element, document: Document) =>
  `<${element.tagName.toLowerCase()}> "${nameOf(element, document).slice(0, 40)}"`;

const CLOSE_WATCH_KEY = "property.close-watch";

type CloseWatch = { dialog: string; control: string; url: string };

const closeClickOf = (
  document: Document,
  window: Window & typeof globalThis & { closeWatched?: boolean },
): CloseClick | null => {
  if (!window.closeWatched) {
    window.closeWatched = true;
    document.addEventListener(
      "click",
      (event) => {
        const target = event.target instanceof window.Element ? event.target : null;
        const control = target?.closest("button, [role=button], a");
        const dialog = target?.closest("[role=dialog]");
        if (!control || !dialog || !isCloseControl(nameOf(control, document))) return;
        const watch: CloseWatch = {
          dialog: nameOf(dialog, document),
          control: nameOf(control, document),
          url: window.location.href,
        };
        window.sessionStorage.setItem(CLOSE_WATCH_KEY, JSON.stringify(watch));
      },
      true,
    );
  }
  const watch: CloseWatch | null = JSON.parse(
    window.sessionStorage.getItem(CLOSE_WATCH_KEY) ?? "null",
  );
  if (!watch) return null;
  const open =
    watch.url === window.location.href &&
    [...document.querySelectorAll("[role=dialog]")].some(
      (dialog) => shows(dialog) && nameOf(dialog, document) === watch.dialog,
    );
  if (!open) window.sessionStorage.removeItem(CLOSE_WATCH_KEY);
  return { control: watch.control, open };
};

const teamOf = (document: Document, window: Window): TeamView => {
  const names: Record<string, string> = JSON.parse(
    window.sessionStorage.getItem(TEAM_NAMES_KEY) ?? "{}",
  );
  for (const radio of document.querySelectorAll(
    '[aria-labelledby="your-team-title"] [role=radio]',
  )) {
    const id = radio.parentElement?.querySelector("input[type=radio]")?.getAttribute("value");
    const name = [...radio.querySelectorAll("span")]
      .find((span) => span.children.length === 0 && span.textContent?.trim())
      ?.textContent?.trim();
    if (id && name) names[id] = name;
  }
  window.sessionStorage.setItem(TEAM_NAMES_KEY, JSON.stringify(names));
  const places = [
    ...document.querySelectorAll('button[aria-label^="Your team: "]'),
    ...document.querySelectorAll("section#race-you"),
  ].filter(shows);
  return {
    kept: keptRosterId(window.localStorage.getItem(YOUR_TEAM_KEY)),
    names,
    shown: places.map((place) => nameOf(place, document)),
  };
};

const pageState = extract((state): PageState => {
  const { document, window } = state;
  return {
    url: window.location.href,
    busy: [...document.querySelectorAll('[aria-busy="true"], [data-pending]')]
      .filter(shows)
      .map((part) => shortOf(part, document)),
    dialogs: [...document.querySelectorAll("[role=dialog]")]
      .filter(shows)
      .map((dialog) => nameOf(dialog, document).slice(0, 40)),
    closeClick: closeClickOf(document, window as Window & typeof globalThis),
    team: teamOf(document, window),
  };
});

export const busyPartLeavesItsBusyStateWithin30Seconds = always(
  now(() => isBusy(pageState.current)).implies(
    eventually(() => !isBusy(pageState.current)).within(BUSY_SECONDS, "seconds"),
  ),
);

export const sheetClosesAfterAClickOnItsCloseControl = always(
  now(() => waitsOnClose(pageState.current)).implies(
    eventually(() => !waitsOnClose(pageState.current)).within(SETTLE_SECONDS, "seconds"),
  ),
);

export const eachPageShowsTheKeptTeam = always(
  eventually(() => !showsOtherTeam(pageState.current.team)).within(SETTLE_SECONDS, "seconds"),
);

export const reloadKeepsTheUrlAndTheTeam = always(() => {
  const before = pageState.current;
  return next(() =>
    lastAction.current !== "Reload"
      ? true
      : eventually(() => reloadKeeps(before, pageState.current)).within(SETTLE_SECONDS, "seconds"),
  );
});

export const atMostOneDialogIsOpen = always(
  eventually(() => !showsMoreThanOneDialog(pageState.current)).within(SETTLE_SECONDS, "seconds"),
);

export const backAfterALinkReturnsToTheUrlBefore = always(() => {
  const before = pageState.current.url;
  return next(() =>
    leftByLink(lastAction.current, before, pageState.current.url)
      ? next(() => backReturns(lastAction.current, before, pageState.current.url))
      : true,
  );
});
