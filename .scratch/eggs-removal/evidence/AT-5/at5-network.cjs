/**
 * AT-5 of eggs-removal: open five pages in order and log each request whose path contains /eggs/.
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
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  let current = [];
  page.on("request", (r) => current.push(r.method() + " " + r.url()));
  page.on("requestfinished", () => {});
  const pages = [
    ["1-home", "/", async () => {}],
    ["2-week-12", "/2026/week-12/", async () => {}],
    ["3-manager-lil-fridge", "/2026/managers/3/", async () => {}],
    ["4-trade-analyzer", "/analyze/", async () => {}],
    ["5-front-door", "/", async () => {
      await page.click('role=dialog[name="Which team is yours?"] >> button:has-text("Bo Girds")');
      await page.click('role=dialog[name="Suggestions"] >> role=button[name="Skip"]');
      await page.click('role=button[name="who has the best roster"]');
      await page.fill('role=textbox[name="League passphrase"]', "localtest");
      await page.click('role=button[name="Use this passphrase"]');
      await page.waitForSelector('role=article[name="who has the best roster"] >> role=status >> text=Checked', { timeout: 120000 });
      say("  front door: the question \"who has the best roster\" got an answer marked Checked");
    }],
  ];
  for (const [name, route, act] of pages) {
    current = [];
    await page.goto(SITE + route);
    await page.waitForLoadState("networkidle");
    say(name + " " + route + ": loaded " + await page.evaluate(() => location.pathname) + ", title \"" + await page.title() + "\"");
    await act();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    const eggs = current.filter((r) => new URL(r.split(" ")[1]).pathname.includes("/eggs/"));
    say("  all requests: " + current.length + ", requests whose path contains /eggs/: " + eggs.length);
    for (const r of eggs) say("    " + r);
    fs.writeFileSync(path.join(OUT, "network-" + name + ".txt"),
      "Requests whose path contains /eggs/: " + eggs.length + "\n" + eggs.join("\n") + (eggs.length ? "\n" : "") +
      "Full request count: " + current.length + "\n\nAll requests:\n" + current.join("\n") + "\n");
  }
  fs.writeFileSync(path.join(OUT, "output.txt"), log.join("\n") + "\n");
  await browser.close();
})();
