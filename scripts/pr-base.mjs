/**
 * The rule on the base of a PR: Brian merges a PR only into main.
 * GitHub moves a stacked PR to main only when the merge of its parent deletes the parent branch, and this repo keeps it.
 * Run `node scripts/pr-base.mjs <pr.json>` on the JSON of `gh api repos/<repo>/pulls/<n>`. The exit code is 1 on an offense.
 */
import { readFileSync } from "node:fs";

export function baseOffense(pr) {
  const base = pr.base.ref;
  if (base === "main") return null;
  return (
    `The PR targets ${base}, not main, so a merge lands on ${base} and main never gets it. ` +
    `Fix: after the parent PR merges, run gh api -X PATCH repos/{owner}/{repo}/pulls/<n> -f base=main and merge main into the branch.`
  );
}

if (import.meta.main) {
  const offense = baseOffense(JSON.parse(readFileSync(process.argv[2], "utf8")));
  console.log(offense ?? "ok: the PR targets main");
  process.exitCode = offense ? 1 : 0;
}
