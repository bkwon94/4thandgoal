import { expect, test } from "@playwright/test";

test("waits on the page", async ({ page }) => {
  await expect(page.locator("canvas")).toHaveAttribute("data-scene-state", "rest");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.evaluate(() => setTimeout(() => (location.href = "/week-07/"), 1000));
  await page.waitForFunction(() => document.fonts.status === "loaded");
  test.setTimeout(120_000);
});
