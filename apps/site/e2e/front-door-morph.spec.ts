import { type Page, expect, test } from "@playwright/test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { samplesWhenStill, startSamples } from "./door-motion";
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

async function openDoorWithChips(page: Page) {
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
        facts: { sell_high: "2 to sell", weak_spots: "RB is thin" },
        urgent: ["sell_high", "weak_spots"],
      }),
    }),
  );
  await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "test"));
  await page.goto(`${server.url}${DOOR}`);
  await (await settledTeamPicker(page)).getByRole("radio").first().click();
}

test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

for (const name of ["Weak spots", "Sell high or buy low"]) {
  test(`a tap on the chip of ${name} morphs it into its question (ticket 47)`, async ({ page }) => {
    await openDoorWithChips(page);
    const chip = page
      .getByRole("group", { name: "Suggestions" })
      .getByRole("button", { name: new RegExp(`^${name}:`) });
    await expect(chip).toBeVisible();
    await page.waitForTimeout(800);
    await chip.click();
    await expect(page.getByRole("button", { name: `Open ${name}`, exact: true })).toBeVisible();
    await page.waitForTimeout(800);
    const from = (await chip.boundingBox())!;
    await startSamples(page, () => {
      const bubble = document.querySelector("section[aria-label='Thread'] article > p");
      return bubble ? Math.round(bubble.getBoundingClientRect().top) : null;
    });
    await chip.click();
    const tops = (await samplesWhenStill<number | null>(page)).filter(
      (top): top is number => top !== null,
    );
    const end = tops.at(-1)!;
    expect(Math.abs(end - from.y), "the question ends away from the chip").toBeGreaterThan(100);
    expect(
      tops[0] - end,
      `the question glides up from the chip (${from.y}px): ${tops.join(", ")}`,
    ).toBeGreaterThan(100);
    await expect(chip).toHaveCount(0);
  });
}
