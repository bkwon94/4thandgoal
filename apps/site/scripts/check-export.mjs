/**
 * Checks that out/ holds a byte-identical copy of every file under public/, that each week page holds its text, that
 * each package the client omits is absent, that each page opens dark, and that the pages show the copy, the theme button,
 * and the finder of the client, and that each page preloads the two font files of the look from its own origin, under
 * their byte budget, that the front door sits at / or at the hidden /ask/ as the flag front_door says, and that each
 * old URL of the report and The Race sends the visitor to its season URL.
 * Run it after pnpm build with the same CLIENT. It exits 1 on a mismatch.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ClientBuildError, clientRoot, readClient, readCopy } from "./client-build.mjs";
import { tradesClosedOfBuild } from "./export-closed.mjs";
import { CLOSED_LINE } from "../src/lib/trades-closed.ts";
import { FONT_CAPS, FONT_TOTAL } from "../src/app/fonts/budget.ts";

function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry) =>
      entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
    );
}

function fail(message) {
  console.error(`check:export failed: ${message}`);
  process.exit(1);
}

let sources;
try {
  sources = filesUnder("public");
} catch {
  fail("public does not exist");
}

for (const file of sources) {
  const copy = join("out", file.slice("public/".length));
  let bytes;
  try {
    bytes = readFileSync(copy);
  } catch {
    fail(`${copy} is missing`);
  }
  if (!bytes.equals(readFileSync(file))) fail(`${copy} differs from ${file}`);
}
// The reveal starts each section at no opacity, but the text must still be in the static HTML,
// so the page reads with no script and search engines see it. Every team name of the standings must be there.
// React escapes these characters in text, so the check escapes the names the same way.
const escapeHtml = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

const pages = sources.filter((file) => file.endsWith("/page.json"));
for (const file of pages) {
  const html = join("out", file.slice("public/".length).replace(/page\.json$/, "index.html"));
  let text;
  try {
    text = readFileSync(html, "utf8");
  } catch {
    fail(`${html} is missing`);
  }
  // A playoff week shows no Standings, so only a regular week must name each team of its table.
  const page = JSON.parse(readFileSync(file, "utf8"));
  for (const row of page.edition === "playoff" ? [] : (page.table ?? [])) {
    if (!text.includes(escapeHtml(row.team.name)))
      fail(`${html} does not contain the team name ${row.team.name}`);
  }
}
// An omitted package must leave no route and no code in the export. Each mark is a route of the package and a text
// that only its client code holds, so a shared page that imports a part of the package fails the check.
const PACKAGE_MARKS = {
  waiver: { route: /(^|\/)waiver\/index\.html$/, text: "War chest" },
  // The movement cell of the rankings table, a client component that the home page chapter of rankings shows too.
  rankings: { route: /(^|\/)rankings\/index\.html$/, text: "No last week" },
  // The key prefix of the teams store of @cpc/analyzer. The analyzer page and the teams prefetch of the home page both
  // hold it, so the mark finds a home page that still imports a part of the analyzer.
  analyzer: { route: /(^|\/)analyze\/index\.html$/, text: "cpc.teams." },
  // The title of the points line, a client component of @cpc/managers that only the manager page shows.
  managers: { route: /(^|\/)managers\/index\.html$/, text: "Points per week" },
};

if (!process.env.CLIENT)
  fail("set CLIENT to the client of the build, the same value as pnpm build");
let values;
try {
  values = readClient(clientRoot(process.env), process.env.CLIENT);
} catch (error) {
  if (!(error instanceof ClientBuildError)) throw error;
  fail(error.message);
}
const exported = filesUnder("out");
const omitted = Object.keys(PACKAGE_MARKS).filter((name) => !values.packages.includes(name));
for (const name of omitted) {
  const { route, text } = PACKAGE_MARKS[name];
  const page = exported.find((file) => route.test(file.slice("out/".length)));
  if (page) fail(`${page} is a route of ${name}, which the client ${process.env.CLIENT} omits`);
  const code = exported.find(
    (file) => /\.(js|html)$/.test(file) && readFileSync(file, "utf8").includes(text),
  );
  if (code)
    fail(
      `${code} holds the ${name} text "${text}", but the client ${process.env.CLIENT} omits ${name}`,
    );
}
// The marks of the client values: the top band text of copy.toml on the home page, the dark class on <html> of each
// page and the theme button, because each brand gives both sets and dark is the default (ADR 0024), and the finder
// flag of the analyzer page. The flag sits in the page data of the static HTML, because
// the finder shows only after a reader picks two teams.
const copy = readCopy(clientRoot(process.env), process.env.CLIENT);
const home = readFileSync(join("out", "index.html"), "utf8");
if (!home.includes(escapeHtml(copy.masthead)))
  fail(`out/index.html does not show the top band text "${copy.masthead}"`);
const htmlPages = exported.filter((file) => file.endsWith(".html"));
const light = htmlPages.find(
  (file) => !/<html[^>]*\sclass="(?:[^"]*\s)?dark(?:\s[^"]*)?"/.test(readFileSync(file, "utf8")),
);
if (light) fail(`${light} has no dark class on <html>, so it does not open dark`);
if (!htmlPages.some((file) => readFileSync(file, "utf8").includes("Switch to")))
  fail("no page shows the theme button");
let finder = "no analyzer";
if (values.packages.includes("analyzer")) {
  const finderOn = values.values?.analyzer?.finder ?? false;
  const analyze = readFileSync(join("out", "analyze", "index.html"), "utf8");
  // A build at or after the Lock writes the closed page at /analyze/, with the closed line and no finder flag.
  // The build decided that from its own clock (BUILD_NOW), so this check reads its value and never the real clock.
  const generated = readFileSync(join("src", "generated", "client-values.ts"), "utf8");
  if (tradesClosedOfBuild(generated)) {
    if (!analyze.includes(CLOSED_LINE))
      fail("out/analyze/index.html does not show the closed line, but the build is after the Lock");
    if (analyze.includes("finderOn"))
      fail("out/analyze/index.html holds the analyzer, but the build is after the Lock");
    finder = "the closed page";
  } else {
    if (!analyze.includes(`finderOn\\":${finderOn}`))
      fail(`out/analyze/index.html does not set the finder to ${finderOn}`);
    finder = finderOn ? "the finder" : "no finder";
  }
}
// The flag front_door of client.toml (ticket 43 of front-door). Off, the front door sits at the hidden /ask/: its page
// has noindex, and no other page links to it. On, the front door is at /, and the export has no /ask/ page.
const ASK_PAGE = join("out", "ask", "index.html");
const noindex = /<meta name="robots" content="noindex"\/?>/;
// The Worker reads out/_redirects.
const rules = existsSync(join("out", "_redirects"))
  ? readFileSync(join("out", "_redirects"), "utf8").split("\n")
  : [];
let ask;
if (values.front_door ?? false) {
  if (exported.includes(ASK_PAGE))
    fail(`${ASK_PAGE} exists, but the front door of ${process.env.CLIENT} is at /`);
  for (const rule of ["/ask / 301", "/ask/ / 301"]) {
    if (!rules.includes(rule))
      fail(
        `out/_redirects has no rule "${rule}", so the old /ask/ address does not send the visitor to /`,
      );
  }
  ask = "the front door at / with a redirect from /ask/ and no /ask/ page";
} else {
  if (rules.some((rule) => rule.startsWith("/ask")))
    fail("out/_redirects holds an /ask rule, but the hidden /ask/ page must serve");
  if (!exported.includes(ASK_PAGE))
    fail(`${ASK_PAGE} is missing, but the front door of ${process.env.CLIENT} is off`);
  if (!noindex.test(readFileSync(ASK_PAGE, "utf8"))) fail(`${ASK_PAGE} has no robots noindex meta`);
  const link = htmlPages.find(
    (file) => file !== ASK_PAGE && /href="\/ask\/?"/.test(readFileSync(file, "utf8")),
  );
  if (link) fail(`${link} links to the hidden /ask/ page`);
  ask = "the front door at /ask/ with noindex and no link";
}
// Each season page of the report and The Race sits at /<season>/<feature>/, and its old URL /<feature>/<season>/
// sends the visitor there.
const seasonPages = exported
  .map((file) => file.match(/^out\/(\d{4})\/(midseason|sim)\/index\.html$/))
  .filter((match) => match !== null);
for (const [, season, name] of seasonPages) {
  if (exported.includes(join("out", name, season, "index.html")))
    fail(`out/${name}/${season}/index.html exists, but the page sits at /${season}/${name}/`);
  for (const rule of [
    `/${name}/${season} /${season}/${name}/ 301`,
    `/${name}/${season}/ /${season}/${name}/ 301`,
  ]) {
    if (!rules.includes(rule))
      fail(
        `out/_redirects has no rule "${rule}", so the old /${name}/${season}/ address does not open the page`,
      );
  }
}
// The fonts load from the site itself (AT-36). The media folder holds exactly the two font files, under the budget,
// and each page preloads both of them from its own origin. No page and no stylesheet names an outside font host.
const fontFiles = exported.filter(
  (file) => file.startsWith("out/_next/static/media/") && file.endsWith(".woff2"),
);
if (fontFiles.length !== 2)
  fail(`out/_next/static/media/ holds ${fontFiles.length} woff2 files, not 2`);
const fontBytes = fontFiles.reduce((sum, file) => sum + readFileSync(file).length, 0);
for (const file of fontFiles) {
  const size = readFileSync(file).length;
  if (size > Math.max(...Object.values(FONT_CAPS)))
    fail(`${file} is ${size} bytes, over the cap of each font`);
}
if (fontBytes > FONT_TOTAL)
  fail(`the font files cost ${fontBytes} bytes, over the budget of ${FONT_TOTAL}`);
const fontPreload = /<link\b(?=[^>]*\brel="preload")(?=[^>]*\bas="font")[^>]*>/g;
const outsideHost = /fonts\.googleapis|fonts\.gstatic|use\.typekit/;
// Next.js 16 writes no font preload into the not-found route, though its root layout loads the fonts through the CSS.
// So the three files of the 404 page must hold the fonts with no preload, and every other page must preload both.
const notFound = new Set(["out/404.html", "out/404/index.html", "out/_not-found/index.html"]);
for (const file of exported.filter((name) => name.endsWith(".html") || name.endsWith(".css"))) {
  const text = readFileSync(file, "utf8");
  if (outsideHost.test(text)) fail(`${file} names an outside font host`);
  if (!file.endsWith(".html")) continue;
  if (notFound.has(file)) {
    if (!/<html[^>]*\bclass="[^"]*_variable/.test(text))
      fail(`${file} does not set the font variables on <html>`);
    continue;
  }
  const preloads = text.match(fontPreload) ?? [];
  if (preloads.length !== 2) fail(`${file} has ${preloads.length} font preloads, not 2`);
  for (const link of preloads) {
    if (!/\bhref="\/_next\/static\/media\/[^"]+\.woff2"/.test(link))
      fail(`${file} preloads a font from elsewhere: ${link}`);
  }
}
console.log(
  `check:export passed: ${sources.length} files are byte-identical; ${pages.length} week pages hold every team name; ` +
    `the client ${process.env.CLIENT} omits ${omitted.join(", ") || "no checked package"}, and the export holds none of it; ` +
    `${htmlPages.length} pages open dark; the pages show "${copy.masthead}", the theme button, and ${finder}; ${ask}; ` +
    `each page but the 404 page preloads the ${fontFiles.length} font files of ${fontBytes} bytes from its own origin.`,
);
