import { type Page, devices, expect, test } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { TOPICS } from "../src/app/front-door/topics";
import { serveDir } from "./serve";
import { settledTeamPicker } from "./team-picker";
import { skipTour } from "./tour";

test.beforeEach(({ page }) => skipTour(page));

const OUT = join(process.cwd(), "out");
const DOOR = existsSync(join(OUT, "ask", "index.html")) ? "/ask/" : "/";

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

async function readPills(row: ReturnType<Page["getByRole"]>) {
  return row.evaluate((element) =>
    [...element.querySelectorAll("button")].map((pill) => {
      const style = getComputedStyle(pill);
      const label = pill.querySelector("span")!;
      return {
        text: pill.innerText.trim(),
        top: pill.offsetTop,
        pad: Math.min(parseFloat(style.paddingLeft), parseFloat(style.paddingRight)),
        cut: label.scrollWidth > label.clientWidth,
      };
    }),
  );
}

function expectWholePills(pills: Awaited<ReturnType<typeof readPills>>) {
  expect(new Set(pills.map((pill) => pill.top)).size, "the Suggestions row is one line").toBe(1);
  for (const pill of pills) {
    expect(pill.pad, `${pill.text} has a side pad of 16 px or more`).toBeGreaterThanOrEqual(16);
    expect(pill.cut, `${pill.text} shows its whole label`).toBe(false);
  }
}

for (const width of [375, 768, 1280]) {
  test(`the front door shows its 3 Suggestion chips whole at ${width}px (AT-4 of front-door)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${server.url}${DOOR}`);
    await (await settledTeamPicker(page)).getByRole("radio").first().click();
    const row = page.getByRole("group", { name: "Suggestions" });
    await expect(row).toBeVisible();
    const chips = row.getByRole("button").filter({ hasNotText: /^More$/ });
    await expect(chips).toHaveCount(3);
    await expect(chips.last()).toHaveCSS("opacity", "1");
    expectWholePills(await readPills(row));
  });
}

test("the 3 widest chip labels show whole in one row with More at 375px (AT-42)", async ({
  page,
}) => {
  let widest: string[] = [];
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.route("**/clients/**", () => {});
  await page.route("**/clients/*/suggestions", (route) =>
    route.fulfill({
      status: route.request().method() === "OPTIONS" ? 204 : 200,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "POST",
      },
      contentType: "application/json",
      body: JSON.stringify({
        facts: Object.fromEntries(widest.map((key) => [key, "a fact"])),
        urgent: widest,
      }),
    }),
  );
  await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "test"));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${server.url}${DOOR}`);
  await (await settledTeamPicker(page)).getByRole("radio").first().click();
  const row = page.getByRole("group", { name: "Suggestions" });
  widest = await row
    .getByRole("button", { name: "More" })
    .locator("span")
    .first()
    .evaluate(
      async (more, topics) => {
        await document.fonts.ready;
        const canvas = document.createElement("canvas").getContext("2d")!;
        canvas.font = getComputedStyle(more).font;
        const width = (text: string) => canvas.measureText(text).width;
        return [...topics]
          .sort((one, two) => width(two.chip) - width(one.chip))
          .slice(0, 3)
          .map((topic) => topic.key);
      },
      TOPICS.map(({ key, chip }) => ({ key, chip })),
    );
  await page.reload();
  const chips = row.getByRole("button").filter({ hasNotText: /^More$/ });
  await expect(chips).toHaveText(
    widest.map((key) => TOPICS.find((topic) => topic.key === key)!.chip),
  );
  await expect(row.locator("button")).toHaveCount(4);
  await expect(chips.last()).toHaveCSS("opacity", "1");
  expectWholePills(await readPills(row));
});

const { defaultBrowserType: _browser, ...phone } = devices["iPhone 15"];

async function fakeKeyboard(page: Page) {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.addInitScript(() => {
    localStorage.setItem("cpc.passphrase", "test");
    const keyboard = () => (document.activeElement?.tagName === "INPUT" ? 336 : 0);
    const view = {
      get height() {
        return innerHeight - keyboard();
      },
      offsetTop: 0,
      addEventListener() {},
      removeEventListener() {},
    };
    Object.defineProperty(window, "visualViewport", { get: () => view });
  });
}

test.describe("Send on a phone with the keyboard open", () => {
  test.use({ ...phone, reducedMotion: "no-preference" });

  test("one tap on Send sends while the field has the focus (ticket 34)", async ({ page }) => {
    await fakeKeyboard(page);
    await page.goto(`${server.url}${DOOR}`);
    await (await settledTeamPicker(page)).getByRole("radio").first().tap();
    const field = page.getByRole("textbox", { name: "Ask a question" });
    const send = page.getByRole("button", { name: "Send" });
    const thread = page.getByRole("region", { name: "Thread" });
    await field.tap();
    await field.fill("Who should I start?");
    await send.tap();
    await expect(field).toHaveValue("");
    await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();
    await field.tap();
    await field.fill("Who should I sit?");
    await expect(field).toBeFocused();
    await send.tap();
    await expect(field, "one tap on Send sends the question").toHaveValue("");
    await expect(thread.getByText("Who should I sit?")).toBeVisible();
    await expect(field, "Send closes the keyboard").not.toBeFocused();
  });

  test("each tap on a Suggestion chip acts while the field has the focus (ticket 37)", async ({
    page,
  }) => {
    await fakeKeyboard(page);
    await page.goto(`${server.url}${DOOR}`);
    await (await settledTeamPicker(page)).getByRole("radio").first().tap();
    const field = page.getByRole("textbox", { name: "Ask a question" });
    const row = page.getByRole("group", { name: "Suggestions" });
    await field.tap();
    await field.fill("Who should I start?");
    await page.getByRole("button", { name: "Send" }).tap();
    await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();
    const chip = row
      .getByRole("button")
      .filter({ hasNotText: /^More$/ })
      .first();
    const name = (await chip.getAttribute("aria-label"))!;
    await field.tap();
    await expect(field).toBeFocused();
    await chip.tap();
    await expect(chip, "one tap on the chip shows its fact").toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(
      page.getByRole("button", { name: `Open ${name.split(":")[0]}`, exact: true }),
      "the strip shows",
    ).toBeVisible();
    await expect(field, "the first tap keeps the keyboard").toBeFocused();
    await chip.tap();
    await expect(
      row.getByRole("button", { name }),
      "the second tap on the chip picks it",
    ).toHaveCount(0);
    await expect(field, "a chip closes the keyboard").not.toBeFocused();
  });
});

test.describe("the ask box on a phone with the keyboard open", () => {
  test.use({ ...phone, reducedMotion: "no-preference" });

  async function gapOverKeyboard(page: Page) {
    const form = page.getByRole("form", { name: "Ask" });
    return form.evaluate((element) =>
      Math.round(innerHeight - 336 - element.getBoundingClientRect().bottom),
    );
  }

  test("the ask box sits right above the keyboard in the empty Thread and in a Thread with an entry", async ({
    page,
  }) => {
    await fakeKeyboard(page);
    await page.goto(`${server.url}${DOOR}`);
    await (await settledTeamPicker(page)).getByRole("radio").first().tap();
    const field = page.getByRole("textbox", { name: "Ask a question" });
    await field.tap();
    await expect
      .poll(() => gapOverKeyboard(page), {
        message: "the ask box of the empty Thread sits right above the keyboard",
      })
      .toBe(12);
    await field.blur();
    await expect(page.getByRole("button", { name: /Change the team/ })).toBeVisible();
    await expect.poll(() => gapOverKeyboard(page)).toBeLessThan(0);
    await field.tap();
    await field.fill("Who should I start?");
    await page.getByRole("button", { name: "Send" }).tap();
    await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();
    await field.tap();
    await expect(field).toBeFocused();
    await expect
      .poll(() => gapOverKeyboard(page), {
        message: "the ask box of the Thread sits right above the keyboard",
      })
      .toBe(12);
  });

  test("the ask box of the empty Thread shows whole when the layout viewport shrinks with the keyboard", async ({
    page,
  }) => {
    await page.route(
      (url) => url.hostname !== "127.0.0.1",
      (route) => route.abort(),
    );
    await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "test"));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${server.url}${DOOR}`);
    await (await settledTeamPicker(page)).getByRole("radio").first().tap();
    const field = page.getByRole("textbox", { name: "Ask a question" });
    const form = page.getByRole("form", { name: "Ask" });
    await field.tap();
    await expect(field).toBeFocused();
    await page.setViewportSize({ width: 375, height: 233 });
    await expect
      .poll(async () => (await form.boundingBox())!.y + (await form.boundingBox())!.height, {
        message: "the foot of the ask box is in the shrunk view",
      })
      .toBeLessThanOrEqual(233);
    expect(
      (await form.boundingBox())!.y,
      "the top of the ask box is in the view",
    ).toBeGreaterThanOrEqual(0);
    await field.blur();
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole("button", { name: /Change the team/ })).toBeVisible();
  });
});
