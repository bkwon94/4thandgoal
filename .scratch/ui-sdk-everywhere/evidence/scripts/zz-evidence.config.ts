/**
 * Scratch Playwright config of the evidence scripts of ui-sdk-everywhere. It is not part of the repo.
 */
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  testMatch: process.env.ZZ_MATCH || "zz-evidence-1.spec.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { ...devices["Desktop Chrome"] },
});
