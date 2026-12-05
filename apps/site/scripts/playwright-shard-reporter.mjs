/**
 * The Playwright reporter that picks the tests of a sharded run, in place of the built-in split of Playwright.
 * The shard keeps each Nth test of the run, so the tests of one slow file spread over the shards of CI.
 */

/* The tests of `shard`, out of `tests` in the order of the run. The shard keeps each Nth test, so every test lands in
   exactly one shard, and the tests of one slow file spread over the shards. The built-in split gives each shard one block of
   tests in a row, so the slow first file of a run, such as evidence-rules.spec.ts or analyzer-stage.spec.ts, landed in shard 1
   alone. */
export function inShard(tests, shard) {
  return tests.filter((_, index) => index % shard.total === shard.current - 1);
}

/* Splits the tests of a run with a shard, such as one that PLAYWRIGHT_SHARD sets. A run with no shard keeps every test.
   It prints nothing. The config does not import this file, because Playwright loads a module of the config as CommonJS
   and then cannot load it again as a reporter. */
export default class RoundRobinShard {
  async preprocess({ config, suite, testRun }) {
    if (!config.shard) return;
    testRun.skipSharding();
    const tests = suite.allTests();
    const kept = new Set(inShard(tests, config.shard));
    for (const test of tests) {
      if (!kept.has(test)) testRun.exclude(test);
    }
  }

  printsToStdio() {
    return false;
  }
}
