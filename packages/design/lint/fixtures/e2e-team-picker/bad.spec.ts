import { expect, test } from "@playwright/test";

test("presses a row in one chain", async ({ page }) => {
  await page.getByRole("dialog").getByRole("radio").first().click();
});

test("presses a row through variables", async ({ page }) => {
  const picker = page.getByRole("dialog", { name: "Which team is yours?" });
  await expect(picker).toBeVisible();
  const first = picker.getByRole("radio").first();
  await first.tap();
});
