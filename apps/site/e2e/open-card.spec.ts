/**
 * The browser checks of the Open card on the static export in out/ of CLIENT=cpc: find-in-page on a closed card, the close, reduced motion,
 * and the frame rate of an open.
 * Run them after CLIENT=cpc pnpm build, with pnpm check:open-card. The frame rate is evidence for ADR 0028 and no gate of CI.
 */
import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { serveDir } from "./serve";

// pnpm runs each script of the site in apps/site, so the export sits in out/ there.
const OUT = join(process.cwd(), "out");
// The week of the acceptance tests of card-polish, and its game of All You Need Is Love vs Unsolicited Dak Picks.
const ROUTE = "/2026/week-08/";
const GAME = 4;
// The CPU throttle of the slow phone of AT-10, as a slowdown factor of Chromium.
const THROTTLE = 4;
// The frames after the tap that the check counts. The open takes 0.45s and the blur ends a beat after it.
const WINDOW_MS = 800;

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  if (!existsSync(OUT)) throw new Error(`${OUT} does not exist. Run CLIENT=cpc pnpm build first.`);
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

/* The last words of the recap of the game, from the built page JSON. The pipeline rewrites recaps, so the test never holds them as a literal. */
function recapWords(): string {
  const page = JSON.parse(readFileSync(join(OUT, ROUTE, "page.json"), "utf8")) as {
    matchups: { id: number; recap: string | null }[];
  };
  const recap = page.matchups.find((matchup) => matchup.id === GAME)?.recap;
  if (!recap) throw new Error(`game ${GAME} of ${ROUTE} has no recap`);
  return recap
    .replace(/[.!?]$/, "")
    .split(" ")
    .slice(-6)
    .join(" ");
}

test("find-in-page finds a word of a closed recap, and the match opens the card (AT-8)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // A text fragment runs the find of the browser on load, the same search as find-in-page.
  const words = recapWords();
  await page.goto(`${server.url}${ROUTE}#:~:text=${encodeURIComponent(words)}`);
  const head = page.locator(`button[aria-controls="recap-${GAME}"]:not([aria-label])`);
  await expect(head).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(`#recap-${GAME}`)).not.toHaveAttribute("hidden", /.*/);
  console.log(`find: "${words}" opened recap-${GAME}`);
});

test("find-in-page opens a closed row of the Index list, a card that its list controls (AT-30)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // The words are the last line of the third row, read from the built page, so the test holds no text of the pipeline.
  await page.goto(`${server.url}/2026/managers/`);
  // Each row has a toggle that controls its panel, so the ids come from aria-controls, in the order of the list.
  const ids = [
    ...new Set(
      await page
        .getByRole("main")
        .locator("button[aria-controls]")
        .evaluateAll((toggles) => toggles.map((toggle) => toggle.getAttribute("aria-controls"))),
    ),
  ];
  const id = ids[2];
  const words = (await page.locator(`#${id}`).locator("p").last().textContent())
    ?.trim()
    .replace(/[.!?]$/, "");
  if (!id || !words) throw new Error("the third row of the Index list has no text");
  await page.goto("about:blank");
  await page.goto(`${server.url}/2026/managers/#:~:text=${encodeURIComponent(words)}`);
  const panel = page.locator(`#${id}`);
  await expect(page.locator(`button[aria-controls="${id}"]`).first()).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(panel).not.toHaveAttribute("hidden", /.*/);
  console.log(`find: "${words}" opened ${id}`);
});

test("a close keeps the panel shown until its spring and blur end, then hides it until found", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${server.url}${ROUTE}`);
  const head = page.locator(`button[aria-controls="recap-${GAME}"]:not([aria-label])`);
  const panel = page.locator(`#recap-${GAME}`);
  await head.click();
  await expect(panel).not.toHaveAttribute("hidden", /.*/);
  // The open ends after the blur, a beat behind the height, so the details are sharp before the close.
  await expect(panel.locator(".oc-panel")).toHaveCSS("opacity", "1");
  await head.click();
  // One frame after the tap the details still show while they blur out, so the close does not cut them.
  const mid = await panel.evaluate(
    (element) =>
      new Promise<{ hidden: string | null; height: number }>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            resolve({
              hidden: element.getAttribute("hidden"),
              height: element.getBoundingClientRect().height,
            }),
          ),
        ),
      ),
  );
  expect(mid.hidden).toBeNull();
  expect(mid.height).toBeGreaterThan(0);
  await expect(panel).toHaveAttribute("hidden", "until-found");
  await expect(head).toHaveAttribute("aria-expanded", "false");
});

test("with reduced motion a card opens at once, with no blur and no rise", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${server.url}${ROUTE}`);
  const head = page.locator(`button[aria-controls="recap-${GAME}"]:not([aria-label])`);
  await head.click();
  // The reduced-motion rule sets --oc-dur to 0s, so the next frame holds the end state.
  const end = await page.locator(`#recap-${GAME} .oc-panel`).evaluate(
    (element) =>
      new Promise<string[]>((resolve) =>
        requestAnimationFrame(() => {
          const style = getComputedStyle(element);
          resolve([style.opacity, style.filter, style.translate]);
        }),
      ),
  );
  expect(end).toEqual(["1", "blur(0px)", "0px"]);
});

test("the open of a game card keeps its frame rate on a slow phone (AT-10)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${server.url}${ROUTE}`);
  const head = page.locator(`button[aria-controls="recap-${GAME}"]:not([aria-label])`);
  await head.scrollIntoViewIfNeeded();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
  // The page counts the frames from the tap, so the count holds no time of the test runner.
  const frames = page.evaluate(
    (windowMs) =>
      new Promise<number[]>((resolve) => {
        const stamps: number[] = [];
        const start = performance.now();
        const step = (now: number) => {
          stamps.push(now);
          if (now - start < windowMs) requestAnimationFrame(step);
          else resolve(stamps.slice(1).map((stamp, index) => stamp - stamps[index]));
        };
        requestAnimationFrame(step);
      }),
    WINDOW_MS,
  );
  await head.click();
  const gaps = (await frames).sort((a, b) => a - b);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const median = gaps[Math.floor(gaps.length / 2)];
  const fps = Math.round(1000 / median);
  console.log(
    `frame rate: median ${fps} fps over ${gaps.length} frames, throttle ${THROTTLE}x, viewport 375px, worst gap ${gaps.at(-1)?.toFixed(1)} ms`,
  );
  await expect(head).toHaveAttribute("aria-expanded", "true");
  // ADR 0028 keeps the blur while the median is 50 fps or more.
  expect(fps).toBeGreaterThanOrEqual(50);
});
