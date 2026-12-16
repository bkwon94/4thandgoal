/**
 * The scroll of a scrolled-up Thread of the front door at 375 px, in WebKit, on the static export in out/ of the current
 * CLIENT, with motion on. A question sent by a Suggestion chip or the ask box scrolls to its top under the Thread header.
 */
import { type Locator, type Page, expect, test } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { openDoor, openTopic, samplesWhenStill, startSamples } from "./door-motion";
import { serveDir } from "./serve";
import { skipTour } from "./tour";

/* Each test starts as a league mate who already saw the Tour, so the Tour never covers the front door that it checks. */
test.beforeEach(({ page }) => skipTour(page));

const OUT = join(process.cwd(), "out");
// The client build writes the hidden /ask/ route only while the flag front_door is off. Then / is the home page.
const DOOR = existsSync(join(OUT, "ask", "index.html")) ? "/ask/" : "/";

// The browser of a file is set at its top, because a group cannot pick the browser. Safari runs on WebKit.
test.use({
  browserName: "webkit",
  viewport: { width: 375, height: 812 },
  reducedMotion: "no-preference",
});

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

/* Fill the Thread with three turns, then scroll the page to its top, as a manager does to reread an older Answer. */
async function scrollUp(page: Page) {
  await openTopic(page, "Week recap");
  await openTopic(page, "Power rankings");
  await openTopic(page, "Your season");
  await expect(page.getByRole("list", { name: "All Topics" })).toHaveCount(0);
  await startSamples(page, () => window.scrollY);
  await samplesWhenStill(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await samplesWhenStill(page);
  expect(await page.evaluate(() => window.scrollY), "the page sits at its top").toBe(0);
}

/* Read the gap in px from the bottom of the Thread header to the top of the bubble of the newest question `name`. */
async function gapUnderHeader(page: Page, name: string): Promise<number> {
  const header = (await page.locator('header[aria-label="Thread header"]').boundingBox())!;
  const bubble = (await page
    .getByRole("article", { name })
    .last()
    .locator("p")
    .first()
    .boundingBox())!;
  return bubble.y - (header.y + header.height);
}

/* Wait for the smooth scroll to end with the bubble of `name` right under the Thread header. The scroll of WebKit can
   start some frames after the question lands, so the check reads the gap again until it holds or 5 s pass. */
async function expectUnderHeader(page: Page, name: string) {
  await expect
    .poll(() => gapUnderHeader(page, name), {
      message: `the bubble top of ${name} sits under the header`,
      timeout: 5000,
    })
    .toBeLessThanOrEqual(16);
  await samplesWhenStill(page);
  const gap = await gapUnderHeader(page, name);
  expect(gap, `the bubble top of ${name} sits ${gap}px under the header`).toBeGreaterThanOrEqual(0);
  expect(gap, `the bubble top of ${name} sits ${gap}px under the header`).toBeLessThanOrEqual(16);
}

/* Wait until the strip of the tapped chip stands open. The strip grows under the row, and the row rises with it. A press
   in that rise ends over the strip, so the chip gets no click. The strip stands open at the full height of its text,
   with no transition left. */
async function expectStripOpen(page: Page, chip: Locator) {
  await expect(chip).toHaveAttribute("aria-expanded", "true");
  const strip = page.locator(`[id="${await chip.getAttribute("aria-controls")}"]`);
  await expect
    .poll(
      () =>
        strip.evaluate((root) => {
          const text = root.querySelector(":scope > * > * > *");
          return (
            !!text &&
            root.getBoundingClientRect().height >= text.getBoundingClientRect().height &&
            root.getAnimations({ subtree: true }).every((motion) => motion.playState !== "running")
          );
        }),
      { message: "the strip of the tapped chip stands open" },
    )
    .toBe(true);
}

test("a Suggestion chip tapped in a scrolled-up Thread scrolls its question to the top under the Thread header", async ({
  page,
}) => {
  // The Suggestions follow the day, so a fixed Friday keeps the same chips on each run. The timers still run.
  await page.clock.setFixedTime(new Date("2026-11-13T12:00:00"));
  await openDoor(page, `${server.url}${DOOR}`);
  await scrollUp(page);
  // The first chip after "More" is a Suggestion. The first tap shows its fact, and the second tap opens it (decision 02).
  const chip = page.getByRole("group", { name: "Suggestions" }).getByRole("button").nth(1);
  const name = (await chip.getAttribute("aria-label"))!.split(":")[0];
  await chip.click();
  await expectStripOpen(page, chip);
  await chip.click();
  await expect(page.getByRole("article", { name }).last()).toBeVisible();
  await expectUnderHeader(page, name);
});
