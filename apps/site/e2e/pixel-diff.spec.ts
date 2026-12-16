/**
 * The pixel diff of each route and each open state of the static export at PIXEL_URL, at 390x660 WebKit, 810x980, 1080x740, and 1280x800.
 * Run it with make pixel-diff, which writes the base shots from main and then compares the export of the work tree against them.
 */
import { type Page, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rawTeams } from "../src/fixtures/raw-teams";
import { clientValues } from "../src/generated/client-values";
import { skipAnnouncements } from "./announcement";
import { skipTour } from "./tour";

// scripts/pixel-diff.mjs serves one export at this URL for each pass.
const URL = process.env.PIXEL_URL ?? "";

// scripts/pixel-diff.mjs gives the BUILD_NOW of both builds. The front door greets by the hour of the browser clock, and the
// deadline banner reads it too, so each shot pins the browser clock to it. A run that crosses midnight then shoots one greeting.
const BUILD_NOW = process.env.BUILD_NOW ?? "";

// The week of the acceptance tests of ui-sdk-everywhere, and the manager page with the longest team name of cpc.
const WEEK = "/2026/week-12/";
const MANAGER = "/2026/managers/7/";

// The desktop tier starts at 64rem, and from there the pill bar takes the place of the menu sheet and its button.
const DESKTOP_WIDTH = 1024;

/*
 * The routes, with /2026/sim/ only while The Race is on. Each route gets a full-page shot, except /. The front door opens the fixed team sheet on a first visit,
 * and a full-page shot of a page taller than the viewport resizes the viewport and moves that sheet (decision 04).
 */
const ROUTES: { route: string; fullPage: boolean }[] = [
  { route: "/", fullPage: false },
  { route: WEEK, fullPage: true },
  { route: "/rankings/", fullPage: true },
  { route: "/2026/managers/", fullPage: true },
  { route: MANAGER, fullPage: true },
  { route: "/analyze/", fullPage: true },
  { route: "/2026/midseason/", fullPage: true },
  ...(clientValues.simPage ? [{ route: "/2026/sim/", fullPage: true }] : []),
  // No page has this path, so the server gives 404.html, as the Worker does.
  { route: "/404-pixel-diff/", fullPage: true },
];

/* An open state: the route, the taps that open the part, and whether only the phone and tablet tiers show the part. */
type OpenState = {
  name: string;
  route: string;
  belowDesktop?: boolean;
  // The front door states start as a manager with a kept team, no kept passphrase, and the Tour and each Announcement seen.
  keptTeam?: boolean;
  // The API calls that the state needs, answered from recorded data before the page loads.
  api?: (page: Page) => Promise<void>;
  open: (page: Page) => Promise<void>;
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST",
};

/*
 * Trade T of analyzer-stage.spec.ts in cpc: Bo Girds gives Kenneth Walker III to Teehee for Tee Higgins and Bhayshul Tuten.
 * The teams route answers with the week 10 rosters, and the grade answers with the real grade of that trade, recorded
 * once from the local API. So the sides show with no live Claude call, the same on each run.
 */
const TRADE_QUERY = "?team=6&with=12&give=8151&get=6801,12490";
async function answerTrade(page: Page) {
  const teams = JSON.stringify({ teams: rawTeams("cpc", "week-10") });
  const grade = readFileSync(
    join(process.cwd(), "e2e", "fixtures", "analyze-trade-t.json"),
    "utf8",
  );
  await page.route(
    (url) => /\/(teams|analyze)$/.test(url.pathname),
    (route) => {
      if (route.request().method() === "OPTIONS")
        return route.fulfill({ status: 204, headers: CORS });
      const body = new globalThis.URL(route.request().url()).pathname.endsWith("/teams")
        ? teams
        : grade;
      return route.fulfill({ status: 200, headers: CORS, contentType: "application/json", body });
    },
  );
  await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "test"));
}

async function openMenu(page: Page) {
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(page.locator("[data-menu-sheet]:not([data-slot='drawer-backdrop'])")).toBeVisible();
}

async function openMore(page: Page) {
  const more = page
    .getByRole("group", { name: "Suggestions" })
    .getByRole("button", { name: "More" });
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "true");
}

/*
 * The open states of AT-2 that hold still on two runs of one commit. Each gets a viewport shot. The second side tab of
 * the analyzer shows the recorded grade of trade T.
 */
const OPEN_STATES: OpenState[] = [
  { name: "menu-sheet", route: "/rankings/", belowDesktop: true, open: openMenu },
  {
    name: "past-weeks",
    route: "/rankings/",
    belowDesktop: true,
    open: async (page) => {
      await openMenu(page);
      const past = page.getByRole("button", { name: "Past weeks" });
      await past.click();
      await expect(past).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    name: "grade-popover",
    route: MANAGER,
    open: async (page) => {
      const grade = page.getByRole("button", { name: /how the grade reads/ }).first();
      await grade.scrollIntoViewIfNeeded();
      await grade.click();
      await expect(grade).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    name: "second-side-tab",
    route: `/analyze/${TRADE_QUERY}`,
    api: answerTrade,
    open: async (page) => {
      await page.getByRole("button", { name: "Grade the Trade" }).click();
      const second = page.getByRole("tablist", { name: "The sides" }).getByRole("tab").nth(1);
      await second.scrollIntoViewIfNeeded();
      await second.click();
      await expect(second).toHaveAttribute("aria-selected", "true");
    },
  },
  // The "More" panel of the Suggestions is one of the disclosures of ticket 10.
  { name: "disclosure", route: "/", keptTeam: true, open: openMore },
  {
    // The Open card of game 3 of the week, as the floor opens it.
    name: "open-card",
    route: WEEK,
    open: async (page) => {
      const head = page.locator('button[aria-controls="recap-3"]:not([aria-label])');
      await head.scrollIntoViewIfNeeded();
      await head.click();
      await expect(head).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    name: "team-sheet",
    route: "/",
    keptTeam: true,
    open: async (page) => {
      await page.getByRole("button", { name: /Change the team/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    // A weekly Topic from "More" needs no API, and the first action with no kept passphrase opens the passphrase sheet.
    name: "passphrase-sheet",
    route: "/",
    keptTeam: true,
    open: async (page) => {
      await openMore(page);
      await page.getByRole("list", { name: "All Topics" }).getByRole("button").first().click();
      await expect(
        page.getByRole("dialog", { name: "What is the league passphrase?" }),
      ).toBeVisible();
    },
  },
];

/* The name of a shot file for a route, such as "route-2026-week-12" or "route-home". */
const shotName = (route: string) =>
  `route-${route.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home"}.png`;

/*
 * Wait until the page holds still: no request in flight, each font loaded, and each image loaded or failed.
 * A lazy image below the fold starts to load only when it nears the viewport, so a full-page shot scrolls down first.
 * A viewport shot shows no image below the fold, so it skips a lazy image that has not started, which never ends.
 * A request to another host aborts, so a headshot of a CDN ends as a failed image, the same on each run.
 * Each image waits for its decode too, because WebKit can paint an image that is still in decode with another scale filter.
 */
async function settle(page: Page, { scroll = false } = {}) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async (scrollDown) => {
    await document.fonts.ready;
    if (scrollDown) {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
        window.scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 50));
      }
      window.scrollTo(0, 0);
    }
    await Promise.all(
      Array.from(document.images, (img) =>
        img.complete || (!scrollDown && img.loading === "lazy")
          ? undefined
          : new Promise((done) => {
              img.addEventListener("load", done, { once: true });
              img.addEventListener("error", done, { once: true });
            }),
      ),
    );
    // A failed image rejects its decode, and a lazy image that has not started holds its decode until it loads.
    await Promise.all(
      Array.from(document.images, (img) =>
        img.complete && img.naturalWidth > 0 ? img.decode().catch(() => undefined) : undefined,
      ),
    );
  }, scroll);
  await page.waitForLoadState("networkidle");
}

/*
 * The release of the held aborts of the page of the running test. A worker runs one test at a time, so one slot holds it.
 * A headshot swaps to the default image in a React onError. An image that fails before hydration fires no onError and
 * shows a broken image, and one that fails after hydration shows the default image. So each abort waits for hydration,
 * and each failed image ends as the default image that a reader sees, on each run and on both exports.
 */
let releaseAborts = () => {};

/* Opens the route, waits until React hydrates each image of another host, and then lets the held aborts go. */
async function visit(page: Page, route: string) {
  // The load event waits for each held image, so the visit waits only for the DOM.
  await page.goto(`${URL}${route}`, { waitUntil: "domcontentloaded" });
  // React puts its props on each node that it hydrates, under a key that starts with __reactProps.
  await page.waitForFunction(() =>
    Array.from(document.images)
      .filter((img) => !img.src.startsWith(location.origin))
      .every((img) => Object.keys(img).some((key) => key.startsWith("__reactProps"))),
  );
  releaseAborts();
}

test.beforeEach(async ({ page }) => {
  test.skip(!URL, "Run it with make pixel-diff.");
  // The clock stays at BUILD_NOW, and each timer still runs.
  await page.clock.setFixedTime(new Date(BUILD_NOW));
  const hydrated = new Promise<void>((done) => (releaseAborts = done));
  // A request to another host, such as the live API or a headshot of a CDN, can answer in another way on each run.
  await page.route(
    (url) => url.hostname !== "127.0.0.1" && url.hostname !== "localhost",
    async (route) => {
      await hydrated;
      await route.abort();
    },
  );
});

for (const { route, fullPage } of ROUTES) {
  test(`route ${route}`, async ({ page }) => {
    await visit(page, route);
    await settle(page, { scroll: fullPage });
    await expect(page).toHaveScreenshot(shotName(route), { fullPage });
  });
}

for (const state of OPEN_STATES) {
  test(`open state ${state.name}`, async ({ page, viewport }) => {
    test.skip(
      !!state.belowDesktop && (viewport?.width ?? 0) >= DESKTOP_WIDTH,
      "The desktop tier hides the menu sheet.",
    );
    if (state.keptTeam) {
      await skipTour(page);
      await skipAnnouncements(page);
      await page.addInitScript(() => {
        localStorage.setItem("cpc.your-team", "1");
        localStorage.removeItem("cpc.passphrase");
      });
    }
    await state.api?.(page);
    await visit(page, state.route);
    await settle(page);
    await state.open(page);
    await settle(page);
    await expect(page).toHaveScreenshot(`open-${state.name}.png`);
  });
}
