import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { buildTypesEnv } from "./client-steps.mjs";
import { SEASON_STATES } from "./verify/commands.mjs";
import { seasonRoot } from "./verify/season-state.mjs";

const SLUG = "cpc";
const PLAYOFF_SPECS = [
  "e2e/floor.spec.ts",
  "e2e/scene.spec.ts",
  "e2e/playoff-week.spec.ts",
  "e2e/playoff-week-chromium.spec.ts",
  "e2e/wrapped-fit.spec.ts",
  "e2e/wrapped-tap.spec.ts",
  "e2e/wrapped-home.spec.ts",
  "e2e/wrapped-home-chromium.spec.ts",
];

for (const state of SEASON_STATES) {
  console.log(`==> site build: ${SLUG} in the season state ${state}`);
  const started = Date.now();
  const root = seasonRoot(state, SLUG);
  const env = { ...process.env, ...buildTypesEnv(process.env), CLIENT: SLUG, CLIENT_ROOT: root };
  const scripts = state.startsWith("playoff-")
    ? [["build"], ["check:floor", ...PLAYOFF_SPECS]]
    : [["build"]];
  let failed = null;
  for (const [script, ...args] of scripts) {
    const run = spawnSync("pnpm", [script, ...args], {
      stdio: "inherit",
      env: { ...env, PLAYWRIGHT_SHARD: "" },
    });
    if (run.status !== 0) {
      failed = { script, status: run.status ?? 1 };
      break;
    }
  }
  rmSync(root, { recursive: true, force: true });
  if (failed) {
    console.error(`The ${failed.script} of ${SLUG} in the season state ${state} failed.`);
    process.exit(failed.status);
  }
  console.log(`==> ${state} took ${Math.round((Date.now() - started) / 1000)} s`);
}
console.log(`Built ${SLUG} in ${SEASON_STATES.length} season states: ${SEASON_STATES.join(", ")}.`);
