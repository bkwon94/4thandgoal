/**
 * Scratch evidence script of ui-sdk-everywhere, part 1: browser checks on the static export in out/ of CLIENT=cpc.
 * Each request to another host aborts, so the page calls no live API. It prints what each check reads.
 */
import { type Page, expect, test } from "@playwright/test";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { serveDir } from "./serve";
import { skipAnnouncements } from "./announcement";
import { skipTour } from "./tour";

const OUT = process.env.ZZ_OUT || join(process.cwd(), "out");
let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => { server = await serveDir(OUT); });
test.afterAll(async () => { await server.close(); });

async function blockOthers(page: Page) {
  await page.route((url) => !["127.0.0.1", "localhost"].includes(url.hostname), (route) => route.abort());
}
const log = (...a: unknown[]) => console.log(...a);

test("AT-23 the Playoff Race filter row on /2026/managers/ has one Tab stop, and ArrowRight moves the focus", async ({ page }) => {
  await blockOthers(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(server.url + "/2026/managers/");
  const row = page.getByRole("group", { name: "Playoff Race" });
  await expect(row).toBeVisible();
  const chips = row.getByRole("button");
  const info = await chips.evaluateAll((els) => els.map((e) => ({ text: e.textContent?.trim(), tabindex: e.getAttribute("tabindex"), pressed: e.getAttribute("aria-pressed") })));
  log("AT-23 row:", JSON.stringify(await row.evaluate((e) => ({ role: e.getAttribute("role"), label: e.getAttribute("aria-label"), slot: e.getAttribute("data-slot") }))));
  log("AT-23 chips:", JSON.stringify(info));
  log("AT-23 chips with tabindex 0:", info.filter((c) => c.tabindex === "0").length);
  // Put the focus on the chip, step one Tab stop back out of the row, then press Tab once.
  await chips.first().focus();
  await page.keyboard.press("Shift+Tab");
  const before = await page.evaluate(() => ({ tag: document.activeElement?.tagName, text: document.activeElement?.textContent?.trim().slice(0, 40), inRow: !!document.activeElement?.closest('[aria-label="Playoff Race"]') }));
  log("AT-23 focus before the Tab:", JSON.stringify(before));
  await page.keyboard.press("Tab");
  const afterTab = await page.evaluate(() => ({ text: document.activeElement?.textContent?.trim(), inRow: !!document.activeElement?.closest('[aria-label="Playoff Race"]') }));
  log("AT-23 focus after one Tab:", JSON.stringify(afterTab));
  await page.keyboard.press("ArrowRight");
  const afterArrow = await page.evaluate(() => ({ text: document.activeElement?.textContent?.trim(), inRow: !!document.activeElement?.closest('[aria-label="Playoff Race"]') }));
  log("AT-23 focus after ArrowRight:", JSON.stringify(afterArrow));
  await page.keyboard.press("Tab");
  const afterTab2 = await page.evaluate(() => ({ text: document.activeElement?.textContent?.trim().slice(0, 40), inRow: !!document.activeElement?.closest('[aria-label="Playoff Race"]') }));
  log("AT-23 focus after a second Tab:", JSON.stringify(afterTab2));
  expect(afterTab.inRow).toBe(true);
  expect(afterArrow.inRow).toBe(true);
  expect(afterArrow.text).not.toBe(afterTab.text);
});

test("AT-25 the step bar of the sim page is a segmented control, and its indicator sits under the pressed second step", async ({ page }) => {
  await blockOthers(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await skipTour(page);
  await skipAnnouncements(page);
  await page.addInitScript(() => localStorage.setItem("cpc.your-team", "1"));
  await page.goto(server.url + "/sim/2026/");
  const start = page.getByRole("button", { name: /^Sim week/ }).first();
  log("AT-25 start button:", await start.textContent());
  await start.click();
  const bar = page.getByRole("radiogroup", { name: "Parts of the week" });
  await expect(bar).toBeVisible();
  // Skip plays the games to their end, then moves on, so each step is played.
  const skip = page.getByRole("button", { name: "Skip" });
  for (let i = 0; i < 2; i++) if (await skip.isVisible()) { await skip.click(); await page.waitForTimeout(300); }
  const steps = bar.getByRole("radio");
  log("AT-25 bar:", JSON.stringify(await bar.evaluate((e) => ({ role: e.getAttribute("role"), label: e.getAttribute("aria-label"), slot: e.getAttribute("data-slot") }))));
  log("AT-25 steps:", JSON.stringify(await steps.allTextContents()));
  await steps.nth(1).click();
  await page.waitForTimeout(600);
  const read = await bar.evaluate((e) => {
    const radios = [...e.querySelectorAll('[role="radio"]')];
    const ind = e.querySelectorAll('[role="presentation"]');
    const r = (el: Element) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width), y: Math.round(b.y), h: Math.round(b.height) }; };
    return { checked: radios.map((x) => [x.textContent?.trim(), x.getAttribute("aria-checked"), x.getAttribute("data-slot")]), indicators: ind.length, indicator: ind[0] ? { box: r(ind[0]), slot: ind[0].getAttribute("data-slot") } : null, second: r(radios[1]) };
  });
  log("AT-25 after the press on the second step:", JSON.stringify(read));
  expect(read.checked[1][1]).toBe("true");
});

test("AT-26 a pick in the team sheet is a radio with aria-checked and the check mark", async ({ page }) => {
  await blockOthers(page);
  await skipTour(page);
  await skipAnnouncements(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(server.url + "/");
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  const radios = sheet.getByRole("radio");
  const second = (await radios.nth(1).textContent())!.trim();
  log("AT-26 second team row before the pick:", second);
  await radios.nth(1).click();
  await expect(sheet).toBeHidden();
  log("AT-26 the pick closed the sheet; the sheet opens again with the button Change the team");
  await page.getByRole("button", { name: /Change the team/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const rows = await page.getByRole("dialog").getByRole("radio").evaluateAll((els) => els.slice(0, 4).map((e) => ({ text: e.textContent?.trim(), role: e.getAttribute("role"), checked: e.getAttribute("aria-checked"), svgs: e.querySelectorAll("svg").length, check: !!e.querySelector('[data-slot*="indicator"], [data-checked] svg, svg.lucide-check, svg[class*="check"]') })));
  log("AT-26 rows after the pick:", JSON.stringify(rows));
  expect(rows[1].checked).toBe("true");
});

test("AT-28 the passphrase field: getByLabel finds one field of type password, with no show toggle", async ({ page }) => {
  await blockOthers(page);
  await skipTour(page);
  await skipAnnouncements(page);
  await page.addInitScript(() => { localStorage.setItem("cpc.your-team", "1"); localStorage.removeItem("cpc.passphrase"); });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(server.url + "/");
  const more = page.getByRole("group", { name: "Suggestions" }).getByRole("button", { name: "More" });
  await more.click();
  await page.getByRole("list", { name: "All Topics" }).getByRole("button").first().click();
  const dialog = page.getByRole("dialog", { name: "What is the league passphrase?" });
  await expect(dialog).toBeVisible();
  const field = page.getByLabel("League passphrase", { exact: true });
  const count = await field.count();
  log("AT-28 getByLabel(\"League passphrase\") count:", count);
  log("AT-28 field:", JSON.stringify(await field.evaluate((e) => ({ tag: e.tagName, type: e.getAttribute("type"), label: e.getAttribute("aria-label"), placeholder: e.getAttribute("placeholder") }))));
  log("AT-28 buttons in the sheet:", JSON.stringify(await dialog.getByRole("button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") || e.textContent?.trim()))));
  log("AT-28 buttons whose name has show, hide, or reveal:", await dialog.getByRole("button", { name: /show|hide|reveal/i }).count());
  expect(count).toBe(1);
});

test("AT-29 Past weeks in the menu sheet opens its panel, and the trigger has aria-expanded true", async ({ page }) => {
  await blockOthers(page);
  await page.setViewportSize({ width: 390, height: 660 });
  await page.goto(server.url + "/rankings/");
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(page.getByRole("dialog", { name: "Pages" })).toBeVisible();
  const past = page.getByRole("button", { name: "Past weeks" });
  log("AT-29 before the press: aria-expanded", await past.getAttribute("aria-expanded"));
  await past.click();
  await expect(past).toHaveAttribute("aria-expanded", "true");
  const list = page.getByRole("list", { name: "Past weeks" });
  await expect(list).toBeVisible();
  log("AT-29 after the press: aria-expanded", await past.getAttribute("aria-expanded"), "; panel id", await past.getAttribute("aria-controls"));
  log("AT-29 the panel lists:", JSON.stringify(await list.getByRole("link").allTextContents()));
  log("AT-29 trigger data-slot:", await past.getAttribute("data-slot"));
});

async function avatars(page: Page, base: string, hold: boolean) {
  let release = () => {};
  const hydrated = new Promise<void>((done) => (release = done));
  // Each avatar image aborts: an image of another host, and each local file under an avatars folder.
  await page.route((url) => !["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname.includes("/avatars/"), async (route) => {
    if (hold) await hydrated;
    await route.abort();
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + "/2026/managers/", { waitUntil: "domcontentloaded" });
  if (hold)
    await page.waitForFunction(() => Array.from(document.images).filter((i) => !i.src.startsWith(location.origin) || i.src.includes("/avatars/")).every((i) => Object.keys(i).some((k) => k.startsWith("__reactProps"))));
  release();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  return page.evaluate(() => Array.from(document.querySelectorAll("main img")).map((i) => {
    const img = i as HTMLImageElement;
    return { src: img.getAttribute("src"), shown: img.currentSrc.replace(location.origin, ""), loaded: img.complete && img.naturalWidth > 0, w: img.naturalWidth, visible: img.checkVisibility({ opacityProperty: true, visibilityProperty: true }) };
  }));
}

for (const hold of [true, false]) {
  test(`AT-32 each avatar on /2026/managers/ with each image of another host aborted, ${hold ? "after hydration" : "at once"}: the branch and main`, async ({ browser }) => {
    const mainOut = process.env.ZZ_MAIN_OUT!;
    const mainServer = await serveDir(mainOut);
    try {
      for (const [name, base] of [["branch", server.url], ["main", mainServer.url]] as const) {
        const page = await browser.newPage();
        const list = await avatars(page, base, hold);
        const summary = new Map<string, number>();
        for (const a of list) { const k = `visible=${a.visible} shown=${a.shown.replace(/avatars\/\d+\.\w+$/, "avatars/<n>")} loaded=${a.loaded}`; summary.set(k, (summary.get(k) ?? 0) + 1); }
        log(`AT-32 ${name} (${hold ? "abort after hydration" : "abort at once"}): ${list.length} images in main`);
        await page.locator("main li").first().screenshot({ path: `${process.env.ZZ_DIR}/AT-32/script-row1-${name}-${hold ? "after-hydration" : "at-once"}.png` });
        for (const [k, n] of summary) log(`AT-32 ${name}:   ${n} x ${k}`);
        await page.close();
      }
    } finally { await mainServer.close(); }
  });
}

async function avatarRead(page: Page, scope: string) {
  return page.evaluate((scope) => {
    const root = document.querySelector(scope) ?? document.body;
    const els = Array.from(root.querySelectorAll('[data-slot="avatar"], img')).filter((e) => !e.closest('[data-slot="avatar"]') || e.matches('[data-slot="avatar"]'));
    return els.map((e) => {
      const hiddenBy = e.closest('[aria-hidden="true"]');
      const img = e.matches("img") ? e : e.querySelector("img");
      const row = e.parentElement?.closest("li, a, button, [role=radio], tr") ?? e.parentElement;
      return {
        slot: e.getAttribute("data-slot"), tag: e.tagName, ariaHidden: !!hiddenBy, role: e.getAttribute("role"),
        name: e.getAttribute("aria-label") || img?.getAttribute("alt") || "", rowText: (row?.textContent ?? "").trim().slice(0, 50),
      };
    });
  }, scope);
}

test("AT-33 avatars on /2026/managers/ and on / with the team sheet open: accessibility snapshots and a read of each avatar", async ({ page }, info) => {
  await blockOthers(page);
  await skipTour(page);
  await skipAnnouncements(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(server.url + "/2026/managers/");
  await page.waitForLoadState("networkidle");
  const snap1 = await page.locator("main").ariaSnapshot();
  writeFileSync(process.env.ZZ_DIR + "/AT-33/snapshot-managers.yml", snap1);
  for (const a of await avatarRead(page, "main")) log("AT-33 /2026/managers/:", JSON.stringify(a));
  await page.goto(server.url + "/");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const snap2 = await dialog.ariaSnapshot();
  writeFileSync(process.env.ZZ_DIR + "/AT-33/snapshot-team-sheet.yml", snap2);
  for (const a of await avatarRead(page, '[role="dialog"]')) log("AT-33 / team sheet:", JSON.stringify(a));
});

test("AT-34 each share bar on /2026/week-12/ is a meter with a value", async ({ page }) => {
  await blockOthers(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(server.url + "/2026/week-12/");
  await page.waitForLoadState("networkidle");
  const snap = await page.locator("main").ariaSnapshot();
  writeFileSync(process.env.ZZ_DIR + "/AT-34/snapshot-week-12.yml", snap);
  const meters = await page.getByRole("meter").evaluateAll((els) => els.map((e) => ({ name: e.getAttribute("aria-label") || e.getAttribute("aria-labelledby"), now: e.getAttribute("aria-valuenow"), min: e.getAttribute("aria-valuemin"), max: e.getAttribute("aria-valuemax"), text: e.getAttribute("aria-valuetext"), slot: e.getAttribute("data-slot") })));
  log("AT-34 meters:", meters.length);
  for (const m of meters) log("AT-34 meter:", JSON.stringify(m));
  const bars = await page.locator('[data-slot*="share"], .share-bar').count();
  log("AT-34 elements with share in data-slot or class share-bar:", bars);
});

test("AT-36 the first stop card of the Tour has data-agent-hidden", async ({ page }) => {
  await blockOthers(page);
  await skipAnnouncements(page);
  await page.addInitScript(() => localStorage.setItem("cpc.your-team", "1"));
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(server.url + "/");
  const card = page.getByText("1 of 4");
  await expect(card).toBeVisible();
  const read = await card.evaluate((e) => {
    const hidden = e.closest("[data-agent-hidden]");
    return { cardHasMark: !!hidden, markValue: hidden?.getAttribute("data-agent-hidden"), markRole: hidden?.getAttribute("role"), markText: hidden?.textContent?.trim().slice(0, 120), all: Array.from(document.querySelectorAll("[data-agent-hidden]")).length };
  });
  log("AT-36 stop card:", JSON.stringify(read));
  expect(read.cardHasMark).toBe(true);
});
