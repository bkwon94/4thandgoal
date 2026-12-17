import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { check, ROOT } from "./script-test-rule.mjs";

const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function folderWith(paths) {
  const root = mkdtempSync(join(tmpdir(), "script-test-rule-"));
  dirs.push(root);
  for (const path of paths) {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), "");
  }
  return root;
}

describe("the rule on a test beside each root script", () => {
  it("passes a script with its bun:test test beside it", () => {
    const root = folderWith(["scripts/upkeep.mjs", "scripts/upkeep.test.mjs", "bin/tool.mjs", "bin/tool.test.mjs"]);
    expect(check(root)).toEqual({ scripts: 2, offenses: [] });
  });

  it("fails a script with no test beside it and names the test file", () => {
    const root = folderWith(["scripts/upkeep.mjs", "scripts/upkeep.test.mjs", "bin/probe.mjs"]);
    const { offenses } = check(root);
    expect(offenses).toHaveLength(1);
    expect(offenses[0]).toStartWith("bin/probe.mjs:");
    expect(offenses[0]).toContain("bin/probe.test.mjs");
  });

  it("reads only the top of each folder", () => {
    const root = folderWith(["scripts/fixtures/sample.mjs", "scripts/slow/helper.mjs"]);
    expect(check(root)).toEqual({ scripts: 0, offenses: [] });
  });

  it("passes the scripts of this repo", () => {
    expect(check(ROOT).offenses).toEqual([]);
  });
});
