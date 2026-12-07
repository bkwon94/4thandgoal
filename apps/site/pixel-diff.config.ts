/**
 * Playwright config of the pixel diff: the shot settings of decision 04 of ui-sdk-everywhere and one project per viewport.
 * Run it with make pixel-diff. scripts/pixel-diff.mjs sets PIXEL_URL and PIXEL_DIR, and CI does not run it.
 */
import { defineConfig, devices } from "@playwright/test";
import { join } from "node:path";

// The folder of the run, outside the repo, so the base shots are never committed.
const DIR = process.env.PIXEL_DIR ?? join(process.cwd(), "test-results", "pixel-diff");

export default defineConfig({
  testDir: "e2e",
  testMatch: "pixel-diff.spec.ts",
  // A local run keeps two workers, because agents run the checks in many worktrees at once.
  workers: 2,
  fullyParallel: true,
  outputDir: join(DIR, "results"),
  // The base shots of one run sit in one folder per viewport.
  snapshotPathTemplate: join(DIR, "shots", "{projectName}", "{arg}{ext}"),
  reporter: [["list"], ["html", { outputFolder: join(DIR, "report"), open: "never" }]],
  expect: {
    // A threshold of 0.1 holds out the anti-alias noise of one avatar edge, and a radius change of 2 px still fails.
    toHaveScreenshot: { threshold: 0.1, maxDiffPixels: 0, animations: "disabled", caret: "hide" },
  },
  use: {
    ...devices["Desktop Chrome"],
    // The 404 scene moves with no end, so the diff reads each page with no motion.
    reducedMotion: "reduce",
  },
  projects: [
    // iOS Safari runs on WebKit.
    {
      name: "390x660-webkit",
      use: { browserName: "webkit", viewport: { width: 390, height: 660 } },
    },
    { name: "810x980", use: { viewport: { width: 810, height: 980 } } },
    { name: "1080x740", use: { viewport: { width: 1080, height: 740 } } },
    { name: "1280x800", use: { viewport: { width: 1280, height: 800 } } },
  ],
});
