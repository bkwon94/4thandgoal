import { type Page, expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rawTeams } from "../src/fixtures/raw-teams";
import { clientValues } from "../src/generated/client-values";
import { skipAnnouncements } from "./announcement";
import { skipTour } from "./tour";

const URL = process.env.PIXEL_URL ?? "";

const BUILD_NOW = process.env.BUILD_NOW ?? "";

const WEEK = "/2026/week-12/";
const MANAGER = "/2026/managers/7/";

const DESKTOP_WIDTH = 1024;

// WARNING: A Playwright full-page shot of a tall page resizes the viewport, which moves the fixed team sheet of the front door.
const ROUTES: { route: string; fullPage: boolean }[] = [
  { route: "/", fullPage: false },
  { route: WEEK, fullPage: true },
  { route: "/rankings/", fullPage: true },
  { route: "/2026/managers/", fullPage: true },
  { route: MANAGER, fullPage: true },
  { route: "/analyze/", fullPage: true },
  { route: "/2026/midseason/", fullPage: true },
  ...(clientValues.simPage ? [{ route: "/2026/sim/", fullPage: true }] : []),
  { route: "/404-pixel-diff/", fullPage: true },
];

type OpenState = {
  name: string;
  route: string;
  belowDesktop?: boolean;
  keptTeam?: boolean;
  api?: (page: Page) => Promise<void>;
  open: (page: Page) => Promise<void>;
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST",
};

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
  { name: "disclosure", route: "/", keptTeam: true, open: openMore },
  {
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

const shotName = (route: string) =>
  `route-${route.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home"}.png`;

// WARNING: WebKit can paint an image still in decode with another scale filter, so each image waits for its decode.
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
    await Promise.all(
      Array.from(document.images, (img) =>
        img.complete && img.naturalWidth > 0 ? img.decode().catch(() => undefined) : undefined,
      ),
    );
  }, scroll);
  await page.waitForLoadState("networkidle");
}

// WARNING: React fires no onError for an image that fails before hydration, so the aborts wait for __reactProps on each image.
let releaseAborts = () => {};

async function visit(page: Page, route: string) {
  await page.goto(`${URL}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() =>
    Array.from(document.images)
      .filter((img) => !img.src.startsWith(location.origin))
      .every((img) => Object.keys(img).some((key) => key.startsWith("__reactProps"))),
  );
  releaseAborts();
}

test.beforeEach(async ({ page }) => {
  test.skip(!URL, "Run it with make pixel-diff.");
  await page.clock.setFixedTime(new Date(BUILD_NOW));
  const hydrated = new Promise<void>((done) => (releaseAborts = done));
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
