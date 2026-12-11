import { test } from "@playwright/test";

test("holds one known wait", async ({ page }) => {
  await page.waitForTimeout(1200);
});
