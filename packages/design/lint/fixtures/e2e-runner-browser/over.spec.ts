import { chromium, test, webkit } from "@playwright/test";

test("launches two browsers", async () => {
  const chrome = await chromium.launch();
  const web = await webkit.launch();
  await web.close();
  await chrome.close();
});
