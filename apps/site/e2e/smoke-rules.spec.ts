/**
 * Proves the smoke run on small real pages: the recipe of a feature at each smoke size in the light theme, a skipped
 * bullet, and each cause that fails a size. Each test serves a temp site, drives real recipes in WebKit and Chromium
 * with the browser actions of the CLI, and reads the log and the proof files.
 */
import { expect, test } from "@playwright/test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runSmoke, type SmokeBullet, type SmokeFeature } from "../scripts/verify/smoke.mjs";
import { serveDir } from "./serve";
import { tradesClosedOf } from "./smoke";

// Each smoke run starts two browsers and drives each feature at two sizes or more, so a test takes more than 30 s.
test.describe.configure({ timeout: 120_000 });

/* A plain light page with a title. */
const WEEK_PAGE = `<html><body style="margin:0;background:#fff;color:#111">
  <h1 style="margin:16px;font-size:32px">Week 10</h1>
  <nav aria-label="Chapters"><a href="#motw">Matchup of the Week</a></nav>
</body></html>`;

/* The temp roots of the running test. The hook below removes them. */
const roots: string[] = [];

test.afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

/* A temp site with one page per entry of pages, and a temp out folder for the smoke run. */
function site(pages: Record<string, string>): { dir: string; out: string } {
  const root = mkdtempSync(join(tmpdir(), "smoke-"));
  roots.push(root);
  const dir = join(root, "site");
  for (const [path, html] of Object.entries(pages)) {
    mkdirSync(join(dir, path), { recursive: true });
    writeFileSync(join(dir, path, "index.html"), html);
  }
  return { dir, out: join(root, "out") };
}

/* One bullet of a recipe: its label, its commands, and the condition or the sizes of its label. */
const bullet = (
  label: string,
  commands: string[],
  when: Partial<Pick<SmokeBullet, "condition" | "sizes">> = {},
): SmokeBullet => ({ label, condition: null, sizes: null, ...when, commands });

const open = (route: string) =>
  bullet("Open the page", [`bin/verify browser open ${route} --size phone`]);
const SEE_WEEK = bullet("See the week", ['bin/verify browser expect --text "Week 10"']);
const CLOSE = bullet("Close", ["bin/verify browser close"]);

/* The feature Week report on the route /week/, with the given bullets between the open and the close. */
const week = (bullets: SmokeBullet[], route = "/week/"): SmokeFeature => ({
  name: "Week report",
  claude: false,
  layout: false,
  bullets: [open(route), ...bullets, CLOSE],
});

/* Runs the features on the temp site, and gives the result, the lines of the log, and the out folder. */
async function smoke(
  pages: Record<string, string>,
  features: SmokeFeature[],
  options: { tradesClosed?: boolean; season?: number; api?: (url: string) => string } = {},
) {
  const { dir, out } = site(pages);
  const server = await serveDir(dir);
  const lines: string[] = [];
  try {
    const result = await runSmoke({
      features,
      url: server.url,
      api: options.api?.(server.url),
      out,
      tradesClosed: options.tradesClosed,
      season: options.season,
      log: (line) => lines.push(line),
    });
    return { result, lines, out };
  } finally {
    await server.close();
  }
}

const verdicts = (lines: string[]) =>
  lines.filter((line) => /^(ok|skipped|PASS|FAIL)\b/.test(line));

test("a green recipe logs one ok: line per bullet at 390 in WebKit and at 1280 in Chromium, with the proof of each size", async () => {
  const proof = bullet("Proof", ["bin/verify browser screenshot --path <proof>/week.png"]);
  const { result, lines, out } = await smoke({ week: WEEK_PAGE }, [week([SEE_WEEK, proof])]);
  expect(result.failures).toEqual([]);
  expect(verdicts(lines)).toEqual([
    "ok: Week report 390x660 webkit: Open the page at /week/",
    "ok: Week report 390x660 webkit: See the week at /week/",
    "ok: Week report 390x660 webkit: Proof at /week/",
    "ok: Week report 390x660 webkit: Close at /week/",
    expect.stringMatching(/^PASS Week report 390x660 webkit in [\d.]+ s$/),
    "ok: Week report 1280x800 chromium: Open the page at /week/",
    "ok: Week report 1280x800 chromium: See the week at /week/",
    "ok: Week report 1280x800 chromium: Proof at /week/",
    "ok: Week report 1280x800 chromium: Close at /week/",
    expect.stringMatching(/^PASS Week report 1280x800 chromium in [\d.]+ s$/),
  ]);
  for (const [size, width] of [
    ["390x660", 390],
    ["1280x800", 1280],
  ] as const)
    expect(readFileSync(join(out, "week-report", size, "week.png")).readUInt32BE(16)).toBe(width);
  expect(lines.at(-1)).toBe("Smoke run: 1 feature, 1 passed, 0 failed");
  expect(readFileSync(join(out, "smoke.log"), "utf8")).toBe(`${lines.join("\n")}\n`);
});

test("a route with <season> opens the route of the given season, and each ok: line names the route", async () => {
  const { result, lines } = await smoke(
    { "2027/week": WEEK_PAGE },
    [week([SEE_WEEK], "/<season>/week/")],
    {
      season: 2027,
    },
  );
  expect(result.failures).toEqual([]);
  expect(lines).toContain("ok: Week report 390x660 webkit: Open the page at /2027/week/");
  expect(lines).toContain("ok: Week report 1280x800 chromium: See the week at /2027/week/");
});

test("two features start each browser one time, and the log says so", async () => {
  const features = [week([SEE_WEEK]), { ...week([]), name: "Week again" }];
  const { result, lines } = await smoke({ week: WEEK_PAGE }, features);
  expect(result.failures).toEqual([]);
  expect(lines.filter((line) => line.startsWith("browser "))).toEqual([
    "browser webkit: start",
    "browser chromium: start",
  ]);
  expect(lines.at(-1)).toBe("Smoke run: 2 features, 2 passed, 0 failed");
});

test("a layout feature adds the two iPad sizes, and a feature with no layout flag keeps the two smoke sizes", async () => {
  const features = [
    { ...week([SEE_WEEK]), layout: true },
    { ...week([SEE_WEEK]), name: "Plain" },
  ];
  const { result, lines } = await smoke({ week: WEEK_PAGE }, features);
  expect(result.failures).toEqual([]);
  expect(
    lines.filter((line) => line.startsWith("PASS")).map((line) => line.split(" in ")[0]),
  ).toEqual([
    "PASS Week report 390x660 webkit",
    "PASS Week report 810x980 webkit",
    "PASS Week report 1080x740 webkit",
    "PASS Week report 1280x800 chromium",
    "PASS Plain 390x660 webkit",
    "PASS Plain 1280x800 chromium",
  ]);
});

test("a feature that calls Claude runs once, at 390 in WebKit, even when it is a layout feature", async () => {
  const { result, lines } = await smoke({ week: WEEK_PAGE }, [
    { ...week([SEE_WEEK]), claude: true, layout: true },
  ]);
  expect(result.failures).toEqual([]);
  expect(lines.filter((line) => line.startsWith("PASS"))).toEqual([
    expect.stringMatching(/^PASS Week report 390x660 webkit/),
  ]);
  expect(lines.filter((line) => line.startsWith("ok:"))).toHaveLength(3);
});

test("a bullet whose condition differs from the build logs skipped:, and the bullet of the build runs", async () => {
  const trade = bullet(
    "Grade a trade (Trades open)",
    ['bin/verify browser expect --text "Grade the Trade"'],
    {
      condition: "Trades open",
    },
  );
  const closed = bullet(
    "See the week (Trades closed)",
    ['bin/verify browser expect --text "Week 10"'],
    {
      condition: "Trades closed",
    },
  );
  const { result, lines } = await smoke({ week: WEEK_PAGE }, [week([trade, closed])], {
    tradesClosed: true,
  });
  expect(result.failures).toEqual([]);
  for (const size of ["390x660 webkit", "1280x800 chromium"]) {
    expect(lines).toContain(
      `skipped: Week report ${size}: Grade a trade (Trades open): the build has Trades closed`,
    );
    expect(lines).toContain(`ok: Week report ${size}: See the week (Trades closed) at /week/`);
  }
  const reopened = await smoke({ week: WEEK_PAGE }, [week([closed])], { tradesClosed: false });
  expect(reopened.lines).toContain(
    "skipped: Week report 390x660 webkit: See the week (Trades closed): the build has Trades open",
  );
});

test("a bullet with a list of sizes runs only at those sizes, and logs skipped: at the others", async () => {
  const menu = bullet(
    "Open the menu (phone, tablet)",
    ['bin/verify browser expect --text "Week 10"'],
    {
      sizes: ["phone", "tablet"],
    },
  );
  const nav = bullet(
    "Open the site menu (tablet-wide, desktop)",
    ['bin/verify browser expect --text "Matchup of the Week"'],
    {
      sizes: ["tablet-wide", "desktop"],
    },
  );
  const { result, lines } = await smoke({ week: WEEK_PAGE }, [week([menu, nav])]);
  expect(result.failures).toEqual([]);
  expect(lines).toContain(
    "ok: Week report 390x660 webkit: Open the menu (phone, tablet) at /week/",
  );
  expect(lines).toContain(
    "skipped: Week report 390x660 webkit: Open the site menu (tablet-wide, desktop): the size is phone",
  );
  expect(lines).toContain(
    "skipped: Week report 1280x800 chromium: Open the menu (phone, tablet): the size is desktop",
  );
  expect(lines).toContain(
    "ok: Week report 1280x800 chromium: Open the site menu (tablet-wide, desktop) at /week/",
  );
});

test("a failed expect of Week 99 fails the size, names the feature, the bullet, and the size, logs the ARIA snapshot, and stops the recipe", async () => {
  const missing = bullet("See week 99", ['bin/verify browser expect --text "Week 99"']);
  const after = bullet("After", ['bin/verify browser expect --text "Week 10"']);
  const { result, lines, out } = await smoke({ week: WEEK_PAGE }, [
    week([SEE_WEEK, missing, after]),
  ]);
  const cause = 'See week 99: bin/verify browser expect --text "Week 99" exited 1';
  expect(result.failures).toEqual([
    `FAIL Week report 390x660 webkit: ${cause}`,
    `FAIL Week report 1280x800 chromium: ${cause}`,
  ]);
  expect(lines).toContainEqual(expect.stringMatching(/^ {2}error: .*Timeout 3000ms/));
  expect(lines).toContain('  - heading "Week 10" [level=1]');
  expect(lines.filter((line) => line.includes(": After"))).toEqual([]);
  expect(lines.at(-1)).toBe("Smoke run: 1 feature, 0 passed, 1 failed");
  expect(
    readdirSync(join(out, "week-report"))
      .filter((name) => name.endsWith(".png"))
      .sort(),
  ).toEqual(["fail-1280-light.png", "fail-390-light.png"]);
});

test("a click on a missing element fails the size and names the bullet", async () => {
  const grade = bullet("Grade the trade", [
    'bin/verify browser click --role button --name "Grade the Trade"',
  ]);
  const { result } = await smoke({ week: WEEK_PAGE }, [{ ...week([grade]), claude: true }]);
  expect(result.failures).toEqual([
    'FAIL Week report 390x660 webkit: Grade the trade: bin/verify browser click --role button --name "Grade the Trade" exited 1',
  ]);
});

test("a command that is not a browser action fails the size and says why", async () => {
  const run = bullet("Run a command", ["bin/verify run --out <proof>/run -- true"]);
  const { result } = await smoke({ week: WEEK_PAGE }, [{ ...week([run]), claude: true }]);
  expect(result.failures).toEqual([
    "FAIL Week report 390x660 webkit: Run a command: bin/verify run --out <proof>/run -- true: the smoke run drives only the command bin/verify browser",
  ]);
});

/* The week page with a seeded style that moves the nav up over the title. */
const OVERLAP_PAGE = WEEK_PAGE.replace(
  '<nav aria-label="Chapters">',
  '<nav aria-label="Chapters" style="position:absolute;top:20px;left:16px">',
);

test("a seeded overlap fails the size and names the two elements", async () => {
  const { result } = await smoke({ week: OVERLAP_PAGE }, [week([SEE_WEEK])]);
  expect(result.failures).toHaveLength(2);
  for (const line of result.failures)
    expect(line).toMatch(/: overlap: <h1> "Week 10" and <a> "Matchup of the Week"$/);
});

/* The week page with a screen-reader text on top of the title, as the class sr-only of Tailwind sets it. */
const SR_ONLY_PAGE = WEEK_PAGE.replace(
  "</h1>",
  '<span style="position:absolute;top:16px;left:16px;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap">Up 6</span></h1>',
);

test("a screen-reader text over a visible text is no overlap, because its own box clips it", async () => {
  const { result } = await smoke({ week: SR_ONLY_PAGE }, [week([SEE_WEEK])]);
  expect(result.failures).toEqual([]);
});

/* The week page with a modal layer over the title, as a Stop card of the Tour sits over the dim page. */
const MODAL_PAGE = (layer: string) =>
  WEEK_PAGE.replace(
    "</body>",
    `<div role="dialog" aria-modal="true" style="position:fixed;top:8px;left:8px;width:300px;background:#fff">${layer}</div></body>`,
  );

test("a modal layer over a text of the page is no overlap, but two texts inside the layer still overlap", async () => {
  const clear = await smoke(
    { week: MODAL_PAGE('<p style="margin:16px;font-size:20px">Suggestions</p>') },
    [week([SEE_WEEK])],
  );
  expect(clear.result.failures).toEqual([]);
  const seeded = MODAL_PAGE(
    '<p style="margin:16px">Suggestions</p><p style="position:absolute;top:16px;left:16px;margin:0">Checked</p>',
  );
  const { result } = await smoke({ week: seeded }, [week([SEE_WEEK])]);
  expect(result.failures).toHaveLength(2);
  for (const line of result.failures)
    expect(line).toMatch(
      /: overlap: <p> "Suggestions" and <p> "Checked"$|: overlap: <p> "Checked" and <p> "Suggestions"$/,
    );
});

/* The week page with a paragraph of tight leading: each glyph box is taller than its line, so two lines share a few px. */
const TIGHT_PAGE = WEEK_PAGE.replace(
  "</body>",
  `<p style="width:280px;margin:16px;font-size:16px;line-height:0.9"><span style="font-weight:700">Maye d'force B with U</span> leads by 165.8 points over the line.</p></body>`,
);

test("two lines of one paragraph with tight leading are no overlap, because each line owns only its line height", async () => {
  const { result } = await smoke({ week: TIGHT_PAGE }, [week([SEE_WEEK])]);
  expect(result.failures).toEqual([]);
});

/* The week page with a sticky bar and a long page, so the text of the page scrolls under the bar. */
const STICKY_PAGE = WEEK_PAGE.replace(
  '<h1 style="margin:16px;font-size:32px">Week 10</h1>',
  '<h1 style="position:sticky;top:0;margin:0;padding:16px;font-size:32px;background:#fff">Week 10</h1>',
).replace("</body>", `${'<p style="margin:16px">A line of the report.</p>'.repeat(80)}</body>`);

test("a sticky bar over the text that scrolls under it is no overlap, because the check reads the page from its top", async () => {
  const end = bullet("Scroll to the end", ["bin/verify browser scroll --to end"]);
  const { result } = await smoke({ week: STICKY_PAGE }, [week([SEE_WEEK, end])]);
  expect(result.failures).toEqual([]);
});

/* The week page with a layer over the title that fades out, and then goes, as a closed replay does. */
const FADE_PAGE = WEEK_PAGE.replace(
  "</body>",
  `<p id="layer" style="position:absolute;top:16px;left:16px;margin:0;font-size:32px">Checked</p>
  <script>document.getElementById("layer").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1500, fill: "forwards" }).finished.then(() => document.getElementById("layer").remove())</script></body>`,
);

test("a layer that fades out is no overlap, because the check waits for the animations of the page to end", async () => {
  const { result } = await smoke({ week: FADE_PAGE }, [week([SEE_WEEK])]);
  expect(result.failures).toEqual([]);
});

/*
 * The week page with a text that glides by script, frame by frame, as a layout glide of Framer Motion does, so it runs no
 * animation of the page. A tap on Ask starts the glide, after the answer of the API when api is set.
 */
const GLIDE_PAGE = ({
  from,
  to,
  ms,
  api = "",
}: {
  from: number;
  to: number;
  ms: number;
  api?: string;
}) =>
  WEEK_PAGE.replace(
    "</body>",
    `<p id="mover" style="position:absolute;top:${from}px;left:16px;margin:0;font-size:32px">Next game</p>
  <button id="ask" style="position:absolute;top:480px;left:16px">Ask</button>
  <script>
    const mover = document.getElementById("mover");
    const glide = () => {
      const start = performance.now();
      const step = (now) => {
        const done = Math.min(1, (now - start) / ${ms});
        mover.style.top = ${from} + (${to} - ${from}) * done + "px";
        if (done < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    document.getElementById("ask").onclick = () => ("${api}" ? fetch("${api}/slow").then(glide) : glide());
  </script></body>`,
  );
const ASK = bullet("Ask", ['bin/verify browser click --role button --name "Ask"']);

test("a text that glides off another text is no overlap, because the check reads the layout at rest", async () => {
  const { result } = await smoke({ week: GLIDE_PAGE({ from: 16, to: 216, ms: 1500 }) }, [
    week([SEE_WEEK, ASK]),
  ]);
  expect(result.failures).toEqual([]);
});

/* A stand-in API that answers each call after the given time, as a slow call to Claude does, and allows each origin. */
async function slowApi(ms: number): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer((request, response) => {
    response.setHeader("access-control-allow-origin", "*");
    setTimeout(() => response.end("ok"), ms);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((done) => server.close(() => done())),
  };
}

test("a text that glides over another text after a late API answer and rests there fails the size", async () => {
  const api = await slowApi(1500);
  try {
    const page = GLIDE_PAGE({ from: 216, to: 16, ms: 600, api: api.url });
    const { result } = await smoke({ week: page }, [week([SEE_WEEK, ASK])], { api: () => api.url });
    expect(result.failures).toHaveLength(2);
    for (const line of result.failures)
      expect(line).toMatch(/: overlap: <h1> "Week 10" and <p#mover> "Next game"$/);
  } finally {
    await api.close();
  }
});

test("a page error, a console error, and an API response of 4xx each fail the size", async () => {
  const pages = {
    thrown: `<html><body><h1>Week 10</h1><script>throw new Error("boom")</script></body></html>`,
    logged: `<html><body><h1>Week 10</h1><script>console.error("bad data")</script></body></html>`,
    // The site server stands in the place of the API, so the call needs no CORS. It has no /api/grade, so it gets a 404.
    called: `<html><body><h1>Week 10</h1><script>fetch("/api/grade", { method: "POST" })</script></body></html>`,
  };
  const features: SmokeFeature[] = [
    { ...week([], "/thrown/"), name: "Thrown" },
    { ...week([], "/logged/"), name: "Logged" },
    { ...week([], "/called/"), name: "Called" },
  ];
  let api = "";
  const { result } = await smoke(pages, features, { api: (url) => (api = `${url}/api`) });
  const { failures } = result;
  expect(failures).toContainEqual("FAIL Thrown 390x660 webkit: page error: boom");
  expect(failures).toContainEqual("FAIL Thrown 1280x800 chromium: page error: boom");
  expect(failures).toContainEqual("FAIL Logged 390x660 webkit: console error: bad data");
  expect(failures).toContainEqual("FAIL Logged 1280x800 chromium: console error: bad data");
  expect(failures).toContainEqual(`FAIL Called 390x660 webkit: API error: 404 POST ${api}/grade`);
  expect(failures).toContainEqual(
    `FAIL Called 1280x800 chromium: API error: 404 POST ${api}/grade`,
  );
});

/*
 * The page has the viewport meta that Next writes for SITE_VIEWPORT. WebKit logs the key interactive-widget.
 * That one message must not fail the size. A different console error must still fail the size.
 */
const VIEWPORT_PAGE = `<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
</head><body style="margin:0;background:#fff;color:#111">
  <h1 style="margin:16px;font-size:32px">Week 10</h1>
</body></html>`;

test("a WebKit size with only the viewport key console message passes and another console error fails the size", async () => {
  const pages = {
    viewport: VIEWPORT_PAGE,
    fault: `<html><body><h1>Week 10</h1><script>console.error("other fault")</script></body></html>`,
  };
  const features: SmokeFeature[] = [
    { ...week([], "/viewport/"), name: "Viewport key" },
    { ...week([], "/fault/"), name: "Other fault" },
  ];
  const { result } = await smoke(pages, features);
  expect(result.failures).toEqual([
    "FAIL Other fault 390x660 webkit: console error: other fault",
    "FAIL Other fault 1280x800 chromium: console error: other fault",
  ]);
});

/* A stand-in API on a free port. It answers each path with a 200 and allows each origin, so only the guard can fail a call. */
async function standInApi(): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer((request, response) => {
    response.setHeader("access-control-allow-origin", "*");
    response.end("ok");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((done) => server.close(() => done())),
  };
}

test("two runs at the same time each call only their own API, and a call to the API of the other run fails the run", async () => {
  const [apiA, apiB] = [await standInApi(), await standInApi()];
  const call = (api: string) =>
    `<html><body><h1>Week 10</h1><script>fetch("${api}/health")</script></body></html>`;
  // The page of run A calls the API of run B. The page of run B calls its own API.
  const a = site({ week: call(apiB.url) });
  const b = site({ week: call(apiB.url) });
  const [siteA, siteB] = [await serveDir(a.dir), await serveDir(b.dir)];
  try {
    const features = [week([SEE_WEEK])];
    const [runA, runB] = await Promise.all([
      runSmoke({ features, url: siteA.url, api: apiA.url, out: a.out, log: () => {} }),
      runSmoke({ features, url: siteB.url, api: apiB.url, out: b.out, log: () => {} }),
    ]);
    expect(runA.failures).toEqual([
      `FAIL Week report 390x660 webkit: foreign local call: GET ${apiB.url}/health`,
      `FAIL Week report 1280x800 chromium: foreign local call: GET ${apiB.url}/health`,
    ]);
    expect(runB.failures).toEqual([]);
  } finally {
    for (const server of [siteA, siteB, apiA, apiB]) await server.close();
  }
});

test("a failed image of another host is no error, because the page swaps it, but a missing file of the site fails the run", async () => {
  // The host stands in for an image host such as the CDN of Sleeper. The name .invalid never resolves, so each image fails.
  // A local server cannot stand in, because a call to a local server that is not of the run fails the run.
  const image = (src: string) =>
    `<html><body><h1>Week 10</h1><img src="${src}" alt="" onerror="this.dataset.fallback = 1"></body></html>`;
  const features: SmokeFeature[] = [
    { ...week([], "/other/"), name: "Other host" },
    { ...week([], "/own/"), name: "Own site" },
  ];
  const { result } = await smoke(
    { other: image("http://cdn.invalid/players/SF.jpg"), own: image("/players/SF.jpg") },
    features,
  );
  expect(result.failures.filter((line) => line.includes("Other host"))).toEqual([]);
  expect(result.failures.filter((line) => line.includes("Own site"))).toEqual([
    expect.stringMatching(/^FAIL Own site 390x660 webkit: console error: Failed to load resource/),
    expect.stringMatching(
      /^FAIL Own site 1280x800 chromium: console error: Failed to load resource/,
    ),
  ]);
});

test("the build value of Trades closed comes from the generated client values, never the clock", () => {
  const { dir } = site({});
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "client-values.ts");
  writeFileSync(file, 'export const clientValues = {\n  "tradesClosed": true,\n};\n');
  expect(tradesClosedOf(file)).toBe(true);
  writeFileSync(file, 'export const clientValues = {\n  "tradesClosed": false,\n};\n');
  expect(tradesClosedOf(file)).toBe(false);
  writeFileSync(file, "export const clientValues = {};\n");
  expect(() => tradesClosedOf(file)).toThrow(/no tradesClosed value/);
});
