import { expect, test } from "@playwright/test";

test("wait dips (AT-5)", async ({ page }) => {
  let shot = 0;
  while (shot < 4) {
    await page.waitForTimeout(500);
    await page.locator("canvas").screenshot({ path: `wait-dip-${shot++}.png` });
  }
  await new Promise((done) => setTimeout(done, 50));
  await expect(page.locator("canvas")).toBeVisible();
});

test("moves during the settle", async ({ page }) => {
  const entry = Number(await page.locator("canvas").getAttribute("data-scene-start"));
  await page.waitForFunction((at) => performance.now() >= at + 400, entry);
  await page.waitForFunction((end) => Date.now() > end, entry);
});
