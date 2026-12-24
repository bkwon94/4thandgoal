import { type Page, expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { samplesWhenStill, startSamples } from "./door-motion";
import { serveDir } from "./serve";
import { settledTeamPicker } from "./team-picker";
import { skipTour } from "./tour";

test.beforeEach(({ page }) => skipTour(page));

const OUT = join(process.cwd(), "out");
const DOOR = existsSync(join(OUT, "ask", "index.html")) ? "/ask/" : "/";

const KEPT = readFileSync(
  join(process.cwd(), "src", "fixtures", "personal-answer", "weak-spots-kept.sse"),
  "utf8",
);

const STORE_MS = 150;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "POST",
};

let server: { url: string; close: () => Promise<void> };
test.beforeAll(async () => {
  server = await serveDir(OUT);
});
test.afterAll(async () => {
  await server.close();
});

async function openDoorWithWeakSpots(page: Page, { kept }: { kept: boolean }) {
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.abort(),
  );
  await page.route("**/clients/**", () => {});
  await page.route("**/clients/*/suggestions", (route) =>
    route.fulfill({
      status: route.request().method() === "OPTIONS" ? 204 : 200,
      headers: CORS,
      contentType: "application/json",
      body: JSON.stringify({ facts: { weak_spots: "QB ranks 7th of 12" }, urgent: ["weak_spots"] }),
    }),
  );
  await page.route("**/clients/*/personal", async (route) => {
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers: CORS });
    if (!kept) return;
    await new Promise((done) => setTimeout(done, STORE_MS));
    await route.fulfill({
      status: 200,
      headers: {
        ...CORS,
        "access-control-expose-headers": "*",
        "x-vercel-ai-ui-message-stream": "v1",
      },
      contentType: "text/event-stream",
      body: KEPT,
    });
  });
  await page.addInitScript(() => localStorage.setItem("cpc.passphrase", "test"));
  await page.goto(`${server.url}${DOOR}`);
  await (await settledTeamPicker(page)).getByRole("radio").first().click();
}

const weakSpotsChip = (page: Page) =>
  page.getByRole("group", { name: "Suggestions" }).getByRole("button", { name: /^Weak spots:/ });

async function openWeakSpots(page: Page) {
  await weakSpotsChip(page).click();
  await expect(page.getByRole("button", { name: "Open Weak spots", exact: true })).toBeVisible();
  await weakSpotsChip(page).click();
}

test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "no-preference" });

test("a tap on a personal Topic whose Answer is kept shows no step line on any frame (AT-8, ticket 49)", async ({
  page,
}) => {
  await openDoorWithWeakSpots(page, { kept: true });
  await expect(weakSpotsChip(page)).toBeVisible();
  await startSamples(page, () => {
    const article = document.querySelector(
      "section[aria-label='Thread'] article[aria-label='Weak spots']",
    );
    if (!article) return null;
    const lines = [...article.querySelectorAll("ol[aria-label='Steps'] li")].map(
      (item) => item.textContent ?? "",
    );
    return { lines, checked: (article.textContent ?? "").includes("Checked") };
  });
  await openWeakSpots(page);
  const frames = (
    await samplesWhenStill<{ lines: string[]; checked: boolean } | null>(page, 30)
  ).filter((frame) => frame !== null);
  expect(frames.at(-1)?.checked, "the kept Answer ends checked").toBe(true);
  const withSteps = frames.filter((frame) => frame.lines.length > 0);
  expect(withSteps, `frames with a step line: ${JSON.stringify(withSteps.slice(0, 3))}`).toEqual(
    [],
  );
});

test("a fresh Answer of a personal Topic still waits on the live first line with the braille spinner (AT-65)", async ({
  page,
}) => {
  await openDoorWithWeakSpots(page, { kept: false });
  await openWeakSpots(page);
  const step = page
    .getByRole("article", { name: "Weak spots" })
    .getByRole("list", { name: "Steps" })
    .getByRole("listitem")
    .first();
  await expect(step).toHaveText(/Reading the league…/);
  await expect(step).toHaveAttribute("data-state", "live");
  await expect(step.locator("[data-mark]")).toHaveText(/^[⠀-⣿]$/);
});

for (const width of [375, 768, 1280]) {
  test(`the chat wait shows no mesh and no stage line, ${width}px (AT-24)`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await openDoorWithWeakSpots(page, { kept: false });
    await openWeakSpots(page);
    const step = page
      .getByRole("article", { name: "Weak spots" })
      .getByRole("list", { name: "Steps" })
      .getByRole("listitem")
      .first();
    await expect(step).toHaveAttribute("data-state", "live");
    await page.screenshot({ path: info.outputPath(`chat-wait-${width}.png`) });
    expect(
      await page.locator("canvas[data-hero-mesh]").count(),
      "a mesh shows in the chat wait",
    ).toBe(0);
    expect(await page.locator(".t-think").count(), "a stage line shows in the chat wait").toBe(0);
  });
}
