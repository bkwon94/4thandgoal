/**
 * The menu sheet at the size of an iPhone, in WebKit, on the static export in out/ of the current CLIENT, with motion on.
 * A tap on "Past weeks" opens and closes the list of weeks, and the top edge of the sheet stays still on each frame.
 * A second test holds each tap for some frames, as a slow CI runner does, so the motion of the list starts late.
 */
import { type Page, expect, test } from "@playwright/test";
import { join } from "node:path";
import { samplesWhenStill, startSamples } from "./door-motion";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");

// The browser of a file is set at its top, because a group cannot pick the browser. iOS Safari runs on WebKit.
test.use({
  browserName: "webkit",
  viewport: { width: 390, height: 660 },
  reducedMotion: "no-preference",
});

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

/* The top edge of the menu sheet and the height of the list of weeks, in px, as the page lays them out on this frame. The
   sheet is the dialog that holds the nav "Pages", and the list is the panel that "Past weeks" controls. The function
   runs in the page, so it holds its own lookups. */
const readSheet = () => {
  const sheet = document.querySelector('nav[aria-label="Pages"]')!.closest('[role="dialog"]')!;
  const past = [...sheet.querySelectorAll("button")].find(
    (button) => button.textContent?.trim() === "Past weeks",
  )!;
  return {
    top: sheet.getBoundingClientRect().top,
    list: document.getElementById(past.getAttribute("aria-controls")!)!.getBoundingClientRect()
      .height,
  };
};

/* Hold each tap on "Past weeks" for `frames` frames before the page gets it. A slow CI runner starts the motion of the
   list late after the tap, and this makes that late start the same on each run. The page code does not change. */
async function holdPastTaps(page: Page, frames: number) {
  await page.evaluate((frames) => {
    const replays = new WeakSet<Event>();
    window.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest("button");
        if (replays.has(event) || button?.textContent?.trim() !== "Past weeks") return;
        event.stopImmediatePropagation();
        let left = frames;
        const wait = () => {
          if (left-- > 0) return requestAnimationFrame(wait);
          const replay = new MouseEvent("click", { bubbles: true, cancelable: true });
          replays.add(replay);
          button.dispatchEvent(replay);
        };
        requestAnimationFrame(wait);
      },
      true,
    );
  }, frames);
}

/* Tap "Past weeks", wait for the list of weeks to move, sample the sheet on each frame until it stands still, and return
   the samples. The one loop of startSamples keeps on, and each tap only clears its samples. A second loop would push
   two samples per frame, so the 20 still samples would be only 10 frames. The wait for the move keeps the still frames
   before a late motion out of the still check. */
async function togglePast(page: Page, expanded: boolean) {
  const button = page.getByRole("button", { name: "Past weeks" });
  const listHeight = () => page.evaluate(readSheet).then((sheet) => sheet.list);
  const before = await listHeight();
  await page.evaluate(() => {
    (window as unknown as { doorSamples: unknown[] }).doorSamples = [];
  });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", String(expanded));
  await expect.poll(listHeight).not.toBe(before);
  return samplesWhenStill<{ top: number; list: number }>(page);
}

/* Open the menu sheet, wait for its drop to end, then open and close "Past weeks". Each tap waits `hold` frames. */
async function checkTopEdge(page: Page, hold: number) {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.goto(`${server.url}/rankings/`);
  await page.getByRole("button", { name: "Open the menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Pages" });
  await expect(sheet).toBeVisible();
  // Wait for the drop of the sheet to end, so the samples hold only the motion of "Past weeks".
  await startSamples(page, readSheet);
  const rest = (await samplesWhenStill<{ top: number; list: number }>(page)).at(-1)!.top;
  if (hold > 0) await holdPastTaps(page, hold);

  for (const step of ["opens", "closes"]) {
    const samples = await togglePast(page, step === "opens");
    const lists = samples.map((sample) => sample.list);
    // The list of weeks moves, so the samples hold the frames of the motion.
    expect(
      Math.max(...lists) - Math.min(...lists),
      `the list of weeks grows or shrinks as Past weeks ${step}`,
    ).toBeGreaterThan(20);
    const drift = Math.max(...samples.map((sample) => Math.abs(sample.top - rest)));
    expect(
      drift,
      `the top edge of the menu sheet moves ${drift}px as Past weeks ${step}`,
    ).toBeLessThanOrEqual(1);
  }
}

test("the top edge of the menu sheet stays still while Past weeks opens and closes", async ({
  page,
}) => {
  await checkTopEdge(page, 0);
});

test("the top edge of the menu sheet stays still when the motion of Past weeks starts late", async ({
  page,
}) => {
  // 30 frames is about 0.5 s, more than the 20 still frames that samplesWhenStill waits for.
  await checkTopEdge(page, 30);
});

/* With reduced motion the list of weeks opens at full height at once, and no part of its panel runs a transition.
   The panel of ui-sdk holds data-starting-style from the tap until a frame and a timer later, and the start style of the
   grow panel is a row of 0fr. A busy runner can paint a frame inside that span, so a read one frame after the tap can
   see a height of 0 with no motion at all. The test reads the panel at the moment the start style leaves it instead.
   With motion on, a transition of the rows starts at that moment, and the height is near 0. */
test("with reduced motion Past weeks opens at once, with no transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.goto(`${server.url}/rankings/`);
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(page.getByRole("dialog", { name: "Pages" })).toBeVisible();
  const past = page.getByRole("button", { name: "Past weeks" });
  const id = (await past.getAttribute("aria-controls"))!;
  // Watch the panel before the tap, so the read happens on the change of its attributes and not after a fixed time.
  await page.locator(`#${id}`).evaluate((panel) => {
    const store = window as unknown as { pastOpen?: { height: number; running: number } };
    const observer = new MutationObserver(() => {
      if (panel.hasAttribute("hidden") || panel.hasAttribute("data-starting-style")) return;
      if (!panel.hasAttribute("data-open")) return;
      observer.disconnect();
      store.pastOpen = {
        height: panel.getBoundingClientRect().height,
        running: panel
          .getAnimations({ subtree: true })
          .filter((animation) => animation.playState === "running").length,
      };
    });
    observer.observe(panel, { attributes: true });
  });
  await past.click();
  await expect(past).toHaveAttribute("aria-expanded", "true");
  // The panel at the moment its start style leaves holds the end state: the full height, and no running transition.
  const first = (await (
    await page.waitForFunction(
      () => (window as unknown as { pastOpen?: { height: number; running: number } }).pastOpen,
    )
  ).jsonValue())!;
  const list = page.getByRole("list", { name: "Past weeks" });
  const full = (await list.boundingBox())!.height;
  expect(first.running).toBe(0);
  expect(first.height).toBeGreaterThanOrEqual(full);
});

/* AT-7 of ui-sdk-everywhere: a swipe closes the open menu sheet, and the menu button takes the focus back. The sheet
   drops from the top band, so its edge is the top, and the swipe that closes it moves up toward the band. */
test("a swipe toward the band closes the menu sheet, and the menu button takes the focus back", async ({
  page,
}) => {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.goto(`${server.url}/rankings/`);
  const button = page.getByRole("button", { name: "Open the menu" });
  await button.click();
  const sheet = page.getByRole("dialog", { name: "Pages" });
  await expect(sheet).toBeVisible();
  // Wait for the drop of the sheet to end, so the swipe starts on a sheet at rest.
  await startSamples(page, readSheet);
  await samplesWhenStill<{ top: number; list: number }>(page);

  // The swipe starts on the grip at the foot of the sheet and moves up past the top of the view, in small steps, as a
  // finger does.
  const box = (await sheet.locator('[data-name="sheet-grip"]').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, 0, { steps: 20 });
  await page.mouse.up();

  await expect(sheet).toBeHidden();
  await expect(button).toBeFocused();
});

/* Seam 1 of eggs-removal: the open menu sheet lists no entry that names eggs or an egg board. */
test("the menu sheet lists no egg entry", async ({ page }) => {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.goto(`${server.url}/rankings/`);
  await page.getByRole("button", { name: "Open the menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Pages" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("link", { name: /egg/i })).toHaveCount(0);
  await expect(sheet.locator('a[href*="egg"]')).toHaveCount(0);
  expect(await sheet.innerText()).not.toMatch(/egg/i);
});
