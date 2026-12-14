/**
 * Builds the site of cpc on each season state of the CLI verify: a temp root with a second season or a past season. The
 * full check runs it, so a change that breaks the build of a second season fails before a real second season exists.
 */
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { buildTypesEnv } from "./client-steps.mjs";
import { SEASON_STATES } from "./verify/commands.mjs";
import { seasonRoot } from "./verify/season-state.mjs";

const SLUG = "cpc";

for (const state of SEASON_STATES) {
  console.log(`==> site build: ${SLUG} in the season state ${state}`);
  const root = seasonRoot(state, SLUG);
  const env = { ...process.env, ...buildTypesEnv(process.env), CLIENT: SLUG, CLIENT_ROOT: root };
  const run = spawnSync("pnpm", ["build"], { stdio: "inherit", env });
  rmSync(root, { recursive: true, force: true });
  if (run.status !== 0) {
    console.error(`The site build of ${SLUG} in the season state ${state} failed.`);
    process.exit(run.status ?? 1);
  }
}
console.log(`Built ${SLUG} in ${SEASON_STATES.length} season states: ${SEASON_STATES.join(", ")}.`);
