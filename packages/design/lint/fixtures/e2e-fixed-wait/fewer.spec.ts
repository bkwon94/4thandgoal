import { test } from "@playwright/test";

test("holds one wait of a count of two", async ({ page }) => {
  await page.waitForTimeout(1200);
});
