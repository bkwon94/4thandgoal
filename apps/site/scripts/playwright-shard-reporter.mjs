import { readFileSync } from "node:fs";
import { join } from "node:path";

export const TIMINGS_FILE = join(import.meta.dirname, "..", "playwright-timings.json");

export const UNKNOWN_MS = 2000;

export function testTime(timings, [, project, file, ...titles]) {
  const times = timings.tests[project]?.[file];
  if (!times) return UNKNOWN_MS;
  const title = titles.join(" › ");
  if (title in times) return times[title];
  const sorted = Object.values(times).toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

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

// WARNING: Playwright has no public API for the mode of a suite, so this reads the private _parallelMode field that an upgrade can change.
export function serialUnitOf(test) {
  let unit = test;
  for (let parent = test.parent; parent; parent = parent.parent) {
    if (parent._parallelMode === "serial") unit = parent;
  }
  return unit;
}

// WARNING: Playwright loads a config module as CommonJS and cannot load it again as a reporter, so the config must not import this file.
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
