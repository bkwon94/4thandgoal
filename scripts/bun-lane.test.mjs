import { describe, expect, it } from "bun:test";
import { spawnSync } from "node:child_process";
import { ROOT } from "./python-rule.mjs";

const LIMIT_MS = 5000;
const IN_THE_TIMED_RUN = process.env.BUN_LANE_TIMED_RUN === "1";

describe.skipIf(IN_THE_TIMED_RUN)("the Bun lane of the root scripts", () => {
  it(`runs bun test ./scripts in ${LIMIT_MS / 1000} s or less`, () => {
    const start = performance.now();
    const run = spawnSync(process.execPath, ["test", "./scripts"], {
      cwd: ROOT,
      env: { ...process.env, BUN_LANE_TIMED_RUN: "1" },
      encoding: "utf8",
    });
    const took = performance.now() - start;
    expect(run.status, run.stderr).toBe(0);
    expect(took).toBeLessThanOrEqual(LIMIT_MS);
  }, 15000);
});
