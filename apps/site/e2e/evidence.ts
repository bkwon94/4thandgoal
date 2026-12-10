/**
 * The evidence runner: it reads each evidence/AT-<n>/steps.json of a feature and takes the shots of each test beside it.
 * It checks every step list before the first shot, so a bad list stops the run with no shot written.
 */
import type { Theme } from "@cpc/design/lib/theme";
import type { Browser, BrowserType, Page } from "@playwright/test";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openPage } from "./floor";

/* The keys and the verbs of the step list, as the spec names them. Any other key or verb is an error. */
const KEYS = ["route", "steps", "widths", "themes", "clients"] as const;
const VERBS = ["click", "fill", "scroll", "wait", "expect", "shot", "url"] as const;

/* The defaults of a test that does not narrow them. Each shot of a test is one width in one theme. */
const WIDTHS = [375, 768, 1280] as const;
const THEMES: readonly Theme[] = ["light", "dark"];
// The viewport height of a shot. Each shot is a full-page shot, so the height only sets the first screen.
const HEIGHT = 900;

/* The longest reveal of the site, with its stagger, in ms. The runner waits this long after the scroll pass. */
const SETTLE_MS = 1200;

/* The client of a test with no "clients" key. */
const CLIENT = "cpc";

/*
 * The local API of make -C apps/api api-evidence with its default port, for the route stubs of the grade-bar project.
 * A smoke run and an evidence round start their own API on a free port instead.
 * LOCAL_API_URL moves it to a local API on another port, when a second API already holds port 8080.
 */
export const LOCAL_API = process.env.LOCAL_API_URL ?? "http://localhost:8080";

/*
 * The default port of a site server for the local API. The API answers only the origins it allows, and
 * make -C apps/api api-evidence allows EVIDENCE_ORIGIN when the caller sets no API_ORIGIN. A smoke run and an evidence
 * round serve on a free port.
 */
export const EVIDENCE_PORT = 4173;
export const EVIDENCE_ORIGIN = `http://127.0.0.1:${EVIDENCE_PORT}`;

/*
 * The env of the build of one client against a local API: the caller env, the client, and always the API URL. The build
 * bakes the API URL into the export, and with no value the site calls the production API. A run must never call
 * production, so the build always sets this URL.
 */
export function buildEnv(
  client: string,
  api: string,
  env: Partial<NodeJS.ProcessEnv> = process.env,
): NodeJS.ProcessEnv {
  // The types of Next mark NODE_ENV as required, but a build of the site sets it itself.
  return { ...env, CLIENT: client, NEXT_PUBLIC_API_URL: api } as NodeJS.ProcessEnv;
}

/*
 * One step of a step list. Each step is an object with one verb as its key:
 * {"click": "<selector>"}, {"fill": {"selector": "<selector>", "value": "<text>"}}, {"scroll": "<selector>" or "end"},
 * {"wait": "<selector>", "url", or a time in ms}, {"expect": "<selector>"}, {"shot": "<name>"}, and {"url": true}.
 * "expect" asserts that its element is visible, and fails the run if not. A text takes the selector "text=<text>".
 */
export type Step =
  | { click: string }
  | { fill: { selector: string; value: string } }
  | { scroll: string }
  | { wait: string | number }
  | { expect: string }
  | { shot: string }
  | { url: true };

export type EvidenceTest = {
  id: string;
  file: string;
  folder: string;
  route: string;
  steps: Step[];
  widths: number[];
  themes: Theme[];
  clients: string[];
};

export type RoundOptions = {
  // The root of the tracker, .scratch/ at the repo root, and the feature under it.
  scratch: string;
  slug: string;
  // The test ids to run, such as ["AT-32"]. Empty or missing runs every test of the feature.
  ids?: readonly string[];
  browser: Browser;
  // Serves the site of one client and gives its url. The real run builds the client first.
  serve: (client: string) => Promise<{ url: string; close: () => Promise<void> }>;
  log: (line: string) => void;
  // The count of pages that take shots at the same time. The default is 1, so a real round shoots each page alone.
  pages?: number;
};

/* Starts one browser and logs the start, so the log of a run shows each browser start. */
export async function startBrowser(
  type: BrowserType,
  log: (line: string) => void,
): Promise<Browser> {
  const browser = await type.launch();
  log(`browser ${type.name()}: start`);
  return browser;
}

/* The number of a test id, so AT-10 sorts after AT-9. */
const order = (id: string) => Number(id.slice(3));

/* Reads one step list and checks each key and each step. The error names the file and the key or the step. */
export function readSteps(file: string): Omit<EvidenceTest, "id" | "folder"> {
  let list: unknown;
  try {
    list = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${file}: the file is not valid JSON: ${(error as Error).message}`);
  }
  if (typeof list !== "object" || list === null || Array.isArray(list))
    throw new Error(`${file}: the file must hold one object`);
  for (const key of Object.keys(list)) {
    if (!(KEYS as readonly string[]).includes(key)) {
      throw new Error(`${file}: unknown key "${key}". The known keys are ${KEYS.join(", ")}.`);
    }
  }
  const { route, steps, widths, themes, clients } = list as Record<string, unknown>;
  if (typeof route !== "string" || !route.startsWith("/"))
    throw new Error(`${file}: "route" must be a path that starts with "/"`);
  if (steps !== undefined && !Array.isArray(steps))
    throw new Error(`${file}: "steps" must be a list`);
  const checked: Step[] = [];
  ((steps ?? []) as unknown[]).forEach((step, index) => {
    checked.push(checkStep(`${file}: step ${index + 1} ${JSON.stringify(step)}`, step, checked));
  });
  if (clients !== undefined) {
    const valid =
      Array.isArray(clients) &&
      clients.length > 0 &&
      clients.every((client) => typeof client === "string" && client !== "");
    if (!valid || new Set(clients).size !== clients.length) {
      throw new Error(
        `${file}: "clients" must be a list of distinct client slugs, such as ["cpc", "norcal"]`,
      );
    }
  }
  const names = (clients as string[] | undefined) ?? [CLIENT];
  return {
    file,
    route,
    steps: checked,
    widths: widths === undefined ? [...WIDTHS] : checkWidths(file, widths),
    themes: themes === undefined ? [...THEMES] : checkThemes(file, themes),
    clients: names,
  };
}

/* Checks one step against the steps before it. The error starts with name, which holds the file and the step. */
export function checkStep(name: string, step: unknown, before: readonly Step[]): Step {
  const verbs =
    typeof step === "object" && step !== null && !Array.isArray(step) ? Object.keys(step) : [];
  if (verbs.length !== 1) throw new Error(`${name} must hold exactly one verb`);
  const [verb] = verbs;
  if (!(VERBS as readonly string[]).includes(verb)) {
    throw new Error(`${name}: unknown verb "${verb}". The known verbs are ${VERBS.join(", ")}.`);
  }
  const value = (step as Record<string, unknown>)[verb];
  const text = typeof value === "string" && value.length > 0;
  const fail = (rule: string): never => {
    throw new Error(`${name}: "${verb}" ${rule}`);
  };
  switch (verb) {
    case "click":
      if (!text) fail("takes a selector");
      break;
    case "fill": {
      const fields =
        typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
      const keys = Object.keys(fields).sort().join(",");
      if (
        keys !== "selector,value" ||
        typeof fields.selector !== "string" ||
        typeof fields.value !== "string"
      ) {
        fail('takes {"selector": "<selector>", "value": "<text>"}');
      }
      break;
    }
    case "scroll":
      if (!text) fail('takes a selector or "end"');
      break;
    case "expect":
      if (!text) fail('takes a selector, or "text=<text>" for a text');
      break;
    case "wait":
      if (!text && !(typeof value === "number" && Number.isFinite(value) && value >= 0)) {
        fail('takes a selector, "url", or a time in ms');
      }
      // "url" waits for the URL to change from the URL before the last click, so it needs a click before it.
      if (value === "url" && !before.some((earlier) => "click" in earlier))
        fail('"url" needs a click before it');
      break;
    case "shot":
      // The name goes into a file name, so it holds only lower-case letters, digits, and hyphens.
      if (typeof value !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(value))
        fail("takes a name of a-z, 0-9, and -");
      if (before.some((earlier) => "shot" in earlier && earlier.shot === value))
        fail(`name "${value}" is used twice`);
      break;
    case "url":
      if (value !== true) fail("takes the value true");
      break;
  }
  return step as Step;
}

/* Checks the widths of a step list: a list of whole widths in px, each one time. */
function checkWidths(file: string, value: unknown): number[] {
  const ok =
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((width) => Number.isInteger(width) && width > 0);
  if (!ok || new Set(value).size !== value.length)
    throw new Error(`${file}: "widths" must be a list of widths in px, such as [768, 1280]`);
  return value as number[];
}

/* Checks the themes of a step list: a list of light and dark, each one time. */
function checkThemes(file: string, value: unknown): Theme[] {
  const ok =
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((theme) => (THEMES as readonly unknown[]).includes(theme));
  if (!ok || new Set(value).size !== value.length)
    throw new Error(`${file}: "themes" must be a list of ${THEMES.join(", ")}`);
  return value as Theme[];
}

/* Finds and checks the step list of each test of the feature, or of each named test. */
export function loadTests(
  scratch: string,
  slug: string,
  ids: readonly string[] = [],
): EvidenceTest[] {
  const root = join(scratch, slug, "evidence");
  const found = existsSync(root)
    ? readdirSync(root).filter(
        (id) => /^AT-\d+$/.test(id) && existsSync(join(root, id, "steps.json")),
      )
    : [];
  for (const id of ids) {
    if (!found.includes(id))
      throw new Error(`${join(root, id, "steps.json")}: the file does not exist`);
  }
  const chosen = ids.length > 0 ? found.filter((id) => ids.includes(id)) : found;
  if (chosen.length === 0) throw new Error(`${root}: no evidence/AT-<n>/steps.json to run`);
  return chosen
    .sort((a, b) => order(a) - order(b))
    .map((id) => ({ id, folder: join(root, id), ...readSteps(join(root, id, "steps.json")) }));
}

/*
 * Scrolls the page down one half screen at a time to the end, then back to the scroll position it started at. A section
 * that reveals on scroll plays only when it enters the viewport, and a full-page shot does not scroll, so with no pass it
 * stays hidden. The pass ends where it started, so a shot after a scroll step shows the sticky parts in their scrolled state.
 */
async function scrollPass(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const pause = () => new Promise((done) => setTimeout(done, 50));
    const start = window.scrollY;
    const step = Math.max(window.innerHeight / 2, 100);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await pause();
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await pause();
    window.scrollTo(0, start);
  });
  await page.waitForTimeout(SETTLE_MS);
}

/*
 * The path of one file of a test: a shot, or the url file with its extension in name. The client prefix lives only
 * here, so each file name gets it the same way. A test with more than one client needs it, or the files of the second
 * client overwrite the files of the first.
 */
function shotFile(test: EvidenceTest, client: string, name: string, extension = "png"): string {
  return join(test.folder, `${test.clients.length > 1 ? `${client}-` : ""}${name}.${extension}`);
}

/*
 * Takes one full-page shot, after the scroll pass, so each section that reveals on scroll shows. The pass returns to the
 * scroll position before the shot, so the shot shows the page at that position.
 */
export async function takeShot(page: Page, path: string): Promise<void> {
  await scrollPass(page);
  await page.screenshot({ path, fullPage: true });
}

/* The time in ms that "expect" waits for its element to show, as the default time of a Playwright expect. */
const EXPECT_MS = 5000;

/*
 * Runs the steps of one test in one page. A shot or a url step writes its file for this width and theme.
 * A failed step throws an error that names the step by its number and its JSON, so the log says which step failed.
 */
export async function runSteps(
  page: Page,
  test: EvidenceTest,
  client: string,
  width: number,
  theme: Theme,
): Promise<void> {
  // The URL before the last click, for "wait": "url".
  let clickedFrom = page.url();
  for (const [index, step] of test.steps.entries()) {
    try {
      clickedFrom = await runStep(page, test, client, width, theme, step, clickedFrom);
    } catch (error) {
      throw new Error(`step ${index + 1} ${JSON.stringify(step)}: ${(error as Error).message}`);
    }
  }
  // With no shot step, the test gets one shot after its last step, with the plain name.
  if (!test.steps.some((step) => "shot" in step))
    await takeShot(page, shotFile(test, client, `${width}-${theme}`));
}

/* Runs one step, and gives the URL before the last click, for "wait": "url". */
async function runStep(
  page: Page,
  test: EvidenceTest,
  client: string,
  width: number,
  theme: Theme,
  step: Step,
  from: string,
): Promise<string> {
  let clickedFrom = from;
  if ("click" in step) {
    clickedFrom = page.url();
    await page.locator(step.click).first().click();
  } else if ("fill" in step) {
    await page.locator(step.fill.selector).first().fill(step.fill.value);
  } else if ("scroll" in step) {
    if (step.scroll === "end")
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    else await page.locator(step.scroll).first().scrollIntoViewIfNeeded();
    // The scroll events and the IntersectionObserver callbacks of the page run in the next frames. Two frames let them
    // run, so the next step sees the page after its scroll.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
  } else if ("wait" in step) {
    // "url" waits until the URL changes from the URL before the last click, so a tap that opens a page has opened it.
    if (step.wait === "url") await page.waitForURL((now) => now.href !== clickedFrom);
    else if (typeof step.wait === "number") await page.waitForTimeout(step.wait);
    else await page.locator(step.wait).first().waitFor({ state: "visible" });
  } else if ("expect" in step) {
    const shown = await page
      .locator(step.expect)
      .first()
      .waitFor({ state: "visible", timeout: EXPECT_MS })
      .then(() => true)
      .catch(() => false);
    if (!shown)
      throw new Error(`the expect failed: "${step.expect}" is not visible after ${EXPECT_MS} ms`);
  } else if ("shot" in step) {
    await takeShot(page, shotFile(test, client, `${step.shot}-${width}-${theme}`));
  } else {
    // The page itself gives the URL, because page.url() can lag a change that history.replaceState makes.
    const href = await page.evaluate(() => location.href);
    writeFileSync(shotFile(test, client, `url-${width}-${theme}`, "txt"), `${href}\n`);
  }
  return clickedFrom;
}

/* The number of shots that one test takes. */
const shotCount = (test: EvidenceTest) =>
  test.widths.length *
  test.themes.length *
  Math.max(1, test.steps.filter((step) => "shot" in step).length);

/* Takes the shots of one test for one client at one width in one theme: its steps run once in a fresh page. */
async function takeShots(
  browser: Browser,
  url: string,
  test: EvidenceTest,
  client: string,
  width: number,
  theme: Theme,
): Promise<void> {
  // A fresh page per width and theme, because openPage adds an init script that sets the theme, and a page keeps each one.
  const page = await browser.newPage({
    viewport: { width, height: HEIGHT },
    reducedMotion: "no-preference",
  });
  try {
    await openPage(page, `${url}${test.route}`, theme);
    await page.waitForLoadState("networkidle");
    await runSteps(page, test, client, width, theme);
  } catch (error) {
    throw new Error(`${test.id} ${client} ${width} ${theme}: ${(error as Error).message}`);
  } finally {
    await page.close();
  }
}

/*
 * Runs the jobs in order, at most `count` at the same time. After a failed job no job starts. The first error comes out
 * after each running job ends, so no page is open when the caller closes the server.
 */
async function runJobs(jobs: (() => Promise<void>)[], count: number): Promise<void> {
  const left = [...jobs];
  const errors: unknown[] = [];
  const lane = async () => {
    for (let job = left.shift(); job && errors.length === 0; job = left.shift())
      await job().catch((error) => errors.push(error));
  };
  await Promise.all(Array.from({ length: count }, lane));
  if (errors.length > 0) throw errors[0];
}

const seconds = (start: number) => `${((Date.now() - start) / 1000).toFixed(1)} s`;

/*
 * Runs one round: checks every step list, then for each client serves its site and takes the shots of each test of
 * that client. Each client builds into the same out/ folder, so the round serves one client at a time, one time each.
 */
export async function runRound(options: RoundOptions): Promise<void> {
  const start = Date.now();
  const tests = loadTests(options.scratch, options.slug, options.ids);
  // The clients in the order the tests first name them, so the default cpc of the first test builds first.
  const clients = [...new Set(tests.flatMap((test) => test.clients))];
  for (const client of clients) {
    const server = await options.serve(client);
    try {
      const jobs = tests
        .filter((each) => each.clients.includes(client))
        .flatMap((test) => {
          const pages = test.widths.flatMap((width) =>
            test.themes.map((theme) => ({ width, theme })),
          );
          let begin = 0;
          let left = pages.length;
          return pages.map(({ width, theme }) => async () => {
            begin ||= Date.now();
            await takeShots(options.browser, server.url, test, client, width, theme);
            left -= 1;
            if (left > 0) return;
            const count = shotCount(test);
            options.log(
              `${test.id} ${test.route} ${client}: ${count} ${count === 1 ? "shot" : "shots"} in ${seconds(begin)}`,
            );
          });
        });
      await runJobs(jobs, options.pages ?? 1);
    } finally {
      await server.close();
    }
  }
  options.log(
    `Total: ${tests.length} ${tests.length === 1 ? "test" : "tests"} of ${options.slug} in ${seconds(start)}`,
  );
}
