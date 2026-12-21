import { DARK_CLASS, THEME_KEY } from "@cpc/design/lib/theme";
import { midseasonSchema } from "@cpc/midseason/schema/midseason";
import { rankingsSchema } from "@cpc/rankings/schema/rankings";
import { expect, test, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { clientValues } from "../src/generated/client-values";
import { serveDir } from "./serve";

const OUT = join(process.cwd(), "out");
const CLIENT = process.env.CLIENT ?? "cpc";
const CANVAS = "canvas[data-hero-scene]";
const PHONE = { width: 375, height: 812 };

if (!existsSync(OUT))
  throw new Error(`${OUT} does not exist. Run CLIENT=${CLIENT} pnpm build first.`);

const SEASON = String(clientValues.season);

function published<T>(name: string, parse: (json: unknown) => T): T | null {
  const path = join(OUT, SEASON, name);
  return existsSync(path) ? parse(JSON.parse(readFileSync(path, "utf8"))) : null;
}

const RANKINGS = published("rankings.json", (json) => rankingsSchema.parse(json));
const RANK_ONE = RANKINGS?.weeks.at(-1)?.rows[0];
const MANAGERS = existsSync(join(OUT, SEASON, "managers.json"));
const DOOR = existsSync(join(OUT, "ask", "index.html")) ? "/ask/" : "/";

const MIDSEASON = published("midseason.json", (json) => midseasonSchema.parse(json));

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

async function open(page: Page, route: string): Promise<void> {
  await page.addInitScript(([key]) => localStorage.setItem(key, "dark"), [THEME_KEY] as const);
  await page.addInitScript(() => {
    const states: { state: string; at: number }[] = [];
    (window as unknown as { sceneStates: typeof states }).sceneStates = states;
    new MutationObserver((changes) => {
      for (const change of changes) {
        const state = (change.target as HTMLElement).dataset.sceneState;
        if (state && states.at(-1)?.state !== state) states.push({ state, at: performance.now() });
      }
    }).observe(document, { subtree: true, attributeFilter: ["data-scene-state"] });
  });
  await page.goto(server.url + route);
  await expect(page.locator("html")).toHaveClass(new RegExp(`(^|\\s)${DARK_CLASS}(\\s|$)`));
}

const statesOf = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { sceneStates: { state: string; at: number }[] }).sceneStates,
  );

const framesAt = (page: Page, times: number[]) =>
  page.locator(CANVAS).evaluate(
    (canvas: HTMLCanvasElement, times) =>
      Promise.all(
        times.map(
          (time) =>
            new Promise<string>((done) => {
              setTimeout(() => done(canvas.toDataURL()), time - performance.now());
            }),
        ),
      ),
    times,
  );

async function expectStatic(page: Page, name: string): Promise<void> {
  const hero = page.locator(`section[aria-label="${name}"]`);
  await expect(hero).toHaveCount(1);
  await expect(hero.locator("[data-hero-art='texture']")).toHaveCount(1);
  await expect(hero.locator("[data-hero-art='bracket']")).toHaveCount(4);
  await expect(hero.locator(CANVAS)).toHaveCount(0);
  console.log(
    `${CLIENT}: the hero "${name}" is static, with ${await page.locator(CANVAS).count()} scene canvases on the page`,
  );
}

test.describe(`the static heroes of ${CLIENT}`, () => {
  test.use({ viewport: PHONE });

  test("the rankings page has no scene, and its hero is static (AT-35, AT-44)", async ({
    page,
  }) => {
    await open(page, "/rankings/");
    await expectStatic(page, "Rank 1");
    await expect(page.locator(CANVAS)).toHaveCount(0);
  });

  test("the report has no scene, and its opener is static (AT-35, AT-44)", async ({ page }) => {
    test.skip(!MIDSEASON, `${CLIENT} has no midseason report`);
    await open(page, `/${SEASON}/midseason/`);
    await expectStatic(page, MIDSEASON!.opener.title);
    await expect(page.locator(CANVAS)).toHaveCount(0);
  });

  test("the Front page has no scene under the takeover, and one in the Matchup hero without it (AT-35, AT-44)", async ({
    page,
  }) => {
    test.skip(DOOR === "/", "the front door is at /, so the build has no Front page");
    await open(page, "/");
    const takeover = page.getByRole("region", { name: `${SEASON} Midseason Report`, exact: true });
    if ((await takeover.count()) > 0) {
      await expectStatic(page, `${SEASON} Midseason Report`);
      await expect(page.locator(CANVAS)).toHaveCount(0);
    } else {
      await expect(page.locator(CANVAS)).toHaveCount(1);
      await expect(
        page.getByRole("region", { name: "Matchup of the Week" }).locator(CANVAS),
      ).toHaveCount(1);
      await expect(page.locator(CANVAS)).toHaveAttribute("data-scene-state", "rest");
    }
  });

  test("the front door has no hero and no scene (AT-50 of front-door)", async ({ page }) => {
    await open(page, DOOR);
    await expect(page.getByRole("dialog", { name: "Which team is yours?" })).toBeVisible();
    await expect(page.locator("[data-hero-slot]")).toHaveCount(0);
    await expect(page.locator(CANVAS)).toHaveCount(0);
  });

  test("the analyzer has no scene before a grade, and its title hero is static (AT-35, AT-44)", async ({
    page,
  }) => {
    await open(page, "/analyze/");
    await expectStatic(page, "Trade Analyzer");
    await expect(page.locator(CANVAS)).toHaveCount(0);
  });
});

test.describe(`the hero of the rankings page of ${CLIENT}`, () => {
  test.use({ viewport: PHONE });

  test("opens the manager page of the rank-1 team on a tap of Manager page (AT-45)", async ({
    page,
  }) => {
    test.skip(!RANK_ONE || !MANAGERS, `${CLIENT} has no rankings week or no managers file`);
    await open(page, "/rankings/");
    const link = page
      .getByRole("region", { name: "Rank 1" })
      .locator("[data-hero-slot='action']")
      .getByRole("link", { name: "Manager page" });
    const box = (await link.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await link.click();
    await page.waitForURL(`**/${SEASON}/managers/${RANK_ONE!.roster_id}/`);
    console.log(`${CLIENT}: the link of ${RANK_ONE!.name} opened ${new URL(page.url()).pathname}`);
  });
});

test.describe(`the 404 scene of ${CLIENT}, with motion`, () => {
  test.use({ reducedMotion: "no-preference", viewport: PHONE });

  test("drifts, so the frames at 2 s and 6 s differ, and never settles (AT-23)", async ({
    page,
  }) => {
    await open(page, "/no-such-page/");
    await expect(page.getByRole("region", { name: "Page not found" }).locator(CANVAS)).toHaveCount(
      1,
    );
    await expect(page.locator(CANVAS)).toHaveAttribute("data-scene-state", "drift");
    const entry = (await statesOf(page)).find((change) => change.state === "drift")!.at;
    const [early, late] = await framesAt(page, [entry + 2000, entry + 6000]);
    expect(late).not.toBe(early);
    expect(
      (await statesOf(page)).map((change) => change.state).filter((state) => state !== "idle"),
    ).toEqual(["drift"]);
    expect(await page.locator(CANVAS).getAttribute("data-scene-state")).toBe("drift");
    await expect(page.locator(CANVAS)).toHaveAttribute("data-scene-label", "");
  });
});
