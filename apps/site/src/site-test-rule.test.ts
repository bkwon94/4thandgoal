/**
 * Runs the real Oxlint config of the repo root on the fixtures of the site test rules, one bad and one good fixture
 * per rule. One lint run covers each fixture. Each case checks the rule name, the line, and the fix in the output.
 */
import { beforeAll, describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const RULES = [
  {
    folder: "global-write",
    rule: "design(test-no-global-write)",
    lines: [4, 5, 6],
    fix: "stubGlobal or stubEnv",
  },
  {
    folder: "package-import",
    rule: "eslint(no-restricted-imports)",
    lines: [2, 3],
    fix: "A package test imports nothing from the app.",
  },
  {
    folder: "hand-restore",
    rule: "design(test-no-hand-restore)",
    lines: [5, 6, 7],
    fix: "Restore nothing by hand.",
  },
  {
    folder: "module-spy",
    rule: "design(test-no-module-spy)",
    lines: [4, 7],
    fix: "Put it in beforeEach.",
  },
  {
    folder: "fake-timers",
    rule: "design(test-no-fake-timers-with-motion)",
    lines: [5],
    fix: "Use setSystemTime",
  },
  {
    folder: "storage-spy",
    rule: "design(test-no-storage-spy)",
    lines: [4, 5],
    fix: "Use spyOn(Storage.prototype, name).",
  },
];

/*
 * Each Oxlint report starts with "x <rule>: <message>" and names its place on the next line as "[<path>:<line>:<column>]".
 * With CI set, Oxlint uses its graphical theme, and the mark is "×" in place of "x".
 */
function reportsOf(output: string): { rule: string; place: string; text: string }[] {
  return output.split(/\n(?=\s+[x×] )/).flatMap((text) => {
    const head = text.match(/[x×] (\S+\(\S+\)):/);
    const place = text.match(/\[packages\/design\/lint\/fixtures\/site-test\/(\S+?):\d+\]/);
    return head && place ? [{ rule: head[1], place: place[1], text }] : [];
  });
}

let status: number | null;
let reports: ReturnType<typeof reportsOf>;

beforeAll(() => {
  const run = lintFixture("site-test");
  status = run.status;
  reports = reportsOf(run.output);
});

describe("the site test rules", () => {
  it("fail the lint run of the fixtures", () => {
    expect(status).not.toBe(0);
  });

  for (const { folder, rule, lines, fix } of RULES) {
    const ext = folder === "fake-timers" ? "tsx" : "ts";

    it(`fail the bad fixture of ${folder} once at each bad line, with the rule and the fix`, () => {
      const bad = reports.filter((report) => report.place.startsWith(`${folder}/bad.test.${ext}:`));
      expect(bad.map((report) => report.place)).toEqual(
        lines.map((line) => `${folder}/bad.test.${ext}:${line}`),
      );
      for (const report of bad) {
        expect(report.rule).toBe(rule);
        expect(report.text).toContain(fix);
      }
    });

    it(`pass the good fixture of ${folder}`, () => {
      expect(reports.filter((report) => report.place.startsWith(`${folder}/good.`))).toEqual([]);
    });
  }
});
