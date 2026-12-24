import { type Page, devices, expect, test } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { SIM_ANNOUNCEMENT } from "../src/app/_routes/sim/announcement";
import { LOAD_BEAT_MS } from "../src/app/use-announcement";
import { skipAnnouncements } from "./announcement";
import { serveDir } from "./serve";
import { settledTeamPicker } from "./team-picker";
import { skipTour } from "./tour";

test.beforeEach(async ({ page }) => {
  await skipTour(page);
  await skipAnnouncements(page);
});

const OUT = join(process.cwd(), "out");
const DOOR = existsSync(join(OUT, "ask", "index.html")) ? "/ask/" : "/";
const KEYBOARD = 336;

const { defaultBrowserType: _browser, ...phone } = devices["iPhone 15"];
test.use({
  ...phone,
  browserName: "webkit",
  viewport: { width: 393, height: 852 },
  isMobile: false,
  reducedMotion: "no-preference",
});

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

async function fakeViewport(page: Page) {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.addInitScript(() => {
    localStorage.removeItem("cpc.passphrase");
    let keyboard = 0;
    // WARNING: Object.assign copies a getter value once, so defineProperties keeps the height getter of the fake viewport live.
    const view = Object.defineProperties(new EventTarget(), {
      height: { get: () => innerHeight - keyboard },
      offsetTop: { value: 0 },
    });
    Object.defineProperty(window, "visualViewport", { get: () => view });
    Object.assign(window, {
      openKeyboard: (height: number) => {
        keyboard = height;
        view.dispatchEvent(new Event("resize"));
      },
    });
  });
}

async function stallKeyboardSlide(page: Page) {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const animation = animate.call(this, keyframes, options);
      const to = keyframes && !Array.isArray(keyframes) ? keyframes.translate : undefined;
      if (Array.isArray(to) && to.at(-1) === "0 0") {
        animation.currentTime = 60;
        animation.playbackRate = 0;
        window.setTimeout(() => (animation.playbackRate = 1), 600);
      }
      return animation;
    };
  });
}

async function boxAndKeyboard(page: Page) {
  const field = page
    .getByRole("dialog")
    .getByLabel("League passphrase", { exact: true })
    .and(page.locator("input"));
  const form = page.getByRole("dialog").getByRole("form", { name: "Passphrase" });
  const inset = () =>
    form.evaluate((formEl) => {
      let el: HTMLElement | SVGElement | null = formEl;
      while (el && !el.style.getPropertyValue("--keyboard-inset")) el = el.parentElement;
      return el?.style.getPropertyValue("--keyboard-inset") ?? "";
    });
  await expect
    .poll(inset, { message: "the Drawer lifts the sheet by the keyboard" })
    .toBe(`${KEYBOARD}px`);
  const place = await form.evaluate(async (formEl, keyboard) => {
    let host: HTMLElement | SVGElement | null = formEl;
    while (host && !host.style.getPropertyValue("--keyboard-inset")) host = host.parentElement;
    // WARNING: A canceled Web Animation rejects its finished promise, so the wait uses Promise.allSettled and not Promise.all.
    const moving = (host ?? formEl)
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation.playState === "running" && animation.timeline === document.timeline,
      );
    await Promise.allSettled(moving.map((animation) => animation.finished));
    const box = formEl.getBoundingClientRect();
    return {
      top: Math.round(box.top),
      bottom: Math.round(box.bottom),
      keyboard: innerHeight - keyboard,
    };
  }, KEYBOARD);
  await expect(field).toBeFocused();
  return place;
}

async function tapAndOpenKeyboard(page: Page) {
  const field = page
    .getByRole("dialog")
    .getByLabel("League passphrase", { exact: true })
    .and(page.locator("input"));
  await expect(field).toBeFocused();
  await field.blur();
  await field.tap();
  await page.evaluate(
    (height) =>
      (window as unknown as { openKeyboard: (height: number) => void }).openKeyboard(height),
    KEYBOARD,
  );
}

async function startClock(page: Page) {
  await page.clock.install({ time: new Date(`${SIM_ANNOUNCEMENT.release}T12:00:00`) });
}

async function passLoadBeat(page: Page) {
  await page.clock.fastForward(LOAD_BEAT_MS + 1000);
  await expect(
    page.getByRole("dialog"),
    "no Announcement and no Tour covers the front door before the first tap",
  ).toHaveText([]);
}

async function askForPassphrase(page: Page) {
  const ask = page.getByRole("textbox", { name: "Ask a question" });
  await ask.tap();
  await ask.fill("Who should I start?");
  await page.getByRole("button", { name: "Send" }).tap();
  await expect(page.getByRole("dialog", { name: "What is the league passphrase?" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Thread" }).getByRole("form", { name: "Passphrase" }),
    "the Thread holds no passphrase box",
  ).toHaveCount(0);
}

test.describe("the passphrase box of the passphrase modal with the iOS keyboard (AT-51)", () => {
  test("the team sheet asks only for the team, and the box sits above the keyboard on the first Topic tap", async ({
    page,
  }) => {
    await fakeViewport(page);
    await stallKeyboardSlide(page);
    await startClock(page);
    await page.goto(`${server.url}${DOOR}`);
    await (await settledTeamPicker(page)).getByRole("radio").first().tap();
    await expect(
      page.getByRole("dialog"),
      "the pick of the team closes the sheet, and no modal opens on its own",
    ).toHaveCount(0);
    await passLoadBeat(page);
    await page
      .getByRole("group", { name: "Suggestions" })
      .getByRole("button", { name: "More" })
      .tap();
    await page.getByRole("list", { name: "All Topics" }).getByRole("button").first().tap();
    await expect(
      page.getByRole("dialog", { name: "What is the league passphrase?" }),
    ).toBeVisible();
    await tapAndOpenKeyboard(page);
    const place = await boxAndKeyboard(page);
    console.log(
      `the box spans ${place.top} to ${place.bottom} px, and the keyboard starts at ${place.keyboard} px`,
    );
    expect(place.bottom, "the whole box is above the keyboard").toBeLessThanOrEqual(place.keyboard);
    expect(place.top, "the box is in view").toBeGreaterThanOrEqual(0);
  });

  test("the box sits above the keyboard with a kept team and no kept passphrase", async ({
    page,
  }) => {
    await fakeViewport(page);
    await stallKeyboardSlide(page);
    await startClock(page);
    await page.addInitScript(() => localStorage.setItem("cpc.your-team", "1"));
    await page.goto(`${server.url}${DOOR}`);
    await page.getByRole("textbox", { name: "Ask a question" }).waitFor();
    await passLoadBeat(page);
    await askForPassphrase(page);
    await tapAndOpenKeyboard(page);
    const place = await boxAndKeyboard(page);
    expect(place.bottom, "the whole box is above the keyboard").toBeLessThanOrEqual(place.keyboard);
    expect(place.top, "the box is in view").toBeGreaterThanOrEqual(0);
  });
});
