import { chromium, webkit } from "@playwright/test";
import { rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { gzipSync } from "node:zlib";
import { openPage } from "../../e2e/floor.ts";
import { sizesOf } from "../../e2e/smoke.ts";
import { act } from "./actions.mjs";
import { pathsOf, writeSession } from "./instance.mjs";

const {
  home,
  url,
  size,
  browser: browserName,
  theme,
  record,
  shownRecord,
} = JSON.parse(process.argv[2]);
const SIZES = Object.fromEntries(
  ["phone", "tablet", "tablet-wide", "desktop"].map((name, index) => [
    name,
    sizesOf({ claude: false, layout: true })[index],
  ]),
);
const LOAD_MS = 10_000;
const paths = pathsOf(home);
const notes = [];

const type = browserName === "chromium" ? chromium : webkit;
const server = await type.launchServer();
const browser = await type.connect(server.wsEndpoint());
const context = await browser.newContext({
  ...SIZES[size].context,
  reducedMotion: "no-preference",
});
const page = await context.newPage();
page.on("pageerror", (error) => notes.push(`page error: ${error.message.split("\n")[0]}`));

function noteSentBody(request) {
  if (request.method() === "POST")
    notes.push(`request: POST ${request.url()} ${request.postData() ?? ""}`);
}
if (record) page.on("request", noteSentBody);

const scripts = [];
page.on("response", (response) => {
  if (response.request().resourceType() !== "script") return;
  scripts.push(
    response
      .body()
      .then((body) => ({ path: new URL(response.url()).pathname, gzip: gzipSync(body).length }))
      .catch(() => null),
  );
});

async function networkLines() {
  const loaded = (await Promise.all(scripts)).filter(Boolean);
  const total = loaded.reduce((sum, script) => sum + script.gzip, 0);
  return [
    ...loaded.map((script) => `script: ${script.path} ${script.gzip} B gzip`),
    `total: ${loaded.length} scripts, ${total} B gzip`,
    `ok: listed the JavaScript of ${page.url()}`,
  ];
}

let closing = false;
async function shutdown(code) {
  if (closing) return;
  closing = true;
  rmSync(paths.session, { force: true });
  await browser.close().catch(() => undefined);
  await server.close().catch(() => undefined);
  process.exit(code);
}
process.on("SIGTERM", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));
browser.on("disconnected", () => shutdown(1));

try {
  await openPage(page, url, theme);
  await page.waitForLoadState("networkidle", { timeout: LOAD_MS }).catch(() => undefined);
} catch (error) {
  writeFileSync(paths.sessionError, `${error.message.split("\n")[0]}\n`);
  await shutdown(1);
}

let queue = Promise.resolve();
const http = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    queue = queue.then(async () => {
      const { action, flags } = JSON.parse(body);
      const reply =
        action === "close"
          ? { code: 0, lines: [`ok: closed the ${browserName} session at ${page.url()}`] }
          : action === "network"
            ? { code: 0, lines: await networkLines() }
            : await act(page, action, flags);
      reply.lines.splice(-1, 0, ...notes.splice(0));
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(reply));
      if (action === "close") response.on("finish", () => shutdown(0));
    });
  });
});
await new Promise((done) => http.listen(0, "127.0.0.1", done));
const { width, height } = SIZES[size].context.viewport;
writeSession(home, {
  pid: process.pid,
  port: http.address().port,
  browser: browserName,
  browserPid: server.process().pid,
  size,
  theme,
  record,
  shownRecord,
  viewport: `${width}x${height}`,
  url,
  title: await page.title(),
});
console.log(`session ${process.pid} holds ${url} in ${browserName} at ${width}x${height}`);
