import { type Page, devices, expect, test } from "@playwright/test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");

function hasWrapped(): boolean {
  if (!existsSync(OUT)) return false;
  return readdirSync(OUT)
    .filter((name) => /^\d{4}$/.test(name))
    .some((season) => existsSync(join(OUT, season, "wrapped.json")));
}

const WRAPPED = hasWrapped();

const { defaultBrowserType: _browser, ...phone } = devices["iPhone 13"];
test.use({
  ...phone,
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

async function shownCard(page: Page): Promise<number> {
  const label = await page
    .getByRole("group", { name: /^Card \d+ of \d+$/ })
    .getAttribute("aria-label");
  return Number(/^Card (\d+)/.exec(label ?? "")?.[1]);
}

async function tapStage(page: Page, side: "left" | "right") {
  const box = (await page.getByTestId("wrapped-stage").boundingBox())!;
  const x = box.x + box.width * (side === "right" ? 0.8 : 0.2);
  await page.touchscreen.tap(x, box.y + box.height / 2);
}

test("a touch tap on the right half of a card shows the next card, and the left half goes back", async ({
  page,
}) => {
  test.skip(!WRAPPED, "this build has no wrapped.json");
  await page.goto(`${server.url}/?wrapped=league`);
  const player = page.getByTestId("wrapped-player");
  await expect(player).toBeVisible();

  const first = await shownCard(page);
  await tapStage(page, "right");
  await expect(
    page.getByRole("group", { name: new RegExp(`^Card ${first + 1} of`) }),
  ).toBeVisible();
  await expect(player).toBeVisible();
  await expect(page).toHaveURL(/[?&]wrapped=league/);

  const second = await shownCard(page);
  await tapStage(page, "left");
  await expect(
    page.getByRole("group", { name: new RegExp(`^Card ${second - 1} of`) }),
  ).toBeVisible();
  await expect(player).toBeVisible();
  await expect(page).toHaveURL(/[?&]wrapped=league/);
});
