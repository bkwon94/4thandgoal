import { expect, test } from "@playwright/test";
import { settledTeamPicker } from "../../../../../apps/site/e2e/team-picker";

test("presses a row of the settled picker", async ({ page }) => {
  await (await settledTeamPicker(page)).getByRole("radio").first().click();
});

test("presses a row of the settled picker through variables", async ({ page }) => {
  const picker = await settledTeamPicker(page);
  const first = picker.getByRole("radio").first();
  await first.tap();
});

test("presses a radio outside a dialog, and a button in a dialog", async ({ page }) => {
  await page.getByRole("radiogroup", { name: "Mode" }).getByRole("radio").first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("dialog").getByRole("radio")).toHaveCount(0);
});
