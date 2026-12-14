import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { check, KEPT, ROOT } from "./python-rule.mjs";

const KEPT_HERE = ["scripts/queue.py", "bin/tool.py"];
const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function folderWith(paths) {
  const root = mkdtempSync(join(tmpdir(), "python-rule-"));
  dirs.push(root);
  for (const path of paths) {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), "");
  }
  return root;
}

describe("the rule on new Python", () => {
  it("passes a folder that holds only the kept files and .mjs scripts", () => {
    const root = folderWith([...KEPT_HERE, "scripts/upkeep.mjs", "scripts/upkeep.test.mjs"]);
    expect(check(root, KEPT_HERE)).toEqual({ kept: 2, offenses: [] });
  });

  it("fails a new Python script and names it", () => {
    const root = folderWith([...KEPT_HERE, "scripts/slow/probe_rule.py"]);
    const { offenses } = check(root, KEPT_HERE);
    expect(offenses).toHaveLength(1);
    expect(offenses[0]).toStartWith("scripts/slow/probe_rule.py:");
    expect(offenses[0]).toContain("write it as a .mjs file");
  });

  it("passes a new test of a kept file", () => {
    const root = folderWith([...KEPT_HERE, "scripts/test_queue.py", "scripts/slow/test_queue.py"]);
    expect(check(root, KEPT_HERE).offenses).toEqual([]);
  });

  it("fails a test of a file that is not kept", () => {
    const root = folderWith([...KEPT_HERE, "scripts/test_probe.py"]);
    expect(check(root, KEPT_HERE).offenses).toHaveLength(1);
  });

  it("fails a kept name with no file", () => {
    const root = folderWith(["scripts/queue.py"]);
    const { offenses } = check(root, KEPT_HERE);
    expect(offenses).toHaveLength(1);
    expect(offenses[0]).toStartWith("bin/tool.py:");
    expect(offenses[0]).toContain("remove its line from KEPT");
  });

  it("passes the scripts of this repo", () => {
    expect(check(ROOT)).toEqual({ kept: KEPT.length, offenses: [] });
  });
});
