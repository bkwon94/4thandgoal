import { expect, test } from "@playwright/test";
import { gzipSync } from "node:zlib";
import { fitTests, openHome, serveHome, SIZES, WRAPPED } from "./wrapped-home";

test.use({ browserName: "webkit" });

const MAIN_HOME_GZIP_BYTES = 475078;
const GROWTH_LIMIT_BYTES = 1024;

const url = serveHome();

test("the JavaScript that / loads before a deck opens grows at most 1 KB over main", async ({
  browser,
}) => {
  test.skip(!WRAPPED, "this build has no wrapped.json");
  const context = await browser.newContext({ viewport: { width: 390, height: 660 } });
  const page = await context.newPage();
  const sizes: Promise<number>[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() !== "script") return;
    sizes.push(
      response
        .body()
        .then((body) => gzipSync(body).length)
        .catch(() => 0),
    );
  });
  await page.goto(`${url()}/`, { waitUntil: "networkidle" });
  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0);
  console.log(`/ loads ${sizes.length} scripts, ${total} B gzip; main ${MAIN_HOME_GZIP_BYTES} B`);
  expect(total - MAIN_HOME_GZIP_BYTES).toBeLessThanOrEqual(GROWTH_LIMIT_BYTES);
  await context.close();
});

fitTests("webkit", url);

test("the button of Your team opens the team picker first, then the deck of the pick", async ({
  browser,
}) => {
  test.skip(!WRAPPED, "this build has no wrapped.json");
  const page = await openHome(browser, url(), SIZES[0]);
  await page.getByRole("button", { name: /^Your \d{4} Fantasy Season Wrapped$/ }).tap();
  const picker = page.getByRole("dialog", { name: "Which team is yours?" });
  await expect(picker).toBeVisible();
  const rows = picker.getByRole("radiogroup");
  await rows.evaluate((group) => {
    for (const rise of group.getAnimations({ subtree: true })) {
      rise.effect!.updateTiming({ delay: 0, duration: 600 });
      rise.currentTime = 0;
    }
  });
  await rows.evaluate((group) =>
    Promise.all(group.getAnimations({ subtree: true }).map((rise) => rise.finished)),
  );
  const first = picker.getByRole("radio").first();
  const name = (await first.textContent())!.replace(/\s*\d+-\d+.*$/, "").trim();
  await first.tap();
  await expect(
    page.getByRole("dialog", { name: new RegExp(`^Wrapped: ${name} \\d{4}$`) }),
  ).toBeVisible();
  await expect(page).toHaveURL(/[?&]wrapped=\d+/);
  await page.context().close();
});

test("a season with no wrapped.json keeps its home and shows no Wrapped button", async ({
  browser,
}) => {
  test.skip(WRAPPED, "this build has wrapped.json");
  const context = await browser.newContext({ viewport: { width: 390, height: 660 } });
  const page = await context.newPage();
  await page.goto(`${url()}/`);
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("button", { name: /Fantasy Season Wrapped/ })).toHaveCount(0);
  await context.close();
});
