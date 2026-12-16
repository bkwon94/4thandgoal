import { describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  defaultWindow,
  failCommentLines,
  fixPrLines,
  main,
  memoryLines,
  parseWindow,
  redMainLines,
  USAGE,
} from "./corrections.mjs";

const fixture = (name) => readFileSync(join(import.meta.dir, "fixtures", "corrections", name), "utf8");
const WEEK = parseWindow({ since: "2026-12-05", until: "2026-12-12" });

describe("the window of the brief", () => {
  it("runs from the start of --since to the end of --until, in UTC", () => {
    expect(WEEK).toEqual({
      since: "2026-12-05",
      until: "2026-12-12",
      start: Date.parse("2026-12-05T00:00:00Z"),
      end: Date.parse("2026-12-13T00:00:00Z"),
    });
  });

  it("is the last 7 days by default", () => {
    expect(defaultWindow(new Date("2026-12-14T22:00:00Z"))).toEqual({
      since: "2026-12-08",
      until: "2026-12-14",
    });
  });

  it("throws on a date that is not YYYY-MM-DD", () => {
    expect(() => parseWindow({ since: "12/05", until: "2026-12-12" })).toThrow("--since");
  });

  it("keeps a PR merged at the first and the last second of the window, and drops one a second outside", () => {
    const pr = (mergedAt) => ({ number: 1, title: "Fix", headRefName: "bug-edge", mergedAt });
    const text = JSON.stringify([
      pr("2026-12-04T23:59:59Z"),
      pr("2026-12-05T00:00:00Z"),
      pr("2026-12-12T23:59:59Z"),
      pr("2026-12-13T00:00:00Z"),
    ]);
    expect(fixPrLines(text, WEEK)).toEqual(["fix PR: #1 Fix", "fix PR: #1 Fix"]);
  });
});

describe("the fix PRs", () => {
  it("lists each merged PR of a bug- branch, and no other branch", () => {
    const lines = fixPrLines(fixture("prs.json"), WEEK);
    expect(lines).toContain("fix PR: #164 Wait for the Tour dialog before the click on Skip");
    expect(lines).toContain("fix PR: #158 Count the Judge rounds only after the last change of the test file");
    expect(lines).toHaveLength(12);
    expect(lines.join("\n")).not.toContain("#168");
  });
});

describe("the red runs of main", () => {
  it("lists each failed run with its date and short SHA, and no passed run", () => {
    const lines = redMainLines(fixture("runs.json"), WEEK);
    expect(lines).toContain("red main: 2026-12-11 b81f8df9");
    expect(lines).toContain("red main: 2026-12-12 3dcc3fd2");
    expect(lines).toHaveLength(7);
    expect(lines.join("\n")).not.toContain("dbece6b2");
  });
});

describe("the FAIL comments of Brian", () => {
  const window = parseWindow({ since: "2026-11-05", until: "2026-11-06" });

  it("lists each FAIL line under Test verdicts, once per PR and test", () => {
    expect(failCommentLines(fixture("comments.ndjson"), window)).toEqual([
      "FAIL comment: #11 AT-7",
      "FAIL comment: #11 AT-8",
      "FAIL comment: #11 AT-10",
      "FAIL comment: #11 AT-11",
      "FAIL comment: #11 AT-16",
      "FAIL comment: #11 AT-18",
      "FAIL comment: #11 AT-20",
      "FAIL comment: #11 AT-25",
      "FAIL comment: #11 AT-26",
      "FAIL comment: #11 AT-28",
      "FAIL comment: #11 AT-34",
    ]);
  });

  it("drops a FAIL line of another login, a FAIL line with no Test verdicts heading, and one out of the window", () => {
    const comment = (fields) =>
      JSON.stringify({
        login: "bkwon94",
        created_at: "2026-11-05T10:00:00Z",
        issue_url: "https://api.github.com/repos/bkwon94/4thandgoal/issues/40",
        body: "Test verdicts\r\nAT-2: FAIL The chip wraps.",
        ...fields,
      });
    const text = [
      comment({ login: "someone-else" }),
      comment({ body: "AT-2: FAIL The chip wraps." }),
      comment({ created_at: "2026-11-07T00:00:00Z" }),
      comment({}),
    ].join("\n");
    expect(failCommentLines(text, window)).toEqual(["FAIL comment: #40 AT-2"]);
  });
});

describe("the feedback memories", () => {
  const folder = mkdtempSync(join(tmpdir(), "corrections-memory-"));
  const memory = (file, type, changed, description = `The rule of ${file}`) => {
    const path = join(folder, file);
    writeFileSync(
      path,
      `---\nname: ${file.replace(".md", "")}\ndescription: ${description}\nmetadata:\n  type: ${type}\n---\n\nThe body stays out of the brief.\n`,
    );
    const time = new Date(changed);
    utimesSync(path, time, time);
  };
  memory("say-manager.md", "feedback", "2026-12-12T23:59:59Z");
  memory("check-fast-only.md", "feedback", "2026-12-05T00:00:00Z", '"Run only make check-fast; never the full suite"');
  memory("old-rule.md", "feedback", "2026-12-04T23:59:59Z");
  memory("week-9-publish.md", "project", "2026-12-08T12:00:00Z");
  writeFileSync(join(folder, "MEMORY.md"), "- [Say manager](say-manager.md)\n");

  it("lists the name and the description of each feedback memory changed in the window", () => {
    expect(memoryLines(folder, WEEK)).toEqual([
      "memory: check-fast-only: Run only make check-fast; never the full suite",
      "memory: say-manager: The rule of say-manager.md",
    ]);
  });

  it("lists nothing for a folder that does not exist", () => {
    expect(memoryLines(join(folder, "missing"), WEEK)).toEqual([]);
  });
});

describe("a bad command", () => {
  it("prints the usage and exits 2", async () => {
    const lines = [];
    expect(await main(["bogus"], (line) => lines.push(line))).toBe(2);
    expect(lines.slice(1)).toEqual(USAGE);
  });
});
