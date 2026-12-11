/**
 * Runs the real Oxlint config of the repo root on the fixtures of the fixed wait rule design(e2e-no-fixed-wait).
 * The bad fixture holds the 500 ms wait of AT-5 "wait dips" in analyzer-stage.spec.ts before PR #65, which failed on CI.
 */
import { beforeAll, describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const RULE = "design(e2e-no-fixed-wait)";
const FIX = "A fixed wait races a loaded runner. Wait on an element, an attribute, or expect.poll.";

/* Each report of the rule as its place "<file>:<line>" and its text. */
function reportsOf(output: string): { place: string; text: string }[] {
  return output.split(/\n(?=\s+[x×] )/).flatMap((text) => {
    const place = text.match(
      /\[packages\/design\/lint\/fixtures\/e2e-fixed-wait\/(\S+?:\d+):\d+\]/,
    );
    return text.includes(RULE) && place ? [{ place: place[1], text }] : [];
  });
}

let status: number | null;
let reports: ReturnType<typeof reportsOf>;

beforeAll(() => {
  const run = lintFixture("e2e-fixed-wait");
  status = run.status;
  reports = reportsOf(run.output);
});

const placesOf = (file: string) =>
  reports.filter((report) => report.place.startsWith(`${file}:`)).map((report) => report.place);

describe("the fixed wait rule", () => {
  it("fails the lint run of the fixtures", () => {
    expect(status).not.toBe(0);
  });

  it("fails the waitForTimeout of AT-5 and a promise sleep by setTimeout, each with the fix", () => {
    expect(placesOf("bad.spec.ts")).toEqual(["bad.spec.ts:6", "bad.spec.ts:9"]);
    for (const report of reports.filter((report) => report.place.startsWith("bad."))) {
      expect(report.text).toContain(FIX);
    }
  });

  it("passes a wait on the page, a timer in the page, and test.setTimeout", () => {
    expect(placesOf("good.spec.ts")).toEqual([]);
  });

  it("passes a file at the count of its list entry", () => {
    expect(placesOf("known.spec.ts")).toEqual([]);
  });

  it("fails a file under the count of its list entry, and names the count to set", () => {
    const fewer = reports.filter((report) => report.place.startsWith("fewer."));
    expect(fewer.map((report) => report.place)).toEqual(["fewer.spec.ts:1"]);
    expect(fewer[0].text).toContain(
      "Set its count in the list of design/e2e-no-fixed-wait in .oxlintrc.json to 1.",
    );
  });
});
