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
