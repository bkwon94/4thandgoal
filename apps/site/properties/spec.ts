/**
 * The specification of a property run (ADR 0044). Bombadil checks each exported property in each state, and picks each
 * action from the exported action generators. `bin/verify property-run` passes this file to Bombadil.
 */
import { always, eventually } from "@antithesishq/bombadil";
import { actions, extract, registerCustomAction, weighted } from "@antithesishq/bombadil/browser";
import { defaultActions } from "@antithesishq/bombadil/browser/defaults";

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
