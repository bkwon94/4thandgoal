/**
 * AT-4 of eggs-removal: hold a manager avatar on the home page for 2 s in iPhone WebKit at 390 x 660.
 * Run: node <this file> <site url> <out folder>. It uses the Playwright of apps/site in the detached worktree of HEAD.
 */
const { webkit, chromium, devices } = require("/private/tmp/claude-503/s/672320222236/scratchpad/eggs-site-api/apps/site/node_modules/@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const [SITE, OUT] = process.argv.slice(2);
const log = [];
const say = (s) => { console.log(s); log.push(s); };

(async () => {
  const browser = await webkit.launch();
  const context = await browser.newContext({ ...devices["iPhone 13"], viewport: { width: 390, height: 660 } });
  const page = await context.newPage();
  const requests = [];
  page.on("request", (r) => requests.push(r.method() + " " + r.url()));
  say("device: iPhone 13 descriptor of Playwright, viewport 390 x 660, browser " + browser.browserType().name() + " " + browser.version());
  await page.goto(SITE + "/");
  await page.waitForLoadState("networkidle");
  // Hold 1: the avatar of a manager row in the team sheet that opens on the first visit.
  const rowAvatar = page.locator('role=dialog[name="Which team is yours?"] >> button:has-text("Bo Girds") >> img').first();
  await rowAvatar.waitFor();
  let box = await rowAvatar.boundingBox();
  say("hold 1 target: the avatar img of the row Bo Girds in the dialog \"Which team is yours?\", box " + JSON.stringify(box));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(2000); await page.mouse.up();
  await page.waitForTimeout(1000);
  say("after hold 1: buttons named \"Crack the egg\": " + await page.getByRole("button", { name: "Crack the egg" }).count());
  await page.screenshot({ path: path.join(OUT, "after-hold-1-team-sheet.png") });
  // The hold of a row picks the team on release. Skip the Tour if it shows, so the home page is plain.
  const skip = page.locator('role=dialog[name="Suggestions"] >> role=button[name="Skip"]');
  await page.locator("[data-tour-card]").waitFor();
  await skip.click();
  say("the Tour showed after the team pick, and the script tapped Skip");
  await page.waitForTimeout(1000);
  // Hold 2: the avatar of the Your team chip on the home page.
  const chipAvatar = page.locator('button[aria-label^="Your team:"] >> img').first();
  await chipAvatar.waitFor();
  box = await chipAvatar.boundingBox();
  say("hold 2 target: the avatar img of the button \"" + await page.locator('button[aria-label^="Your team:"]').first().getAttribute("aria-label") + "\", box " + JSON.stringify(box));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(2000); await page.mouse.up();
  await page.waitForTimeout(1000);
  say("after hold 2: buttons named \"Crack the egg\": " + await page.getByRole("button", { name: "Crack the egg" }).count());
  await page.screenshot({ path: path.join(OUT, "after-hold.png") });
  const eggs = requests.filter((r) => new URL(r.split(" ")[1]).pathname.includes("/eggs/"));
  say("all requests of the page: " + requests.length);
  say("requests whose path contains /eggs/: " + eggs.length);
  for (const r of eggs) say("  " + r);
  fs.writeFileSync(path.join(OUT, "requests.txt"), requests.join("\n") + "\n");
  fs.writeFileSync(path.join(OUT, "output.txt"), log.join("\n") + "\n");
  await browser.close();
})();
