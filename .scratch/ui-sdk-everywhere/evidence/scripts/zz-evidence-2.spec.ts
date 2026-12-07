/**
 * Scratch evidence script of ui-sdk-everywhere, part 2: analyzer checks on the static export of CLIENT=cpc, built against
 * the local evidence API. The API runs on 127.0.0.1:8791 with real Sleeper data and real Claude calls. It prints what each check reads.
 */
import { type Page, expect, test } from "@playwright/test";
import { join } from "node:path";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => { server = await serveDir(OUT, 8792); });
test.afterAll(async () => { await server.close(); });
const log = (...a: unknown[]) => console.log(...a);

async function openAnalyzer(page: Page) {
  // The kept team is Bo Girds (roster 6), and the passphrase is the one of the local API.
  await page.addInitScript(() => { localStorage.setItem("cpc.your-team", "6"); localStorage.setItem("cpc.passphrase", "localtest"); });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(server.url + "/analyze/");
  await expect(page.getByRole("button", { name: /Your Team: Bo Girds/ })).toBeVisible({ timeout: 30000 });
}
async function pickTeamTwo(page: Page) {
  await page.getByRole("button", { name: "Pick Team Two" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Omarion Himpton/ }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("AT-27 the player sheet list is a checkbox group, and a press checks the first player", async ({ page }) => {
  await openAnalyzer(page);
  await pickTeamTwo(page);
  await page.getByRole("button", { name: "Add a player Your Team gets" }).click();
  const sheet = page.getByRole("dialog");
  const group = sheet.getByRole("group", { name: /^Players of / });
  await expect(group).toBeVisible();
  log("AT-27 group:", JSON.stringify(await group.evaluate((e) => ({ role: e.getAttribute("role"), label: e.getAttribute("aria-label"), slot: e.getAttribute("data-slot") }))));
  const first = group.getByRole("checkbox").first();
  const read = () => first.evaluate((e) => ({ text: e.textContent?.trim(), role: e.getAttribute("role"), checked: e.getAttribute("aria-checked"), slot: e.getAttribute("data-slot") }));
  log("AT-27 first row before the press:", JSON.stringify(await read()));
  await first.click();
  log("AT-27 first row after the press:", JSON.stringify(await read()));
  log("AT-27 second row after the press:", JSON.stringify(await group.getByRole("checkbox").nth(1).evaluate((e) => ({ text: e.textContent?.trim(), checked: e.getAttribute("aria-checked") }))));
  await expect(first).toHaveAttribute("aria-checked", "true");
});

test("AT-35 each toggle of the trade block shows visible text", async ({ page }) => {
  await openAnalyzer(page);
  await page.getByRole("radio", { name: "Find a trade" }).click();
  const strip = page.getByRole("group", { name: "Trade block" });
  await expect(strip).toBeVisible({ timeout: 30000 });
  const toggles = await strip.getByRole("button").evaluateAll((els) => {
    const visibleText = (el: Element): string => [...el.childNodes].map((n) => {
      if (n.nodeType === Node.TEXT_NODE) return n.textContent ?? "";
      if (!(n instanceof Element)) return "";
      if (n.getAttribute("aria-hidden") === "true" || n.classList.contains("sr-only")) return "";
      if (!(n as HTMLElement).checkVisibility({ opacityProperty: true, visibilityProperty: true })) return "";
      return visibleText(n);
    }).join("");
    return els.map((e) => ({ name: e.getAttribute("aria-label"), pressed: e.getAttribute("aria-pressed"), slot: e.getAttribute("data-slot"), visibleText: visibleText(e).trim() }));
  });
  log("AT-35 toggles:", toggles.length);
  for (const t of toggles) log("AT-35 toggle:", JSON.stringify(t));
  log("AT-35 toggles with empty visible text:", toggles.filter((t) => !t.visibleText).length);
});

test("AT-19 the Grade button shows the pending state and is disabled until the grade shows", async ({ page }) => {
  test.setTimeout(240000);
  await openAnalyzer(page);
  await pickTeamTwo(page);
  for (const side of ["Your Team", "Team Two"]) {
    await page.getByRole("button", { name: `Add a player ${side} gets` }).click();
    const sheet = page.getByRole("dialog");
    const box = sheet.getByRole("group", { name: /^Players of / }).getByRole("checkbox").first();
    log(`AT-19 ${side} gets:`, (await box.textContent())?.trim());
    await box.click();
    const done = sheet.getByRole("button", { name: /^Done/ });
    if (await done.count()) await done.first().click(); else await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  }
  const grade = page.getByRole("button", { name: /Grade the Trade|Grading/ }).first();
  const state = () => grade.evaluate((e) => ({ text: e.textContent?.trim(), disabled: (e as HTMLButtonElement).disabled, ariaDisabled: e.getAttribute("aria-disabled"), ariaBusy: e.getAttribute("aria-busy"), pending: e.getAttribute("data-pending") ?? e.getAttribute("data-loading") })).catch(() => null);
  log("AT-19 before the press:", JSON.stringify(await state()));
  const handle = await grade.elementHandle();
  await grade.click();
  const t0 = Date.now();
  const seen: string[] = [];
  let last = "";
  for (;;) {
    const s = await handle!.evaluate((e) => ({ text: e.textContent?.trim(), disabled: (e as HTMLButtonElement).disabled, ariaDisabled: e.getAttribute("aria-disabled"), ariaBusy: e.getAttribute("aria-busy"), connected: e.isConnected })).catch(() => null);
    const shown = await page.getByRole("tablist", { name: "The sides" }).isVisible();
    const key = JSON.stringify({ ...s, gradeShown: shown });
    if (key !== last) { seen.push(`+${Date.now() - t0} ms ${key}`); last = key; }
    if (shown) break;
    if (Date.now() - t0 > 200000) { seen.push("no grade after 200 s"); break; }
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1500);
  const after = JSON.stringify(await handle!.evaluate((e) => ({ text: e.textContent?.trim(), disabled: (e as HTMLButtonElement).disabled, ariaBusy: e.getAttribute("aria-busy"), connected: e.isConnected })).catch(() => null));
  for (const line of seen) log("AT-19 change:", line);
  log("AT-19 the same button 1.5 s after the grade shows:", after);
  const again = page.getByRole("button", { name: /Grade|Grading/ });
  log("AT-19 buttons whose name has Grade after the grade shows:", JSON.stringify(await again.evaluateAll((els) => els.map((e) => ({ text: e.textContent?.trim().slice(0, 40), disabled: (e as HTMLButtonElement).disabled, visible: (e as HTMLElement).checkVisibility() })))));
});
