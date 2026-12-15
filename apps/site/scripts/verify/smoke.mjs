/**
 * The smoke run of the verify skill: it drives the recipe of each picked feature at each smoke size of the feature, in the
 * light theme, with the browser actions of the CLI. Each size runs in a fresh context. A size fails on a failed command,
 * a page error, a console error, an API response of 4xx or 5xx, a call to a foreign local server, or an overlap of two texts.
 */
import { chromium, webkit } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LOCAL_API, startBrowser, writePageShot } from "../../e2e/evidence.ts";
import { openPage } from "../../e2e/floor.ts";
import { findOverlap, sizesOf, slugOf, THEME, watchPage } from "../../e2e/smoke.ts";
import { act } from "./actions.mjs";
import { fillWord, parseCommand, splitWords } from "./commands.mjs";

const LOAD_MS = 10_000;

const seconds = (start) => `${((Date.now() - start) / 1000).toFixed(1)} s`;

/* Opens a route of the site as the command open of a browser session does. The smoke size sets the size, not --size. */
async function open(page, url) {
  await openPage(page, url, THEME);
  await page.waitForLoadState("networkidle", { timeout: LOAD_MS }).catch(() => undefined);
}

/*
 * Runs the commands of one bullet in order, with <proof> as the proof folder of the size, <season> as the season, and
 * <week> as its latest week. It gives null for a pass, or the cause of the first failed command. A failed action logs its
 * error and the ARIA snapshot of the page.
 */
async function driveBullet(page, bullet, { url, proof, season, week, log }) {
  for (const command of bullet.commands) {
    const parsed = parseCommand(
      splitWords(command)
        .slice(1)
        .map((word) => fillWord(word, { proof, season, week })),
    );
    if (parsed.command !== "browser")
      return `${command}: the smoke run drives only the command bin/verify browser`;
    if (parsed.action === "close") continue;
    if (parsed.action === "open") {
      try {
        await open(page, `${url}${parsed.positionals[0]}`);
      } catch (error) {
        return `${command} failed: ${error.message.split("\n")[0]}`;
      }
      continue;
    }
    const flags = { ...parsed.flags, ...(parsed.flags.path ? { file: parsed.flags.path } : {}) };
    const reply = await act(page, parsed.action, flags);
    if (reply.code === 0) continue;
    for (const line of reply.lines) log(`  ${line}`);
    return `${command} exited ${reply.code}`;
  }
  return null;
}

/* The longest time in ms that the overlap check waits for the layout of the page to rest. */
const SETTLE_MS = 10_000;

/*
 * The requests of the page with no answer yet. The set fills and empties while the page runs. A response ends a request,
 * because a fetch whose page never reads the body fires no requestfinished.
 */
function openRequests(page) {
  const open = new Set();
  page.on("request", (request) => open.add(request));
  page.on("response", (response) => open.delete(response.request()));
  page.on("requestfailed", (request) => open.delete(request));
  return open;
}

/*
 * Whether the layout of the page rests: the boxes of the visible texts are the same in two frames in a row, and no
 * animation with an end runs. A glide by script, as a layout glide of Framer Motion, runs no animation of the page, so
 * only the boxes show it.
 */
function isAtRest(page) {
  return page.evaluate(() => {
    const boxes = () => {
      const lines = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const owner = node.parentElement;
        if (!owner || !node.textContent?.trim()) continue;
        if (!owner.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const box of range.getClientRects())
          lines.push([box.left, box.top, box.width, box.height].map(Math.round).join(","));
      }
      return lines.join(" ");
    };
    const animates = () =>
      document
        .getAnimations()
        .some(
          (animation) =>
            animation.playState === "running" &&
            Number.isFinite(animation.effect?.getComputedTiming().endTime),
        );
    return new Promise((done) =>
      requestAnimationFrame(() => {
        const first = boxes();
        requestAnimationFrame(() => done(!animates() && boxes() === first));
      }),
    );
  });
}

/*
 * The first overlap of two texts on the page, read from the top of the page when its layout rests. A sticky bar covers the
 * text that scrolls under it by design, a closed layer fades out over the page, and a late answer of the API moves the
 * chips of the front door, so the check reads the state that the recipe left: scrolled to its top, with no request open,
 * and at rest. At the limit it reads the page as it is.
 */
async function overlapAtRest(page, requests) {
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const limit = Date.now() + SETTLE_MS; Date.now() < limit;) {
    const quiet = requests.size === 0;
    if ((await isAtRest(page)) && quiet && requests.size === 0) break;
  }
  return findOverlap(page);
}

/* Why a bullet does not apply to this size and build, or null when it applies. */
function skipOf(bullet, size, build) {
  if (bullet.condition && bullet.condition !== build) return `the build has ${build}`;
  if (bullet.sizes && !bullet.sizes.includes(size.id)) return `the size is ${size.id}`;
  return null;
}

/* Drives the recipe of one feature at one size, and gives the causes of a failure, or an empty list for a pass. */
async function driveSize(browser, size, feature, options) {
  const { url, api, out, build, season, week, log } = options;
  const where = `${feature.name} ${size.name} ${size.browser}`;
  const folder = join(out, slugOf(feature.name));
  const proof = join(folder, size.name);
  mkdirSync(proof, { recursive: true });
  const context = await browser.newContext({ ...size.context, reducedMotion: "no-preference" });
  const page = await context.newPage();
  const causes = watchPage(page, url, api);
  const requests = openRequests(page);
  let drove = true;
  try {
    for (const bullet of feature.bullets) {
      const skip = skipOf(bullet, size, build);
      if (skip) {
        log(`skipped: ${where}: ${bullet.label}: ${skip}`);
        continue;
      }
      const failed = await driveBullet(page, bullet, { url, proof, season, week, log });
      if (failed) {
        causes.push(`${bullet.label}: ${failed}`);
        drove = false;
        break;
      }
      log(`ok: ${where}: ${bullet.label} at ${new URL(page.url()).pathname}`);
    }
    const overlap = drove ? await overlapAtRest(page, requests) : null;
    if (overlap) causes.push(`overlap: ${overlap}`);
  } catch (error) {
    causes.push(error.message.split("\n")[0]);
  }
  if (causes.length > 0)
    await writePageShot(page, join(folder, `fail-${size.width}-${THEME}.png`)).catch(
      () => undefined,
    );
  await context.close();
  return causes;
}

/*
 * Drives each feature at each of its sizes, and writes smoke.log into the out folder. Each size runs even after a failure,
 * so the log names each cause of one run. The result lists each failure as one line of the log.
 */
export async function runSmoke({
  features,
  url,
  api = LOCAL_API,
  out,
  tradesClosed = false,
  season,
  week = null,
  log: report,
}) {
  mkdirSync(out, { recursive: true });
  const lines = [];
  const log = (line) => {
    lines.push(line);
    report(line);
  };
  const build = `Trades ${tradesClosed ? "closed" : "open"}`;
  const failures = [];
  const browsers = {
    webkit: await startBrowser(webkit, log),
    chromium: await startBrowser(chromium, log),
  };
  let passed = 0;
  try {
    for (const feature of features) {
      let green = true;
      for (const size of sizesOf(feature)) {
        const start = Date.now();
        const causes = await driveSize(browsers[size.browser], size, feature, {
          url,
          api,
          out,
          build,
          season,
          week,
          log,
        });
        const where = `${feature.name} ${size.name} ${size.browser}`;
        if (causes.length === 0) log(`PASS ${where} in ${seconds(start)}`);
        for (const cause of causes) {
          const line = `FAIL ${where}: ${cause}`;
          failures.push(line);
          log(line);
        }
        green &&= causes.length === 0;
      }
      if (green) passed += 1;
    }
  } finally {
    await browsers.webkit.close();
    await browsers.chromium.close();
  }
  const count = features.length;
  log(
    `Smoke run: ${count} ${count === 1 ? "feature" : "features"}, ${passed} passed, ${count - passed} failed`,
  );
  writeFileSync(join(out, "smoke.log"), `${lines.join("\n")}\n`);
  return { failures };
}
