import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
const ROUTE = "/2026/week-08/";
const GAME = 4;
const THROTTLE = 4;
const WINDOW_MS = 800;

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  if (!existsSync(OUT)) throw new Error(`${OUT} does not exist. Run CLIENT=cpc pnpm build first.`);
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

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
  await page.goto(`${server.url}/2026/managers/`);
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
  await expect(panel.locator(".oc-panel")).toHaveCSS("opacity", "1");
  await head.click();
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
  expect(fps).toBeGreaterThanOrEqual(50);
});
