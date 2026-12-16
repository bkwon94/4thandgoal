/**
 * Builds the site of cpc on each season state of the CLI verify: a temp root with a second season or a past season. The
 * full check runs it, so a change that breaks the build of a second season fails before a real second season exists.
 * The floor of the pages, the week scene, and the playoff layout also run on the export of each playoff state, because
 * its newest week is a playoff week. The other floor specs hold the data of the current season, so they stay out.
 */
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { buildTypesEnv } from "./client-steps.mjs";
import { SEASON_STATES } from "./verify/commands.mjs";
import { seasonRoot } from "./verify/season-state.mjs";

const SLUG = "cpc";
const PLAYOFF_SPECS = ["e2e/floor.spec.ts", "e2e/scene.spec.ts", "e2e/playoff-week.spec.ts"];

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
    // CI runs this in shard 1 of the browser half. The floor of a state runs in full, so it takes no shard.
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
