import type { Theme } from "@cpc/design/lib/theme";
import { expect, test, type Page } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import {
  openPage,
  renameTeams,
  scanContrast,
  scanContrastInSteps,
  scanScroll,
  scanTargets,
  scanText,
  scanWords,
} from "./floor";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
const CLIENT = process.env.CLIENT ?? "cpc";

const NOT_FOUND_ROUTE = "/404-floor-check/";

type OpenState = { route: string; tap: string; scope?: string };

const LATEST_WEEK_ROUTE =
  builtRoutes()
    .filter((route) => /^\/\d{4}\/week-\d{2}\/$/.test(route))
    .at(-1) ?? "/no-week/";

const SEASON = LATEST_WEEK_ROUTE.split("/")[1];

function longestNameRoute(): string {
  const path = join(OUT, SEASON, "managers.json");
  if (!existsSync(path)) return "/no-managers-file/";
  const { managers } = JSON.parse(readFileSync(path, "utf8")) as {
    managers: { roster_id: number; team: { name: string } }[];
  };
  const length = (name: string) => [...name].length;
  const [longest] = [...managers].sort(
    (a, b) => length(b.team.name) - length(a.team.name) || a.roster_id - b.roster_id,
  );
  return `/${SEASON}/managers/${longest.roster_id}/`;
}

const FULL_FLOOR_PAGES: readonly (string | OpenState)[] = [
  NOT_FOUND_ROUTE,
  "/rankings/",
  { route: "/rankings/", tap: "main ol > li:first-child button[aria-expanded]:not([aria-label])" },
  `/${SEASON}/managers/`,
  {
    route: `/${SEASON}/managers/`,
    tap: 'ul[aria-label="Index List"] > li:first-child > button[aria-expanded]',
  },
  longestNameRoute(),
  "/analyze/",
  LATEST_WEEK_ROUTE,
  {
    route: LATEST_WEEK_ROUTE,
    tap: 'button[aria-controls^="recap-"]:not([aria-label]) >> nth=0',
  },
  "/",
  ...(existsSync(join(OUT, "ask", "index.html")) ? ["/ask/"] : []),
];

const routeOf = (entry: string | OpenState) => (typeof entry === "string" ? entry : entry.route);
const fullFloorRoutes = FULL_FLOOR_PAGES.map(routeOf);

const THEMES: readonly Theme[] = ["dark", "light"];
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

function builtRoutes(): string[] {
  if (!existsSync(OUT))
    throw new Error(`${OUT} does not exist. Run CLIENT=${CLIENT} pnpm build first.`);
  const routes: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!["_next", "_not-found", "404"].includes(entry.name) || dir !== OUT) walk(path);
      } else if (entry.name === "index.html") {
        const folder = relative(OUT, dir).split(sep).join("/");
        routes.push(folder ? `/${folder}/` : "/");
      }
    }
  };
  walk(OUT);
  if (existsSync(join(OUT, "404.html"))) routes.push(NOT_FOUND_ROUTE);
  return routes.sort();
}

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

async function textFloor(page: Page, label: string, started: number): Promise<string[]> {
  const scan = await scanText(page);
  const scroll = await scanScroll(page);
  console.log(
    `${label}: prose ${scan.prose}, other text ${scan.other}, in ${Date.now() - started} ms`,
  );
  return [...scan.failures, ...scroll];
}

const routes = builtRoutes();
const unknown = fullFloorRoutes.filter((route) => !routes.includes(route));
test("each page of the full floor is a built page", () => {
  expect(unknown, `FULL_FLOOR_PAGES names a page that ${CLIENT} does not build`).toEqual([]);
});

test("the full floor holds the 7 pages and the 3 open states of the spec", () => {
  const spec = FULL_FLOOR_PAGES.filter((entry) => entry !== "/ask/");
  const pages = spec.filter((entry) => typeof entry === "string");
  expect(new Set(pages).size).toBe(pages.length);
  expect(pages.length).toBe(7);
  expect(spec.length - pages.length).toBe(3);
});

test("no waiver page is built, and its URL shows the 404 page", async ({ page }) => {
  expect(routes.filter((route) => route.includes("waiver"))).toEqual([]);
  const response = await page.goto(`${server.url}${LATEST_WEEK_ROUTE}waiver/`);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});

test("the built CSS keeps the empty alt text of the rolled letters of the Index list", () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".css")) files.push(path);
    }
  };
  walk(join(OUT, "_next"));
  const css = files.map((path) => readFileSync(path, "utf8")).join("\n");
  expect(css).toMatch(/content:\s*attr\(data-ch\)\s*\/\s*""/);
});

for (const entry of FULL_FLOOR_PAGES) {
  const route = routeOf(entry);
  const state = typeof entry === "string" ? "" : ` tap ${entry.tap}`;
  for (const theme of THEMES) {
    for (const size of [PHONE, DESKTOP]) {
      test(`full floor: ${CLIENT} ${route}${state} ${theme} ${size.width}px`, async ({ page }) => {
        const label = `${CLIENT} ${route}${state} ${theme} ${size.width}px`;
        const started = Date.now();
        await page.setViewportSize(size);
        await openPage(page, `${server.url}${route}`, theme);
        if (typeof entry !== "string") {
          const control = page.locator(entry.tap);
          await control.click();
          await expect
            .poll(() =>
              control.evaluate((el) =>
                el.tagName === "SUMMARY"
                  ? el.parentElement?.hasAttribute("open") === true
                  : el.getAttribute("aria-expanded") === "true",
              ),
            )
            .toBe(true);
        }
        const failures = await textFloor(page, label, started);
        const targets = await scanTargets(page);
        if (targets.exempt.length === 0) console.log(`${label}: exempt links inside prose: none`);
        for (const link of targets.exempt)
          console.log(`${label}: exempt link inside prose: ${link}`);
        for (const proxy of targets.proxies) console.log(`${label}: skipped form proxy: ${proxy}`);
        failures.push(
          ...targets.failures,
          ...(await scanContrastInSteps(page, typeof entry === "string" ? undefined : entry.scope)),
        );
        expect(failures, `${label} breaks the readability floor`).toEqual([]);
      });
    }
  }
}

const MANAGERS_ROUTE = `/${SEASON}/managers/`;
const INDEX_ROW = 'ul[aria-label="Index List"] > li';

for (const theme of THEMES) {
  test(`stage floor: ${CLIENT} ${MANAGERS_ROUTE} hover on row 2 ${theme} 1280px`, async ({
    page,
  }) => {
    const label = `${CLIENT} ${MANAGERS_ROUTE} stage ${theme} 1280px`;
    const started = Date.now();
    await page.setViewportSize(DESKTOP);
    await openPage(page, `${server.url}${MANAGERS_ROUTE}`, theme);
    const second = page.locator(`${INDEX_ROW}:nth-child(2)`);
    await second.hover();
    await expect(async () => {
      const name = (await second.locator(".ix-name").textContent())!;
      await expect(page.getByRole("region", { name: `Stage: ${name}` })).toBeVisible({
        timeout: 500,
      });
    }).toPass({ timeout: 5000 });
    const failures = await textFloor(page, label, started);
    failures.push(...(await scanTargets(page)).failures, ...(await scanContrast(page)));
    expect(failures, `${label} breaks the readability floor`).toEqual([]);
  });
}

test(`stage swap: ${CLIENT} ${MANAGERS_ROUTE} on a hover and a focus at 1280px`, async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await openPage(page, `${server.url}${MANAGERS_ROUTE}`, "dark");
  const stage = () => page.getByRole("region", { name: /^Stage: / });
  for (const [n, act] of [
    [5, "hover"],
    [6, "focus"],
  ] as const) {
    const row = page.locator(`${INDEX_ROW}:nth-child(${n})`);
    const head = row.locator("button[aria-expanded]");
    await (act === "hover" ? head.hover() : head.focus());
    const name = (await row.locator(".ix-name").textContent())!;
    await expect(stage()).toHaveAttribute("aria-label", `Stage: ${name}`);
    await expect(stage().locator('[data-hero-slot="title"]')).toHaveText(name);
  }
  const slots = await stage()
    .locator("[data-hero-slot]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("data-hero-slot")));
  expect(slots).toEqual(["eyebrow", "title", "meta", "feature", "stats", "action"]);
  const ledger = (await page.locator('ul[aria-label="Index List"]').boundingBox())!;
  const box = (await page.locator("[data-ix-stage]").boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(ledger.x + ledger.width);
  expect(
    await page.locator("[data-ix-stage]").evaluate((el) => getComputedStyle(el).position),
  ).toBe("sticky");
});

for (const width of [390, 768]) {
  test(`no stage: ${CLIENT} ${MANAGERS_ROUTE} shows the ledger alone at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}${MANAGERS_ROUTE}`, "dark");
    await expect(page.getByRole("list", { name: "Index List" })).toBeVisible();
    await expect(page.locator("[data-ix-stage]")).toBeHidden();
  });
}

const WORD_WIDTHS = [375, 768, 1280] as const;

for (const width of WORD_WIDTHS) {
  test(`no split word: ${CLIENT} ${LATEST_WEEK_ROUTE} ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}${LATEST_WEEK_ROUTE}`, "dark");
    expect(
      await scanWords(page),
      `${CLIENT} ${LATEST_WEEK_ROUTE} ${width}px splits a word`,
    ).toEqual([]);
  });
}

const LONG_TEAM_NAMES = [
  { width: 375, name: "Quarterbacks" },
  { width: 768, name: "Quarterbacking" },
  { width: 1280, name: "Quarterbacking" },
] as const;

function newestWeekOfEachEdition(): string[] {
  const newest = new Map<string, string>();
  for (const route of routes.filter((each) => /^\/\d{4}\/week-\d{2}\/$/.test(each))) {
    const file = join(OUT, route, "page.json");
    if (!existsSync(file)) continue;
    newest.set(JSON.parse(readFileSync(file, "utf8")).edition ?? "regular", route);
  }
  return [...newest.values()];
}

for (const route of newestWeekOfEachEdition())
  for (const { width, name } of LONG_TEAM_NAMES) {
    test(`no split team name: ${CLIENT} ${route} with teams named ${name}, ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await renameTeams(page, name);
      await openPage(page, `${server.url}${route}`, "dark");
      const shown = page.getByText(name, { exact: true }).filter({ visible: true });
      await expect(shown).not.toHaveCount(0);
      expect(await scanWords(page), `${CLIENT} ${route} ${width}px splits a word`).toEqual([]);
    });
  }

const railMark = (page: Page) =>
  page.locator('nav[aria-label="Chapters"] a[aria-current="location"]');

test(`chapter rail: ${CLIENT} ${LATEST_WEEK_ROUTE} marks Position leaders in view at 1280px`, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPage(page, `${server.url}${LATEST_WEEK_ROUTE}`, "dark");
  await page.evaluate(() => {
    const leaders = document.getElementById("leaders")!;
    const bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    window.scrollTo(0, window.scrollY + leaders.getBoundingClientRect().top - bar - 80);
  });
  await expect(railMark(page)).toHaveText("Position leaders");
});

test(`chapter rail: ${CLIENT} ${LATEST_WEEK_ROUTE} marks each chapter after a jump at 1280px`, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPage(page, `${server.url}${LATEST_WEEK_ROUTE}`, "dark");
  const links = page.locator('nav[aria-label="Chapters"] a');
  const labels = await links.allTextContents();
  for (const label of labels) {
    await links.filter({ hasText: label }).click();
    await expect(railMark(page)).toHaveText(label);
  }
});

for (const route of routes.filter((route) => !fullFloorRoutes.includes(route))) {
  test(`fast sweep: ${CLIENT} ${route} dark 390px`, async ({ page }) => {
    const label = `${CLIENT} ${route} dark 390px`;
    const started = Date.now();
    await page.setViewportSize(PHONE);
    await openPage(page, `${server.url}${route}`, "dark");
    expect(await textFloor(page, label, started), `${label} breaks the readability floor`).toEqual(
      [],
    );
  });
}

const bandRow = async (page: Page) => {
  const parts = [
    page.locator("header > div > a").first(),
    page.getByRole("button", { name: /theme/i }),
  ];
  const bar = page.getByRole("navigation", { name: "Site menu" });
  if (await bar.isVisible()) parts.push(bar);
  const boxes = await Promise.all(parts.map((part) => part.boundingBox()));
  const brand = boxes[0]!;
  return boxes.map(
    (box) =>
      box !== null &&
      Math.abs(box.y + box.height / 2 - (brand.y + brand.height / 2)) < brand.height / 2,
  );
};

for (const width of [768, 1024, 1280]) {
  const pills = width >= 1024;
  test(`the top band of ${CLIENT} is one row at ${width}px, with the ${pills ? "pill bar" : "menu button"}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}/rankings/`, "dark");
    const bar = page.getByRole("navigation", { name: "Site menu" });
    const menu = page.getByRole("button", { name: "Open the menu" });
    await expect(pills ? bar : menu).toBeVisible();
    await expect(pills ? menu : bar).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Bottom menu" })).toHaveCount(0);
    expect(await bandRow(page)).toEqual(pills ? [true, true, true] : [true, true]);
    if (pills) expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const targets = await scanTargets(page);
    expect([...targets.failures, ...(await scanScroll(page))]).toEqual([]);
  });
}

test(`the week chips of the Ladder of ${CLIENT} stay on one row at 375px`, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await openPage(page, `${server.url}/rankings/`, "dark");
  const group = page.getByRole("tablist", { name: "Week" });
  const chips = await group
    .getByRole("tab")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(chips.length).toBeGreaterThan(1);
  expect(new Set(chips).size).toBe(1);
  const chosen = await group.locator('[role="tab"][aria-selected="true"]').boundingBox();
  const box = await group.boundingBox();
  expect(chosen!.x).toBeGreaterThanOrEqual(box!.x);
  expect(chosen!.x + chosen!.width).toBeLessThanOrEqual(box!.x + box!.width);
  expect(await scanScroll(page)).toEqual([]);
});

const MIDSEASON_ROUTE = `/${SEASON}/midseason/`;
const hasReport = routes.includes(MIDSEASON_ROUTE);

const REPORT_WIDTHS = [375, 768, 1280] as const;

for (const theme of THEMES) {
  for (const width of REPORT_WIDTHS) {
    test(`midseason floor: ${CLIENT} ${MIDSEASON_ROUTE} ${theme} ${width}px`, async ({ page }) => {
      test.skip(!hasReport, `${CLIENT} builds no midseason report`);
      const label = `${CLIENT} ${MIDSEASON_ROUTE} ${theme} ${width}px`;
      await page.setViewportSize({ width, height: 900 });
      await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, theme);
      const failures = await textFloor(page, label, Date.now());
      failures.push(
        ...(await scanTargets(page)).failures,
        ...(await scanWords(page)),
        ...(await scanContrast(page)),
      );
      expect(failures, `${label} breaks the readability floor`).toEqual([]);
    });

    test(`midseason rail: ${CLIENT} ${MIDSEASON_ROUTE} jumps to Act III and stays at the top, ${theme} ${width}px`, async ({
      page,
    }) => {
      test.skip(!hasReport, `${CLIENT} builds no midseason report`);
      await page.setViewportSize({ width, height: 900 });
      await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, theme);
      const rail = page.getByRole("navigation", { name: "Chapters" });
      const railTop = (await rail.boundingBox())!.y;
      await page.evaluate(() => document.getElementById("the-moves")!.scrollIntoView());
      await rail.getByRole("link", { name: "What Comes Next" }).click();
      const box = await rail.boundingBox();
      const title = await page
        .getByRole("heading", { level: 2, name: "What Comes Next" })
        .boundingBox();
      expect(box!.y).toBe(railTop);
      expect(title!.y).toBeGreaterThanOrEqual(box!.y + box!.height);
      expect(title!.y).toBeLessThan(900 / 2);
    });
  }
}

for (const theme of THEMES) {
  for (const width of REPORT_WIDTHS) {
    test(`midseason takeover: ${CLIENT} / ${theme} ${width}px`, async ({ page }) => {
      test.skip(!hasReport, `${CLIENT} builds no midseason report`);
      const label = `${CLIENT} / takeover ${theme} ${width}px`;
      await page.setViewportSize({ width, height: 900 });
      await openPage(page, `${server.url}/`, theme);
      const takeover = page.getByRole("region", { name: `${SEASON} Midseason Report` });
      test.skip((await takeover.count()) === 0, `${CLIENT} is past the takeover end week`);
      const failures = await textFloor(page, label, Date.now());
      failures.push(
        ...(await scanTargets(page)).failures,
        ...(await scanWords(page)),
        ...(await scanContrast(page)),
      );
      expect(failures, `${label} breaks the readability floor`).toEqual([]);
    });
  }
}

for (const width of REPORT_WIDTHS) {
  test(`midseason swap rows: ${CLIENT} ${MIDSEASON_ROUTE} text rows and no All-play, ${width}px`, async ({
    page,
  }) => {
    test.skip(!hasReport, `${CLIENT} builds no midseason report`);
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
    const swap = page.getByRole("list", { name: "Schedule swap" });
    await expect(swap.getByRole("listitem")).not.toHaveCount(0);
    await expect(swap.locator("table, svg, [role=meter], [role=progressbar]")).toHaveCount(0);
    await expect(page.getByRole("table", { name: "Schedule swap" })).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toMatch(/all-play/i);
  });
}

test(`midseason tables: ${CLIENT} ${MIDSEASON_ROUTE} fit their cards or scroll with the team column fixed, 375px`, async ({
  page,
}) => {
  test.skip(!hasReport, `${CLIENT} builds no midseason report`);
  await page.setViewportSize({ width: 375, height: 900 });
  await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
  const failures = await page.locator("main table").evaluateAll((tables) =>
    tables
      .filter((table) => table.getClientRects().length > 0)
      .flatMap((table) => {
        const name = table.getAttribute("aria-label") ?? table.closest("[id]")?.id ?? "a table";
        const card = table.parentElement!;
        if (table.getBoundingClientRect().width <= card.clientWidth + 1) return [];
        if (!["auto", "scroll"].includes(getComputedStyle(card).overflowX))
          return [`${name} runs past its card`];
        const first = table.querySelector("tbody tr > :first-child")!;
        const before = first.getBoundingClientRect().left;
        card.scrollLeft = card.scrollWidth;
        const after = first.getBoundingClientRect().left;
        card.scrollLeft = 0;
        return Math.abs(after - before) > 1 ? [`${name} scrolls its team column out of view`] : [];
      }),
  );
  expect(failures).toEqual([]);
  expect(await scanScroll(page)).toEqual([]);
});

test(`midseason top 10: ${CLIENT} ${MIDSEASON_ROUTE} opens on RB at 375px`, async ({ page }) => {
  test.skip(!hasReport, `${CLIENT} builds no midseason report`);
  await page.setViewportSize({ width: 375, height: 900 });
  await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
  const chapter = page.locator("#top10");
  await expect(chapter.getByRole("tab", { name: "RB" })).toHaveAttribute("aria-selected", "true");
  await expect(chapter.getByRole("list")).toHaveCount(1);
  await expect(chapter.getByRole("list", { name: "RB top 10" })).toBeVisible();
});

test(`midseason top 10 tabs: ${CLIENT} ${MIDSEASON_ROUTE} the position switch is a tablist at 375px`, async ({
  page,
}) => {
  test.skip(!hasReport, `${CLIENT} builds no midseason report`);
  await page.setViewportSize({ width: 375, height: 900 });
  await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
  const list = page.locator("#top10").getByRole("tablist", { name: "Position" });
  const tabs = list.getByRole("tab");
  const names = await tabs.allTextContents();
  console.log(`midseason top 10 tabs: ${CLIENT}: tablist "Position" with tabs ${names.join(", ")}`);
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(
    page.locator("#top10").getByRole("list", { name: `${names[1]} top 10` }),
  ).toBeVisible();
});

for (const width of REPORT_WIDTHS) {
  test(`sim odds: ${CLIENT} ${MIDSEASON_ROUTE} below the replay at full width, ${width}px`, async ({
    page,
  }) => {
    test.skip(!hasReport, `${CLIENT} builds no midseason report`);
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
    const stage = page.getByRole("region", { name: "The replay" });
    test.skip((await stage.count()) === 0, `${CLIENT} publishes no sim file`);
    const box = (await stage.boundingBox())!;
    const odds = (await page.getByRole("table", { name: /^The Odds of All/ }).boundingBox())!;
    expect(odds.y).toBeGreaterThanOrEqual(box.y + box.height);
    const column = (await stage.evaluate((el) => el.parentElement!.getBoundingClientRect().width))!;
    expect(box.width).toBeCloseTo(column, 0);
  });
}

const bracketText = (page: Page) =>
  page.locator('ol[aria-label="Bracket"] [data-team-name], ol[aria-label="Bracket"] [data-score]');

for (const width of REPORT_WIDTHS) {
  test(`sim bracket: ${CLIENT} ${MIDSEASON_ROUTE} shows full team names and no chip on a card, ${width}px`, async ({
    page,
  }) => {
    test.skip(!hasReport, `${CLIENT} builds no midseason report`);
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
    const stage = page.getByRole("region", { name: "The replay" });
    test.skip((await stage.count()) === 0, `${CLIENT} publishes no sim file`);
    await page.getByRole("button", { name: "Sim the season" }).click();
    await expect(stage.getByRole("status")).toHaveText("Round 1 results", { timeout: 30_000 });
    const chips = await stage
      .locator("[data-departed]")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(chips.length).toBeGreaterThan(0);
    const texts = await bracketText(page).evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().toJSON()),
    );
    const overlaps = chips.flatMap((chip) =>
      texts.filter(
        (text) =>
          chip.left < text.right &&
          text.left < chip.right &&
          chip.top < text.bottom &&
          text.top < chip.bottom,
      ),
    );
    expect(overlaps, `a waiting chip covers a name or a score at ${width}px`).toEqual([]);
    await page.getByRole("button", { name: "Skip to the end" }).click();
    const cut = await stage
      .locator("[data-team-name]")
      .evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      );
    expect(cut, `the bracket cuts a team name at ${width}px`).toEqual([]);
  });
}

function firstReplayWeek(): string {
  const path = join(OUT, SEASON, "sim.json");
  if (!existsSync(path)) return "no sim file";
  const { weeks, bracket_weeks } = JSON.parse(readFileSync(path, "utf8")) as {
    weeks: number[];
    bracket_weeks: number[];
  };
  return `Week ${weeks.find((week) => !bracket_weeks.includes(week))} final`;
}

for (const width of [375, 1280]) {
  test(`sim replay: ${CLIENT} ${MIDSEASON_ROUTE} plays a run and skips to the champion and the bracket at ${width}px`, async ({
    page,
  }) => {
    test.skip(!hasReport, `${CLIENT} builds no midseason report`);
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, `${server.url}${MIDSEASON_ROUTE}`, "dark");
    const stage = page.getByRole("region", { name: "The replay" });
    test.skip((await stage.count()) === 0, `${CLIENT} publishes no sim file`);
    await page.getByRole("button", { name: "Sim the season" }).click();
    await expect(stage.getByRole("group", { name: firstReplayWeek() })).toBeVisible();
    await page.getByRole("button", { name: "Skip to the end" }).click();
    const card = stage.getByRole("group", { name: "Champion of This Run" });
    await expect(card).toContainText(/Wins the title in [\d.]+% of all [\d,]+ runs/);
    expect(await scanScroll(page)).toEqual([]);
    const rounds = stage.getByRole("list", { name: "Bracket" }).getByRole("listitem");
    await expect(rounds).toHaveCount(3);
    for (const round of await rounds.all()) await expect(round).toBeVisible();
    const cardBox = (await card.boundingBox())!;
    const bracketBox = (await stage.getByRole("list", { name: "Bracket" }).boundingBox())!;
    expect(
      bracketBox.y,
      `the champion card covers the bracket at ${width}px`,
    ).toBeGreaterThanOrEqual(cardBox.y + cardBox.height);
    const stageBox = (await stage.boundingBox())!;
    expect(bracketBox.y + bracketBox.height).toBeLessThanOrEqual(stageBox.y + stageBox.height);
    const trophy = (await card.locator("[data-trophy]").boundingBox())!;
    const avatar = (await card.locator("[data-avatar]").boundingBox())!;
    expect(trophy.x + trophy.width / 2).toBeCloseTo(avatar.x + avatar.width / 2, 0);
    expect(trophy.y + trophy.height).toBeLessThanOrEqual(avatar.y + 1);
  });
}

test("the home page shows no egg banner", async ({ page }) => {
  await openPage(page, `${server.url}/`, "dark");
  await expect(page.getByRole("region", { name: "Egg drop" })).toHaveCount(0);
  await expect(page.locator('a[href*="egg"]')).toHaveCount(0);
});

test("the old egg board path shows the same 404 page as a path that no page has", async ({
  page,
}) => {
  const missing = await page.goto(`${server.url}/no-such-page/`);
  expect(missing?.status()).toBe(404);
  const missingText = await page.locator("body").innerText();
  const response = await page.goto(`${server.url}/eggs/`);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  expect(await page.locator("body").innerText()).toBe(missingText);
});
