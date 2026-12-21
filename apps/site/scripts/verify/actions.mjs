import { expect } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { takeShot } from "../../e2e/evidence.ts";
import { errorLines } from "./output.mjs";

const ACTION_MS = 3000;
const SNAPSHOT_MS = 1000;
const SHOT_MS = 10_000;
const REST_MS = 5000;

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

const pngSize = (buffer) => `${buffer.readUInt32BE(16)}x${buffer.readUInt32BE(20)}`;

const frames = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

const atRest = (page) =>
  page
    .evaluate(
      (cap) =>
        Promise.race([
          new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))).then(() =>
            Promise.all(
              document
                .getAnimations()
                .filter(
                  (animation) =>
                    animation.playState === "running" &&
                    Number.isFinite(animation.effect?.getComputedTiming().endTime),
                )
                .map((animation) => animation.finished.catch(() => undefined)),
            ),
          ),
          new Promise((done) => setTimeout(done, cap)),
        ]),
      REST_MS,
    )
    .catch(() => undefined);

async function positionOf(locator, at) {
  const [x, y] = at.split(",").map(Number);
  const box = await locator.boundingBox({ timeout: ACTION_MS });
  if (!box) throw new Error("the element of the handle has no box on the page");
  return { x: box.width * x, y: box.height * y };
}

function writeFile(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

async function run(page, action, flags) {
  const target = () => locatorOf(page, flags).first();
  const handle = handleOf(flags);
  switch (action) {
    case "click": {
      const hold = flags.hold ? Number(flags.hold) * 1000 : 0;
      const position = flags.at ? await positionOf(target(), flags.at) : undefined;
      await target().click({ timeout: ACTION_MS + hold, delay: hold, position });
      if (!hold) await atRest(page);
      const at = flags.at ? ` at ${flags.at}` : "";
      return [`ok: clicked ${handle}${at}${hold ? `, held for ${flags.hold} s` : ""}`];
    }
    case "read": {
      const value = await target().evaluate(
        (element, property) => getComputedStyle(element).getPropertyValue(property),
        flags.property,
        { timeout: ACTION_MS },
      );
      return [`${flags.property}: ${value}`, `ok: read ${flags.property} of ${handle}`];
    }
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
      if (flags.rest) await atRest(page);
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
