/**
 * The spec of a property run with `--grade`: the spec of properties/spec.ts, with one more action that fills a two-team
 * trade by the recipe of the feature "Analyzer" and presses "Grade the Trade".
 */
import { actions, extract, registerCustomAction, weighted } from "@antithesishq/bombadil/browser";
import { siteActions as browseActions } from "./spec.ts";

export * from "./spec.ts";

const PASSPHRASE = "localtest";
const TRIES_KEY = "property.grade-tries";
const GRADED_KEY = "property.graded";
const MOST_TRIES = 3;
const FIND_MS = 4000;
const STEP_MS = 100;

const nameOf = (element: Element) =>
  (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().replace(/\s+/g, " ");

const dialogNamed = (document: Document, name: string | null) =>
  [...document.querySelectorAll("[role=dialog]")].find((dialog) => {
    if (!dialog.checkVisibility()) return false;
    const labelledBy = dialog.getAttribute("aria-labelledby");
    const label =
      dialog.getAttribute("aria-label") ??
      (labelledBy ? document.getElementById(labelledBy)?.textContent : null) ??
      "";
    return name === null || label.trim() === name;
  }) ?? null;

const buttonIn = (root: ParentNode, named: (name: string) => boolean) =>
  [...root.querySelectorAll<HTMLElement>("button, [role=button]")].find(
    (button) => !(button as HTMLButtonElement).disabled && named(nameOf(button)),
  ) ?? null;

async function until<T>(window: Window, find: () => T | null, ms = FIND_MS): Promise<T> {
  for (const start = Date.now(); Date.now() - start < ms;) {
    const found = find();
    if (found) return found;
    await new Promise((done) => window.setTimeout(done, STEP_MS));
  }
  throw new Error("the analyzer did not show the next step of the recipe");
}

async function fillAndGrade(document: Document, window: Window & typeof globalThis) {
  const passphrase = dialogNamed(document, "League Passphrase");
  if (passphrase) {
    const input = passphrase.querySelector("input")!;
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(
      input,
      PASSPHRASE,
    );
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    (await until(window, () => buttonIn(passphrase, (name) => name === "Continue"))).click();
  }
  for (const pick of ["Pick Your Team", "Pick Team Two"]) {
    const open = buttonIn(document, (name) => name === pick);
    if (!open) continue;
    open.click();
    const dialog = await until(window, () => dialogNamed(document, pick));
    const teams = await until(window, () => dialog.querySelector('[aria-label="Teams"]'));
    (await until(window, () => buttonIn(teams, () => true))).click();
    await until(window, () => (dialogNamed(document, pick) ? null : true));
  }
  for (const add of ["Add a player Your Team gets", "Add a player Team Two gets"]) {
    (await until(window, () => buttonIn(document, (name) => name === add))).click();
    const dialog = await until(window, () => {
      const open = dialogNamed(document, null);
      return open?.querySelector("[role=checkbox]") ? open : null;
    });
    dialog.querySelector<HTMLElement>("[role=checkbox]")!.click();
    (await until(window, () => buttonIn(dialog, (name) => name.startsWith("Done")))).click();
    await until(window, () => (dialogNamed(document, null) ? null : true));
  }
  (await until(window, () => buttonIn(document, (name) => name === "Grade the Trade"))).click();
  window.sessionStorage.setItem(GRADED_KEY, "true");
}

const gradeTrade = registerCustomAction("gradeTrade", async (document, window) => {
  const tries = Number(window.sessionStorage.getItem(TRIES_KEY) ?? "0");
  window.sessionStorage.setItem(TRIES_KEY, String(tries + 1));
  await fillAndGrade(document, window as Window & typeof globalThis).catch(() => undefined);
});

const canGrade = extract(
  (state) =>
    state.window.location.pathname.startsWith("/analyze") &&
    state.window.localStorage.getItem("cpc.passphrase") === PASSPHRASE &&
    state.window.sessionStorage.getItem(GRADED_KEY) === null &&
    Number(state.window.sessionStorage.getItem(TRIES_KEY) ?? "0") < MOST_TRIES,
);

export const siteActions = weighted([
  [30, actions(() => (canGrade.current ? [gradeTrade()] : []))],
  [10, browseActions],
]);
