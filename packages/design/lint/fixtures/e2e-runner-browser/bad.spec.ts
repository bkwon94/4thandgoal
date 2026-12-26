import { type Browser, chromium, test, webkit } from "@playwright/test";

const phone = process.env.PHONE === "1";
let browser: Browser;

test.beforeAll(async () => {
  browser = await (phone ? webkit : chromium).launch();
});

test.afterAll(async () => {
  await browser.close();
});

test("opens a page in a kept profile", async () => {
  const context = await webkit.launchPersistentContext("profile");
  await context.close();
});
