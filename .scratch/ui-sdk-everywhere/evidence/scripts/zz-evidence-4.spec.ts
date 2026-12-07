/**
 * Scratch evidence script of ui-sdk-everywhere, part 4: AT-4. The grade popover on a manager page under reduced motion, and
 * the count of running animations of document.getAnimations(). Each request to another host aborts.
 */
import { expect, test } from "@playwright/test";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => { server = await serveDir(OUT); });
test.afterAll(async () => { await server.close(); });
test.use({ reducedMotion: "reduce" });

for (const width of [375, 768, 1280]) {
  test(`AT-4 the grade popover opens with reduced motion at ${width} px`, async ({ page }) => {
    await page.route((url) => !["127.0.0.1", "localhost"].includes(url.hostname), (route) => route.abort());
    await page.setViewportSize({ width, height: 900 });
    await page.goto(server.url + "/2026/managers/7/");
    console.log(`AT-4 ${width} px: matchMedia(prefers-reduced-motion: reduce) = ${await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)}`);
    const trigger = page.getByRole("button", { name: /how the grade reads/ }).first();
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "How The Grade Reads" });
    await expect(dialog).toBeVisible();
    const counts = await page.evaluate(() => {
      const all = document.getAnimations();
      return { all: all.length, running: all.filter((a) => a.playState === "running").length, states: all.map((a) => a.playState) };
    });
    console.log(`AT-4 ${width} px: popover visible = ${await dialog.isVisible()}, trigger aria-expanded = ${await trigger.getAttribute("aria-expanded")}, document.getAnimations(): ${JSON.stringify(counts)}`);
  });
}
