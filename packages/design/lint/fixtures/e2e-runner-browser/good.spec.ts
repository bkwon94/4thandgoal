import { test } from "@playwright/test";

test.use({ browserName: "webkit" });

test("opens a page in the browser of the runner", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 660 } });
  await page.close();
});
