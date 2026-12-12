/**
 * Proves the property run on a small real page: Bombadil drives the Chromium of Playwright with the spec of the site, and a
 * planted console error gives exit 1 and names its property. Each run stops at the first violation.
 */
import { expect, test } from "@playwright/test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exploreSite } from "../scripts/verify/explore.mjs";
import { serveDir } from "./serve";

// Bombadil bundles the spec and starts its own Chromium before the first state.
test.describe.configure({ timeout: 120_000 });

const roots: string[] = [];

test.afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

/* A temp site with one page at the route, and a temp out folder for the run. */
function site(html: string, route = "/"): { dir: string; out: string } {
  const root = mkdtempSync(join(tmpdir(), "property-run-"));
  roots.push(root);
  const dir = join(root, "site");
  mkdirSync(join(dir, route), { recursive: true });
  writeFileSync(join(dir, route, "index.html"), html);
  return { dir, out: join(root, "out") };
}

/* Lets Bombadil explore the one page of the site from its route, and gives the code and each line of the run. */
async function explore(
  dir: string,
  out: string,
  route: string,
  { time, exitOnViolation }: { time: string; exitOnViolation: boolean },
) {
  const server = await serveDir(dir);
  const lines: string[] = [];
  try {
    const result = await exploreSite({
      site: process.cwd(),
      url: `${server.url}${route}`,
      out,
      time,
      width: 1024,
      height: 768,
      exitOnViolation,
      log: (line) => lines.push(line),
    });
    return { code: result.code, lines, url: `${server.url}${route}` };
  } finally {
    await server.close();
  }
}

const page = (title: string, body: string) =>
  `<html><head><title>${title}</title></head><body>${body}</body></html>`;

const PLANTED_TEXT_FAULTS = [
  {
    fault: "the text Score NaN",
    property: "noBlankValueText",
    route: "/",
    html: page("Planted", "<h1>Planted</h1><p>Score NaN</p>"),
  },
  {
    fault: "the text another rival",
    property: "noRivalOrInternalNameText",
    route: "/",
    html: page("Planted", "<h1>Planted</h1><p>Beat another rival</p>"),
  },
  {
    fault: "the text -3 wins",
    property: "noNegativeRecordOrPercentOutOfRange",
    route: "/",
    html: page("Planted", "<h1>Planted</h1><p>-3 wins</p>"),
  },
  {
    fault: "a page with two h1",
    property: "oneHeadingOnEachPageButHome",
    route: "/standings/",
    html: page("Standings", "<h1>Standings</h1><h1>Standings again</h1><button>Sort</button>"),
  },
  {
    fault: "the title Week 12 at /2026/week-13/",
    property: "weekPageTitleMatchesItsUrl",
    route: "/2026/week-13/",
    html: page("Week 12", "<h1>Week 13</h1>"),
  },
  {
    fault: "the text TypeError: x is not a function",
    property: "noRawErrorText",
    route: "/",
    html: page("Planted", "<h1>Planted</h1><p>TypeError: x is not a function</p>"),
  },
];

const OVERLAP_STYLE =
  "position:absolute;margin:0;width:400px;white-space:nowrap;font:24px/30px sans-serif";
const FIRST_TEXT = `<p style="${OVERLAP_STYLE};top:200px;left:10px">First planted text runs long</p>`;
const SECOND_TEXT = (id = "") =>
  `<p${id} style="${OVERLAP_STYLE};top:220px;left:150px">Second planted text</p>`;
const FIXED_BAR = "position:fixed;left:0;bottom:0;width:100%;height:60px";

const PLANTED_LAYOUT_FAULTS = [
  {
    fault: "two texts at the same place",
    property: "noOverlappingText",
    route: "/",
    html: page("Planted", `<h1>Planted</h1><button>Sort</button>${FIRST_TEXT}${SECOND_TEXT()}`),
  },
  {
    fault: "a page 2000 px wide",
    property: "noSidewaysScroll",
    route: "/",
    html: page(
      "Planted",
      '<h1>Planted</h1><button>Sort</button><div style="width:2000px">Wide</div>',
    ),
  },
  {
    fault: "an img with a dead src",
    property: "noBrokenImage",
    route: "/",
    html: page(
      "Planted",
      '<h1>Planted</h1><button>Sort</button><img src="data:image/png;base64,AAAA" alt="Planted headshot" width="40" height="40">',
    ),
  },
  {
    fault: "a button under a fixed block",
    property: "noCoveredButton",
    route: "/",
    html: page(
      "Planted",
      `<h1>Planted</h1><button>Sort</button>
      <div style="${FIXED_BAR}"><button style="margin:10px;width:120px;height:40px">Save</button></div>
      <div style="${FIXED_BAR};width:300px;height:80px;background:#ccc">Saved</div>`,
    ),
  },
];

test("a planted console error gives exit 1 and the line violation: noConsoleErrors", async () => {
  const { dir, out } = site(`<html><head><title>Planted</title></head><body>
    <h1>Planted</h1>
    <script>console.error("planted")</script>
  </body></html>`);
  const server = await serveDir(dir);
  const lines: string[] = [];
  try {
    const result = await exploreSite({
      site: process.cwd(),
      url: `${server.url}/`,
      out,
      time: "60s",
      width: 1024,
      height: 768,
      exitOnViolation: true,
      log: (line) => lines.push(line),
    });
    expect(result.code).toBe(1);
    expect(lines).toContain(`violation: noConsoleErrors at ${server.url}/`);
    expect(lines.at(-1)).toMatch(/^Property run: \d+ states?, 1 violation$/);
  } finally {
    await server.close();
  }
});

for (const { fault, property, route, html } of [...PLANTED_TEXT_FAULTS, ...PLANTED_LAYOUT_FAULTS]) {
  test(`${fault} gives exit 1 and the line violation: ${property}`, async () => {
    const { dir, out } = site(html, route);
    const run = await explore(dir, out, route, { time: "60s", exitOnViolation: true });
    expect(run.code).toBe(1);
    expect(run.lines).toContain(`violation: ${property} at ${run.url}`);
    expect(run.lines.at(-1)).toMatch(/^Property run: \d+ states?, 1 violation$/);
  });
}

test("the page / with no h1 gives exit 0", async () => {
  const { dir, out } = site(
    page("The team pick", "<p>Pick your team</p><button>The Blue Tent</button>"),
  );
  const run = await explore(dir, out, "/", { time: "15s", exitOnViolation: false });
  expect(run.code).toBe(0);
  expect(run.lines.at(-1)).toMatch(/^Property run: \d+ states?, 0 violations$/);
});

test("two texts that overlap for 1 second, then part, give exit 0", async () => {
  const { dir, out } = site(
    page(
      "Planted",
      `<h1>Planted</h1><button>Sort</button>${FIRST_TEXT}${SECOND_TEXT(' id="second"')}
      <script>
        const firstLoad = Number(sessionStorage.getItem("first-load") ?? Date.now());
        sessionStorage.setItem("first-load", String(firstLoad));
        const part = () => { document.getElementById("second").style.top = "400px"; };
        setTimeout(part, Math.max(0, firstLoad + 1000 - Date.now()));
      </script>`,
    ),
  );
  const run = await explore(dir, out, "/", { time: "15s", exitOnViolation: false });
  expect(run.code).toBe(0);
  expect(run.lines.at(-1)).toMatch(/^Property run: \d+ states?, 0 violations$/);
});
