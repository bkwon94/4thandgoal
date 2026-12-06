/**
 * AT-1 text check, AT-2 shots at 1280 px, and AT-3 shots of /no-such-page/ for eggs-removal.
 * Run: node <this file> <site url> <out folder>. It uses the Playwright of apps/site in the detached worktree of HEAD.
 */
const { webkit, chromium, devices } = require("/private/tmp/claude-503/s/672320222236/scratchpad/eggs-site-api/apps/site/node_modules/@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const [SITE, OUT] = process.argv.slice(2);
const log = [];
const say = (s) => { console.log(s); log.push(s); };

(async () => {
  const browser = await chromium.launch();
  const E = OUT;
  for (const theme of ["light", "dark"]) {
    for (const width of [375, 768, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript((t) => localStorage.setItem("cpc.theme", t), theme);
      const page = await ctx.newPage();
      // AT-3: /no-such-page/
      const res = await page.goto(SITE + "/no-such-page/");
      await page.waitForLoadState("networkidle"); await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(E, "AT-3", "no-such-page-" + width + "-" + theme + ".png"), fullPage: true });
      if (theme === "light" && width === 375) say("AT-3 /no-such-page/ status " + res.status() + ", h1 \"" + await page.locator("h1").first().innerText() + "\"");
      // AT-1 and AT-2: the home page after the team pick and a Skip of the Tour.
      await page.goto(SITE + "/");
      await page.click('role=dialog[name="Which team is yours?"] >> button:has-text("Bo Girds")');
      await page.click('role=dialog[name="Suggestions"] >> role=button[name="Skip"]');
      await page.waitForTimeout(1200);
      if (theme === "light") {
        const text = await page.locator("body").innerText();
        const hits = text.split("\n").filter((l) => /egg/i.test(l));
        const gap = await page.evaluate(() => {
          const band = document.querySelector("header").getBoundingClientRect();
          const main = document.querySelector("main");
          const first = [...main.querySelectorAll("*")].find((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && el.innerText && el.innerText.trim(); });
          return { bandBottom: Math.round(band.bottom), mainTop: Math.round(main.getBoundingClientRect().top), firstTextTop: Math.round(first.getBoundingClientRect().top), firstText: first.innerText.trim().split("\n")[0] };
        });
        say("AT-1 " + width + " px: lines of the page text with \"egg\": " + hits.length + (hits.length ? " " + JSON.stringify(hits) : "") + "; band bottom " + gap.bandBottom + " px, main top " + gap.mainTop + " px, first text \"" + gap.firstText + "\" top " + gap.firstTextTop + " px");
      }
      if (width === 1280) {
        const btn = await page.locator('button[aria-label="Open the menu"]').isVisible();
        const nav = page.locator('nav[aria-label="Site menu"]');
        say("AT-2 1280 " + theme + ": button \"Open the menu\" visible: " + btn + "; nav \"Site menu\" visible: " + await nav.isVisible() + "; nav links: " + JSON.stringify(await nav.locator("a").allInnerTexts()));
        await page.screenshot({ path: path.join(E, "AT-2", "menu-1280-" + theme + ".png"), fullPage: true });
      }
      await ctx.close();
    }
  }
  fs.writeFileSync(path.join(E, "AT-2", "desktop-1280.txt"), log.filter((l) => l.startsWith("AT-2")).join("\n") + "\n");
  fs.writeFileSync(path.join(E, "AT-1", "text-check.txt"), log.filter((l) => l.startsWith("AT-1")).join("\n") + "\n");
  fs.writeFileSync(path.join(E, "AT-3", "no-such-page.txt"), log.filter((l) => l.startsWith("AT-3")).join("\n") + "\n");
  await browser.close();
})();
