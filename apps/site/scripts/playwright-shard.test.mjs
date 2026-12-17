import { describe, expect, it } from "bun:test";
import { resetModules } from "../test/reset-modules";
import { stubEnv } from "../test/stubs";
import { shardOfEnv } from "./playwright-shard.mjs";
import { inShard, serialUnitOf, testTime, UNKNOWN_MS } from "./playwright-shard-reporter.mjs";
import { timingsOf } from "./playwright-timings.mjs";
import TIMINGS from "../playwright-timings.json";
import { readFileSync } from "node:fs";
import { YAML } from "bun";

describe("the shard of a Playwright run", () => {
  it("is null when PLAYWRIGHT_SHARD is not set or empty, so a local run takes every test", () => {
    expect(shardOfEnv(undefined)).toBeNull();
    expect(shardOfEnv("")).toBeNull();
  });

  it("reads 2/4 as the second of four shards", () => {
    expect(shardOfEnv("2/4")).toEqual({ current: 2, total: 4 });
  });

  it("stops on a value that names no shard, so a typo in CI cannot run every test in each shard", () => {
    for (const bad of ["4", "0/4", "5/4", "a/b", "2/4/1", " 2/4"]) {
      expect(() => shardOfEnv(bad), bad).toThrow(/PLAYWRIGHT_SHARD/);
    }
  });
});

async function configWithShard(shard) {
  resetModules();
  stubEnv("PLAYWRIGHT_SHARD", shard);
  return (await import("../playwright.config.ts")).default;
}

describe("the Playwright config", () => {
  it("runs the shard that PLAYWRIGHT_SHARD names, and every test with no value", async () => {
    expect((await configWithShard("3/4")).shard).toEqual({ current: 3, total: 4 });
    expect((await configWithShard("")).shard).toBeNull();
  });

  it("gives the serial project floor-timing one worker, so a shard never runs two of its tests at once", async () => {
    const config = await configWithShard("1/4");
    expect(config.projects.find((each) => each.name === "floor-timing").workers).toBe(1);
  });

  it("splits floor-timing by test, not by file, so its tests spread over the shards", async () => {
    const config = await configWithShard("1/4");
    expect(config.projects.find((each) => each.name === "floor-timing").fullyParallel).toBe(true);
  });
});

describe("the split of the shard reporter", () => {
  const tests = ["a1", "a2", "a3", "a4", "b1", "b2", "c1"];

  it("gives each shard each Nth test, so the tests of the first file spread over the shards", () => {
    expect(inShard(tests, { current: 1, total: 3 })).toEqual(["a1", "a4", "c1"]);
    expect(inShard(tests, { current: 2, total: 3 })).toEqual(["a2", "b1"]);
    expect(inShard(tests, { current: 3, total: 3 })).toEqual(["a3", "b2"]);
  });

  it("puts every test in exactly one shard", () => {
    for (const total of [1, 2, 6, 7, 9]) {
      const shards = Array.from({ length: total }, (_, index) =>
        inShard(tests, { current: index + 1, total }),
      );
      expect(shards.flat().toSorted()).toEqual(tests.toSorted());
    }
  });
});

describe("the split of a serial suite", () => {
  const file = { _parallelMode: "serial", parent: { _parallelMode: "none" } };
  const serial = ["s1", "s2", "s3", "s4"].map((title) => ({ title, parent: file }));
  const loose = ["l1", "l2", "l3"].map((title) => ({ title, parent: { _parallelMode: "none" } }));

  it("names the outermost serial suite as the unit of a test, and the test itself outside one", () => {
    expect(serialUnitOf(serial[0])).toBe(file);
    expect(serialUnitOf(loose[0])).toBe(loose[0]);
  });

  it("keeps each test of a serial suite in one shard, so a later test never runs without the first", () => {
    const tests = [...serial, ...loose];
    const shards = Array.from({ length: 7 }, (_, index) =>
      inShard(tests, { current: index + 1, total: 7 }, { unitOf: serialUnitOf }),
    );
    expect(shards.filter((each) => each.some((test) => serial.includes(test)))).toEqual([
      expect.arrayContaining(serial),
    ]);
    expect(shards.flat()).toHaveLength(tests.length);
  });
});

describe("the reporter of the Playwright config", () => {
  it("names the shard reporter with no option, and no project of the config is serial by file", async () => {
    const config = await configWithShard("1/4");
    expect(config.reporter[1]).toEqual(["./scripts/playwright-shard-reporter.mjs"]);
    expect(config.projects.filter((each) => each.fullyParallel === false)).toEqual([]);
  });
});

describe("the split of the shard reporter by time", () => {
  it("gives the slowest test a shard of its own, and the fast tests to the shard with the least time", () => {
    const tests = ["fast1", "slow", "fast2", "fast3"];
    const timeOf = (test) => (test === "slow" ? 30 : 10);
    expect(inShard(tests, { current: 1, total: 2 }, { timeOf })).toEqual(["slow"]);
    expect(inShard(tests, { current: 2, total: 2 }, { timeOf })).toEqual([
      "fast1",
      "fast2",
      "fast3",
    ]);
  });
});

describe("the time of a test", () => {
  const timings = {
    version: 1,
    tests: {
      floor: { "floor.spec.ts": { "week 7: cpc": 900, "week 8: cpc": 300, "home: cpc": 2400 } },
    },
  };

  it("is the time that the timings file holds for its project, file, and title", () => {
    expect(testTime(timings, ["", "floor", "floor.spec.ts", "home: cpc"])).toBe(2400);
  });

  it("is the median time of its file when the title is new, such as the page of a later week", () => {
    expect(testTime(timings, ["", "floor", "floor.spec.ts", "week 9: cpc"])).toBe(900);
  });

  it("is one fixed time when the file or the project is new", () => {
    expect(testTime(timings, ["", "floor", "new.spec.ts", "one"])).toBe(UNKNOWN_MS);
    expect(testTime(timings, ["", "rules", "floor.spec.ts", "home: cpc"])).toBe(UNKNOWN_MS);
  });

  it("joins a describe and the title as the list reporter prints them", () => {
    const nested = {
      version: 1,
      tests: { floor: { "a.spec.ts": { "the wait › wait still": 15_500 } } },
    };
    expect(testTime(nested, ["", "floor", "a.spec.ts", "the wait", "wait still"])).toBe(15_500);
  });
});

describe("the timings of the browser check", () => {
  const log = [
    "2026-12-10T03:09:15.2125753Z Running 9 tests using 4 workers, shard 1 of 7",
    "2026-12-10T03:09:15.2125753Z   ✓  2 [rules] › e2e/floor-rules.spec.ts:32:5 › other text under 11px fails (219ms)",
    "2026-12-10T03:09:28.8802862Z   ✓  1 [rules] › e2e/evidence-rules.spec.ts:173:5 › a section shows in the shot (13.9s)",
    "2026-12-10T03:09:34.6693761Z   -  22 [floor] › e2e/floor.spec.ts:471:9 › midseason takeover: cpc / light 768px",
    "2026-12-10T03:10:15.0657007Z   ✓   6 [floor-timing] › e2e/scene.spec.ts:332:5 › iPad › hero frame: cpc @timing (1.1m)",
  ].join("\n");

  it("come from the raw job logs, by project, file, and title, with no line number, so an edit above a test keeps its time", () => {
    expect(timingsOf([log])).toEqual({
      version: 1,
      tests: {
        floor: { "floor.spec.ts": { "midseason takeover: cpc / light 768px": 0 } },
        "floor-timing": { "scene.spec.ts": { "iPad › hero frame: cpc @timing": 66_000 } },
        rules: {
          "evidence-rules.spec.ts": { "a section shows in the shot": 13_900 },
          "floor-rules.spec.ts": { "other text under 11px fails": 219 },
        },
      },
    });
  });

  it("hold the median of the logs, so one slow runner does not set a time", () => {
    const logs = ["219ms", "900ms", "260ms"].map((time) => log.replace("219ms", time));
    expect(timingsOf(logs).tests.rules["floor-rules.spec.ts"]).toEqual({
      "other text under 11px fails": 260,
    });
  });
});

describe("the split of the real browser check", () => {
  it("gives the 7 shards of CI a total test time within 10 s of each other", () => {
    const totals = Array.from({ length: 7 }, () => 0);
    for (const [project, files] of Object.entries(TIMINGS.tests)) {
      const tests = Object.entries(files).flatMap(([file, times]) =>
        Object.keys(times).map((title) => ["", project, file, title]),
      );
      const timeOf = (test) => testTime(TIMINGS, test);
      for (const [index] of totals.entries()) {
        const shard = inShard(tests, { current: index + 1, total: 7 }, { timeOf });
        totals[index] += shard.reduce((sum, test) => sum + timeOf(test), 0);
      }
    }
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThanOrEqual(10_000);
  });
});

describe("the proof of a failed browser test", () => {
  const workflow = YAML.parse(
    readFileSync(new URL("../../../.github/workflows/check.yml", import.meta.url), "utf8"),
  );
  const steps = workflow.jobs["site-browser"].steps;
  const upload = steps.find((step) => step.uses === "actions/upload-artifact@v7");

  it("keeps a screenshot and a trace of each failed test, and nothing of a passed test", async () => {
    const config = await configWithShard("1/4");
    expect(config.use.screenshot).toBe("only-on-failure");
    expect(config.use.trace).toBe("retain-on-failure");
  });

  it("goes up from a failed job of CI as one artifact per shard for 7 days", async () => {
    const config = await configWithShard("1/4");
    expect(upload).toMatchObject({
      if: "failure()",
      with: {
        name: "playwright-results-${{ matrix.shard }}",
        path: `apps/site/${config.outputDir ?? "test-results"}/`,
        "if-no-files-found": "ignore",
        "retention-days": 7,
      },
    });
    expect(upload["continue-on-error"]).toBeUndefined();
  });

  it("goes up after each step that runs Playwright", () => {
    const runsPlaywright = /make check-site-browser|check:season-states|playwright test/;
    const playwrightSteps = steps.flatMap((step, index) =>
      runsPlaywright.test(step.run ?? "") ? [index] : [],
    );
    expect(playwrightSteps).toHaveLength(2);
    expect(steps.indexOf(upload)).toBeGreaterThan(Math.max(...playwrightSteps));
  });
});
