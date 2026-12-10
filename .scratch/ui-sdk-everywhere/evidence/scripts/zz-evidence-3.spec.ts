/**
 * Scratch evidence script of ui-sdk-everywhere, part 3: the Grade button of AT-19 on the export of ZZ_CLIENT, built against
 * the local evidence API on 127.0.0.1:8791. It samples the button every 100 ms from the press until the grade shows.
 */
import { expect, test } from "@playwright/test";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => { server = await serveDir(OUT, 8792); });
test.afterAll(async () => { await server.close(); });
const log = (...a: unknown[]) => console.log(...a);

test(`AT-19 ${process.env.ZZ_CLIENT}: the Grade button shows the pending state and is disabled until the grade shows`, async ({ page }) => {
  test.setTimeout(240000);
  await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "localtest"));
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(server.url + "/analyze/");
  for (const slot of ["Your Team", "Team Two"]) {
    const pick = page.getByRole("button", { name: `Pick ${slot}` });
    if (await pick.count()) {
      await pick.click();
      const team = page.getByRole("dialog").getByRole("button").filter({ hasNotText: /In the trade/ }).filter({ hasNot: page.locator('[aria-label="Close"]') }).and(page.locator(":not([aria-label='Close'])")).first();
      log(`AT-19 ${slot}:`, (await team.textContent())?.trim());
      await team.click();
      await expect(page.getByRole("dialog")).toBeHidden();
    }
  }
  for (const side of ["Your Team", "Team Two"]) {
    await page.getByRole("button", { name: `Add a player ${side} gets` }).click();
    const sheet = page.getByRole("dialog");
    const box = sheet.getByRole("group", { name: /^Players of / }).getByRole("checkbox").first();
    log(`AT-19 ${side} gets:`, (await box.textContent())?.trim());
    await box.click();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  }
  const grade = page.getByRole("button", { name: "Grade the Trade" });
  const handle = await grade.elementHandle();
  const read = () => handle!.evaluate((e) => ({ text: e.textContent?.trim(), disabled: (e as HTMLButtonElement).disabled, ariaDisabled: e.getAttribute("aria-disabled"), ariaBusy: e.getAttribute("aria-busy"), connected: e.isConnected })).catch(() => null);
  log("AT-19 before the press:", JSON.stringify(await read()));
  let posts = 0;
  page.on("request", (r) => { if (r.method() === "POST" && r.url().endsWith("/analyze")) posts++; });
  await grade.click();
  const t0 = Date.now();
  // A second press while the grade is pending.
  await page.waitForTimeout(300);
  await handle!.evaluate((e) => (e as HTMLElement).click()).catch(() => undefined);
  log("AT-19 a second press 300 ms after the first, while pending:", JSON.stringify(await read()));
  const seen: string[] = [];
  let last = "";
  for (;;) {
    const s = await read();
    const shown = await page.getByRole("tablist", { name: "The sides" }).isVisible();
    const key = JSON.stringify({ ...s, gradeShown: shown });
    if (key !== last) { seen.push(`+${Date.now() - t0} ms ${key}`); last = key; }
    if (shown) break;
    if (Date.now() - t0 > 200000) { seen.push("no grade after 200 s"); break; }
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1500);
  for (const line of seen) log("AT-19 change:", line);
  log("AT-19 the same button 1.5 s later:", JSON.stringify(await read()));
  log("AT-19 POST requests to /analyze after two presses:", posts);
  const buttons = await page.getByRole("button").evaluateAll((els) => els.filter((e) => (e as HTMLElement).checkVisibility()).map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30)));
  log("AT-19 visible buttons after the grade:", JSON.stringify(buttons));
  const edit = page.getByRole("button", { name: /^Edit/ }).first();
  if (await edit.count()) {
    await edit.click();
    const again = page.getByRole("button", { name: "Grade the Trade" });
    await expect(again).toBeVisible();
    log("AT-19 the Grade button after a press on Edit:", JSON.stringify(await again.evaluate((e) => ({ text: e.textContent?.trim(), disabled: (e as HTMLButtonElement).disabled, ariaDisabled: e.getAttribute("aria-disabled"), ariaBusy: e.getAttribute("aria-busy") }))));
  }
  log("AT-19 visible text of the page under the form:", JSON.stringify((await page.locator("main").innerText()).slice(0, 300)));
});
