import { beforeAll, describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const RULE = "design(e2e-settled-team-picker)";

let status: number | null;
let reports: { place: string; text: string }[];

beforeAll(() => {
  const run = lintFixture("e2e-team-picker");
  status = run.status;
  reports = run.output.split(/\n(?=\s+[x×] )/).flatMap((text) => {
    const place = text.match(
      /\[packages\/design\/lint\/fixtures\/e2e-team-picker\/(\S+?:\d+):\d+\]/,
    );
    return text.includes(RULE) && place ? [{ place: place[1], text }] : [];
  });
});

describe("the settled team picker rule", () => {
  it("fails a press on a row in one chain and through variables, and names the helper", () => {
    expect(status).not.toBe(0);
    expect(reports.map((report) => report.place)).toEqual(["bad.spec.ts:4", "bad.spec.ts:11"]);
    for (const { text } of reports) expect(text).toContain("settledTeamPicker(page)");
  });
});
