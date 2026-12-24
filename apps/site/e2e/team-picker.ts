import { type Locator, type Page, expect } from "@playwright/test";

export async function settledTeamPicker(page: Page): Promise<Locator> {
  const picker = page.getByRole("dialog", { name: "Which team is yours?" });
  const rows = picker.getByRole("radiogroup");
  await expect
    .poll(
      () =>
        rows.evaluate(
          (group) =>
            [...group.children].every((row) => getComputedStyle(row).opacity === "1") &&
            group
              .getAnimations({ subtree: true })
              .every((animation) => animation.playState !== "running"),
        ),
      { message: "each row of the team picker is at rest" },
    )
    .toBe(true);
  return picker;
}
