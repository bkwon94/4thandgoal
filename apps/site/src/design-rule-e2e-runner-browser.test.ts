import { beforeAll, describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const RULE = "design(e2e-runner-browser)";

let status: number | null;
let reports: { place: string; text: string }[];

beforeAll(() => {
  const run = lintFixture("e2e-runner-browser");
  status = run.status;
  reports = run.output.split(/\n(?=\s+[x×] )/).flatMap((text) => {
    const place = text.match(
      /\[packages\/design\/lint\/fixtures\/e2e-runner-browser\/(\S+?:\d+):\d+\]/,
    );
    return text.includes(RULE) && place ? [{ place: place[1], text }] : [];
  });
});

const reportsOf = (file: string) => reports.filter(({ place }) => place.startsWith(`${file}:`));
const placesOf = (file: string) => reportsOf(file).map(({ place }) => place);

describe("the runner browser rule", () => {
  it("fails each launch in a test file, and names the fixture to use", () => {
    expect(status).not.toBe(0);
    expect(placesOf("bad.spec.ts")).toEqual(["bad.spec.ts:7", "bad.spec.ts:15"]);
    for (const { text } of reportsOf("bad.spec.ts"))
      expect(text).toContain("test.use({ browserName })");
  });

  it("passes a page of the browser of the runner", () => {
    expect(placesOf("good.spec.ts")).toEqual([]);
  });

  it("passes a file at the maximum of its list entry", () => {
    expect(placesOf("known.spec.ts")).toEqual([]);
  });

  it("fails a file past the maximum of its list entry, and names the maximum", () => {
    expect(placesOf("over.spec.ts")).toEqual(["over.spec.ts:4", "over.spec.ts:5"]);
    expect(reportsOf("over.spec.ts")[0].text).toContain("The file holds 2 launches");
  });
});
