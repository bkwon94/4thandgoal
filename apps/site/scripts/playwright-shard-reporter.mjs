/**
 * The Playwright reporter that picks the tests of a sharded run, in place of the built-in split of Playwright.
 * It splits the tests by the time of each one in playwright-timings.json, as `bun test --shard --timings` splits the unit
 * tests by bun-test-timings.json, so the shards of CI end close together.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* The time in ms of each test of the browser check, by project, file, and title. Refresh it with
   node scripts/playwright-timings.mjs <run id> ..., with the ids of green Check runs. */
export const TIMINGS_FILE = join(import.meta.dirname, "..", "playwright-timings.json");

/* The time in ms of a test of a file or a project that the timings do not name. */
export const UNKNOWN_MS = 2000;

/* The time in ms of one test, by its title path: the root, the project, the file, then each describe and the title. A
   new title, such as the page of a later week, takes the median time of its file. */
export function testTime(timings, [, project, file, ...titles]) {
  const times = timings.tests[project]?.[file];
  if (!times) return UNKNOWN_MS;
  const title = titles.join(" › ");
  if (title in times) return times[title];
  const sorted = Object.values(times).toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/* The tests of `shard`, out of `tests` in the order of the run. The tests of one unit, as `unitOf` names it, stay in one
   shard, and the time of a unit is the sum of its tests. The slowest unit goes first, and each unit goes to the shard with
   the least time so far. A tie goes to the lower shard, so with equal times each shard keeps each Nth test.
   Each shard computes the same split, so every test lands in exactly one shard. The built-in split gives each shard one
   block of tests in a row, so the slow first file of a run, such as evidence-rules.spec.ts, landed in shard 1 alone. */
export function inShard(tests, shard, { timeOf = () => 1, unitOf = (test) => test } = {}) {
  const units = new Map();
  for (const [rank, test] of tests.entries()) {
    const unit = units.get(unitOf(test)) ?? { rank, time: 0 };
    unit.time += timeOf(test);
    units.set(unitOf(test), unit);
  }
  const totals = Array.from({ length: shard.total }, () => 0);
  const shardOf = new Map();
  const slowestFirst = [...units].sort(([, a], [, b]) => b.time - a.time || a.rank - b.rank);
  for (const [unit, { time }] of slowestFirst) {
    const least = totals.indexOf(Math.min(...totals));
    totals[least] += time;
    shardOf.set(unit, least);
  }
  return tests.filter((test) => shardOf.get(unitOf(test)) === shard.current - 1);
}

/* The outermost serial suite of a test, or the test itself. The tests of a serial suite share state and run in order,
   so they must stay in one shard, as in the built-in split of Playwright. Playwright has no public API for the mode of a
   suite, so this reads the field _parallelMode that its own split reads. */
export function serialUnitOf(test) {
  let unit = test;
  for (let parent = test.parent; parent; parent = parent.parent) {
    if (parent._parallelMode === "serial") unit = parent;
  }
  return unit;
}

/* Splits the tests of a run with a shard, such as one that PLAYWRIGHT_SHARD sets. A run with no shard keeps every test.
   It prints nothing. The config does not import this file, because Playwright loads a module of the config as CommonJS
   and then cannot load it again as a reporter. */
export default class TimedShard {
  async preprocess({ config, suite, testRun }) {
    if (!config.shard) return;
    testRun.skipSharding();
    const timings = JSON.parse(readFileSync(TIMINGS_FILE, "utf8"));
    const tests = suite.allTests();
    const timeOf = (test) => testTime(timings, test.titlePath());
    const kept = new Set(inShard(tests, config.shard, { timeOf, unitOf: serialUnitOf }));
    for (const test of tests) {
      if (!kept.has(test)) testRun.exclude(test);
    }
  }

  printsToStdio() {
    return false;
  }
}
