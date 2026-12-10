/**
 * AT-1 of eggs-removal: the place of the first block of the home page, on the spec branch and on main, and the egg text count.
 * Run: node position.cjs <out folder of a cpc build> <label> <result file>. It serves the folder, opens / after a team pick and a Skip of the Tour, and appends one line per width and theme.
 */
const { chromium } = require("/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/eggs-removal/apps/site/node_modules/@playwright/test");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const [OUT, LABEL, RESULT, PORT] = process.argv.slice(2);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain" };
// A missing path gets 404.html with the status 404, as the Worker gives it.
function serve() {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = path.join(OUT, p);
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    else if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f = f + ".html";
    if (!fs.existsSync(f)) { res.writeHead(404, { "content-type": "text/html" }); return res.end(fs.readFileSync(path.join(OUT, "404.html"))); }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
    res.end(fs.readFileSync(f));
  }).listen(Number(PORT), "127.0.0.1");
}

(async () => {
  const server = serve();
  const site = "http://127.0.0.1:" + PORT;
  const browser = await chromium.launch();
  const lines = [];
  for (const width of [375, 768, 1280]) {
    for (const theme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript((t) => localStorage.setItem("cpc.theme", t), theme);
      const page = await ctx.newPage();
      await page.goto(site + "/");
      await page.click('role=dialog[name="Which team is yours?"] >> button:has-text("Bo Girds")');
      await page.waitForSelector("[data-tour-card]");
      await page.click('role=dialog[name="Suggestions"] >> role=button[name="Skip"]');
      await page.waitForTimeout(1500);
      const text = await page.locator("body").innerText();
      const hits = text.split("\n").filter((l) => /egg/i.test(l));
      const m = await page.evaluate(() => {
        const main = document.querySelector("main").getBoundingClientRect();
        // The first text node in main with visible text, measured by a Range, so a wrapper box does not count.
        const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
        let node, rect = null, txt = "";
        while ((node = walker.nextNode())) {
          if (!node.textContent.trim()) continue;
          const range = document.createRange(); range.selectNodeContents(node);
          const r = range.getBoundingClientRect();
          if (r.height > 0 && r.width > 0) { rect = r; txt = node.textContent.trim(); break; }
        }
        return { mainTop: Math.round(main.top), firstText: txt, firstTextTop: Math.round(rect.top) };
      });
      const line = LABEL + " " + width + " px " + theme + ": <main> top edge y=" + m.mainTop + " px; first visible text \"" + m.firstText + "\" top edge y=" + m.firstTextTop + " px; lines of page text with \"egg\": " + hits.length + (hits.length ? " " + JSON.stringify(hits) : "");
      console.log(line); lines.push(line);
      await ctx.close();
    }
  }
  fs.appendFileSync(RESULT, lines.join("\n") + "\n");
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
