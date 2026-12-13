/**
 * The user actions of a browser session, on one page. A handle is a role and an accessible name, a text, or a Playwright
 * selector. A failed action returns in 5 s or less, with the ARIA snapshot of the page.
 */
import { expect } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { takeShot } from "../../e2e/evidence.ts";
import { errorLines } from "./output.mjs";

const ACTION_MS = 3000;
const SNAPSHOT_MS = 1000;
const SHOT_MS = 10_000;

function locatorOf(page, { role, name, text, selector }) {
  if (role) return page.getByRole(role, name === undefined ? {} : { name, exact: true });
  if (text) return page.getByText(text);
  return page.locator(selector);
}

export function handleOf({ role, name, text, selector }) {
  if (role) return name === undefined ? `role ${role}` : `role ${role} "${name}"`;
  if (text) return `text "${text}"`;
  return `selector ${selector}`;
}

export const ariaSnapshotOf = (page, timeout = SNAPSHOT_MS) =>
  page.locator("body").ariaSnapshot({ timeout });

/* The width and the height of a PNG, from its header. */
const pngSize = (buffer) => `${buffer.readUInt32BE(16)}x${buffer.readUInt32BE(20)}`;

const frames = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

function writeFile(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/* Runs one action, and gives the lines of its result. The last line says ok: for a pass. */
async function run(page, action, flags) {
  const target = () => locatorOf(page, flags).first();
  const handle = handleOf(flags);
  switch (action) {
    case "click":
      await target().click({ timeout: ACTION_MS });
      return [`ok: clicked ${handle}`];
    case "fill":
      await target().fill(flags.value, { timeout: ACTION_MS });
      return [`ok: filled ${handle} with "${flags.value}"`];
    case "press":
      if (flags.role || flags.text || flags.selector)
        await target().press(flags.key, { timeout: ACTION_MS });
      else await page.keyboard.press(flags.key);
      return [
        `ok: pressed ${flags.key}${flags.role || flags.text || flags.selector ? ` on ${handle}` : ""}`,
      ];
    case "scroll":
      if (flags.to) {
        await page.evaluate(
          (end) => window.scrollTo(0, end ? document.documentElement.scrollHeight : 0),
          flags.to === "end",
        );
        await frames(page);
        return [`ok: scrolled to the ${flags.to} of the page`];
      }
      await target().scrollIntoViewIfNeeded({ timeout: ACTION_MS });
      await frames(page);
      return [`ok: scrolled ${handle} into view`];
    case "expect": {
      const timeout = flags.wait ? Number(flags.wait) * 1000 : ACTION_MS;
      if (flags.focused) {
        await expect(target()).toBeFocused({ timeout });
        return [`ok: ${handle} has the focus`];
      }
      await target().waitFor({ state: "visible", timeout });
      return [`ok: ${handle} is visible`];
    }
    case "snapshot": {
      const snapshot = await ariaSnapshotOf(page, ACTION_MS);
      const count = snapshot.split("\n").length;
      if (!flags.path)
        return [
          ...snapshot.split("\n"),
          `ok: the ARIA snapshot of ${page.url()} has ${count} lines`,
        ];
      writeFile(flags.file, `${snapshot}\n`);
      return [`ok: wrote the ARIA snapshot of ${page.url()} to ${flags.path} (${count} lines)`];
    }
    case "screenshot": {
      mkdirSync(dirname(flags.file), { recursive: true });
      if (flags.full) {
        await takeShot(page, flags.file);
        return [
          `ok: wrote a ${pngSize(readFileSync(flags.file))} shot of the whole page ${page.url()} to ${flags.path}`,
        ];
      }
      const shot = await page.screenshot({ path: flags.file, scale: "css", timeout: SHOT_MS });
      return [`ok: wrote a ${pngSize(shot)} shot of ${page.url()} to ${flags.path}`];
    }
    case "storage": {
      const stored = await page.evaluate(
        ({ key, value }) => {
          if (value !== undefined) localStorage.setItem(key, value);
          return localStorage.getItem(key);
        },
        { key: flags.key, value: flags.value },
      );
      return [
        `${flags.key}: ${stored ?? "(none)"}`,
        `ok: ${flags.value === undefined ? "read" : "set"} the local storage key ${flags.key}`,
      ];
    }
    case "reload":
      await page.reload({ waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: SHOT_MS }).catch(() => undefined);
      return [`ok: reloaded ${page.url()}`];
    default:
      throw new Error(`unknown action ${action}`);
  }
}

/* Runs one action. A failure gives the error, the call log, the ARIA snapshot of the page, and a fail: line, with exit 1. */
export async function act(page, action, flags) {
  try {
    return { code: 0, lines: await run(page, action, flags) };
  } catch (error) {
    const snapshot = await ariaSnapshotOf(page).catch(
      (cause) => `(no snapshot: ${cause.message.split("\n")[0]})`,
    );
    return {
      code: 1,
      lines: [
        ...errorLines(error),
        `The ARIA snapshot of ${page.url()}:`,
        ...snapshot.split("\n"),
        `fail: ${action} ${handleOf(flags)} failed`,
      ],
    };
  }
}
