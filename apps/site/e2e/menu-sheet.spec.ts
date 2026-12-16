import { type Page, expect, test } from "@playwright/test";
import { join } from "node:path";
import { samplesWhenStill, startSamples } from "./door-motion";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");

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

async function checkTopEdge(page: Page, hold: number) {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.goto(`${server.url}/rankings/`);
  await page.getByRole("button", { name: "Open the menu" }).click();
  const sheet = page.getByRole("dialog", { name: "Pages" });
  await expect(sheet).toBeVisible();
  await startSamples(page, readSheet);
  const rest = (await samplesWhenStill<{ top: number; list: number }>(page)).at(-1)!.top;
  if (hold > 0) await holdPastTaps(page, hold);

  for (const step of ["opens", "closes"]) {
    const samples = await togglePast(page, step === "opens");
    const lists = samples.map((sample) => sample.list);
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
  await checkTopEdge(page, 30);
});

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
  await startSamples(page, readSheet);
  await samplesWhenStill<{ top: number; list: number }>(page);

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
