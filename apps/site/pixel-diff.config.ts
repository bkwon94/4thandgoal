import { defineConfig, devices } from "@playwright/test";
import { join } from "node:path";

const DIR = process.env.PIXEL_DIR ?? join(process.cwd(), "test-results", "pixel-diff");

export default defineConfig({
  testDir: "e2e",
  testMatch: "pixel-diff.spec.ts",
  workers: 2,
  fullyParallel: true,
  outputDir: join(DIR, "results"),
  snapshotPathTemplate: join(DIR, "shots", "{projectName}", "{arg}{ext}"),
  reporter: [["list"], ["html", { outputFolder: join(DIR, "report"), open: "never" }]],
  expect: {
    toHaveScreenshot: { threshold: 0.1, maxDiffPixels: 0, animations: "disabled", caret: "hide" },
  },
  use: {
    ...devices["Desktop Chrome"],
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "390x660-webkit",
      use: { browserName: "webkit", viewport: { width: 390, height: 660 } },
    },
    { name: "810x980", use: { viewport: { width: 810, height: 980 } } },
    { name: "1080x740", use: { viewport: { width: 1080, height: 740 } } },
    { name: "1280x800", use: { viewport: { width: 1280, height: 800 } } },
  ],
});
