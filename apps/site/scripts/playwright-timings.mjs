import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { TIMINGS_FILE } from "./playwright-shard-reporter.mjs";

const UNIT_MS = { ms: 1, s: 1000, m: 60_000 };

const TEST_LINE =
  /^ +([✓-]) +\d+ \[([^\]]+)\] › (?:e2e\/)?(.+?):\d+:\d+ › (.*?)(?: \(([\d.]+)(ms|s|m)\))?$/;

const median = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];

const sortedMap = (object, map) =>
  Object.fromEntries(
    Object.keys(object)
      .sort()
      .map((key) => [key, map(object[key])]),
  );

export function timingsOf(logs) {
  const times = {};
  for (const line of logs.join("\n").split("\n")) {
    const match = TEST_LINE.exec(line.replace(/^\S+Z /, "").trimEnd());
    if (!match) continue;
    const [, mark, project, file, title, count, unit] = match;
    const ms = mark === "-" ? 0 : Math.round(Number(count) * UNIT_MS[unit]);
    times[project] ??= {};
    times[project][file] ??= {};
    (times[project][file][title] ??= []).push(ms);
  }
  return {
    version: 1,
    tests: sortedMap(times, (files) => sortedMap(files, (titles) => sortedMap(titles, median))),
  };
}

function main(runs) {
  if (runs.length === 0) {
    console.error("Usage: node scripts/playwright-timings.mjs <run id> [<run id> ...]");
    process.exit(1);
  }
  const gh = (path) =>
    execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const logs = runs.flatMap((run) =>
    JSON.parse(gh(`repos/{owner}/{repo}/actions/runs/${run}/jobs?per_page=100`))
      .jobs.filter((job) => job.name.startsWith("site-browser") && job.conclusion === "success")
      .map((job) => gh(`repos/{owner}/{repo}/actions/jobs/${job.id}/logs`)),
  );
  writeFileSync(TIMINGS_FILE, `${JSON.stringify(timingsOf(logs), null, 2)}\n`);
  console.log(`Wrote playwright-timings.json from ${logs.length} jobs of ${runs.length} runs.`);
}

if (process.argv[1] === import.meta.filename) main(process.argv.slice(2));
