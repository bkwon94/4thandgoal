import { chromium, test } from "@playwright/test";

test("launches one browser", async () => {
  const browser = await chromium.launch();
  await browser.close();
});
