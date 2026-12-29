import { defineConfig, devices } from "@playwright/test";
import { shardOfEnv } from "./scripts/playwright-shard.mjs";

const FLOOR_SPECS = [
  "floor.spec.ts",
  "scene.spec.ts",
  "manager-scene.spec.ts",
  "page-scenes.spec.ts",
  "front-door*.spec.ts",
  "analyzer-stage.spec.ts",
  "menu-sheet.spec.ts",
  "deadline-banner.spec.ts",
  "playoff-week.spec.ts",
  "playoff-week-chromium.spec.ts",
  "wrapped-tap.spec.ts",
  "wrapped-fit.spec.ts",
  "wrapped-home.spec.ts",
  "wrapped-home-chromium.spec.ts",
];

const REFUSE_OUTSIDE_HOSTS = { server: "http://127.0.0.1:9", bypass: "127.0.0.1,localhost" };

export default defineConfig({
  testDir: "e2e",
  workers: process.env.CI ? 4 : 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  shard: shardOfEnv(process.env.PLAYWRIGHT_SHARD),
  reporter: [["list"], ["./scripts/playwright-shard-reporter.mjs"]],
  use: {
    ...devices["Desktop Chrome"],
    proxy: REFUSE_OUTSIDE_HOSTS,
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "rules",
      testMatch: [
        "floor-rules.spec.ts",
        "evidence-rules.spec.ts",
        "smoke-rules.spec.ts",
        "local-api-rules.spec.ts",
        "verify-rules.spec.ts",
        "property-run-rules.spec.ts",
      ],
    },
    {
      name: "floor",
      testMatch: FLOOR_SPECS,
      grepInvert: /@timing/,
    },
    {
      name: "floor-timing",
      testMatch: FLOOR_SPECS,
      grep: /@timing/,
      fullyParallel: true,
      workers: 1,
    },
    {
      name: "grade-bar",
      testMatch: ["grade-bar.spec.ts", "finder-ledger.spec.ts", "trade-block.spec.ts"],
    },
    { name: "trades-closed", testMatch: "trades-closed.spec.ts" },
    { name: "open-card", testMatch: "open-card.spec.ts", use: { reducedMotion: "no-preference" } },
  ],
});
