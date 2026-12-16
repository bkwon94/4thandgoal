import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check, ROOT } from "./rule-table-rule.mjs";

function table(...checks) {
  return [
    "# Repo",
    "",
    "## Rules and their checks",
    "",
    "| Rule | Check |",
    "| --- | --- |",
    ...checks.map((cell) => `| A rule. | ${cell} |`),
    "",
    "## Flaky tests",
  ].join("\n");
}

describe("the rule table check", () => {
  it("passes a row that names a file path that exists", () => {
    expect(check(table("`scripts/python-rule.mjs`"))).toEqual({ rows: 1, offenses: [] });
  });

  it("fails a row that names a file path that does not exist, with its line", () => {
    const { offenses } = check(table("`scripts/no_such_rule.py`"));
    expect(offenses).toEqual([expect.stringMatching(/^AGENTS\.md:7: scripts\/no_such_rule\.py: /)]);
  });

  it("passes a row that names a lint rule that exists", () => {
    expect(check(table("The lint rule `design/e2e-no-fixed-wait`")).offenses).toEqual([]);
  });

  it("passes a row that names a rule of an npm plugin of .oxlintrc.json", () => {
    expect(check(table("The lint rule `landmines/no-comments`")).offenses).toEqual([]);
  });

  it("fails a row that names a rule of an npm plugin that .oxlintrc.json does not turn on", () => {
    const { offenses } = check(table("The lint rule `landmines/no-such-rule`"));
    expect(offenses).toEqual([
      expect.stringMatching(/^AGENTS\.md:7: landmines\/no-such-rule: no such lint rule/),
    ]);
  });

  it("fails a row that names a lint rule that does not exist", () => {
    const { offenses } = check(table("The lint rule `design/no-such-rule`"));
    expect(offenses).toEqual([
      expect.stringMatching(/^AGENTS\.md:7: design\/no-such-rule: no such lint rule/),
    ]);
  });

  it("passes a row that names a bin/verify command and action that exist", () => {
    expect(check(table("`bin/verify map check`", "`bin/verify property-run`")).offenses).toEqual(
      [],
    );
  });

  it("fails a row that names a bin/verify command or action that does not exist", () => {
    const { offenses } = check(
      table("`bin/verify no-such-command`", "`bin/verify map no-such-action`"),
    );
    expect(offenses).toEqual([
      expect.stringMatching(
        /^AGENTS\.md:7: bin\/verify no-such-command: no such bin\/verify command/,
      ),
      expect.stringMatching(
        /^AGENTS\.md:8: bin\/verify map no-such-action: no such bin\/verify command/,
      ),
    ]);
  });

  it("passes a row that names a property that exists", () => {
    expect(check(table("The property `noRivalOrInternalNameText`")).offenses).toEqual([]);
  });

  it("fails a row that names a property that does not exist", () => {
    const { offenses } = check(table("The property `noSuchPropertyText`"));
    expect(offenses).toEqual([
      expect.stringMatching(/^AGENTS\.md:7: noSuchPropertyText: no such property/),
    ]);
  });

  it("fails a row whose check cell names no check in backticks", () => {
    const { offenses } = check(table("A person reads it."));
    expect(offenses).toEqual([
      expect.stringMatching(/^AGENTS\.md:7: the check cell names no check in backticks/),
    ]);
  });

  it("passes the rule table of this repo, which holds its own row", () => {
    const { rows, offenses } = check(readFileSync(join(ROOT, "AGENTS.md"), "utf8"));
    expect(offenses).toEqual([]);
    expect(rows).toBeGreaterThanOrEqual(10);
  });
});
