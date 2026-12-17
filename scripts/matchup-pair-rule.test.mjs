import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { check, OWNER, ROOT } from "./matchup-pair-rule.mjs";

const API_FILE = "apps/api/src/api/next.py";
const RAW_PAIRING = [
  "def opponent(rows, roster_id):",
  "    mine = next((m for m in rows if m.roster_id == roster_id), None)",
  "    if mine is None or mine.matchup_id is None:",
  "        return None",
  "    return next((m.roster_id for m in rows",
  "                 if m.matchup_id == mine.matchup_id and m.roster_id != roster_id), None)",
].join("\n");

const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function folderWith(files) {
  const root = mkdtempSync(join(tmpdir(), "matchup-pair-rule-"));
  dirs.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

describe("the rule on the Sleeper pair", () => {
  it("fails each line of a raw pairing outside the owner, and names the function to call", () => {
    const { offenses } = check(folderWith({ [API_FILE]: RAW_PAIRING }));
    expect(offenses).toHaveLength(2);
    expect(offenses[0]).toStartWith(`${API_FILE}:3:`);
    expect(offenses[1]).toStartWith(`${API_FILE}:6:`);
    expect(offenses[0]).toContain("regular_week_opponent");
  });

  it("passes the same pairing in the owner", () => {
    expect(check(folderWith({ [OWNER]: RAW_PAIRING })).offenses).toEqual([]);
  });

  it("passes a read of the id of a parsed matchup", () => {
    const parsed = "lost = [d for d in drops if d.roster_id == f.loser and d.matchup_id == f.matchup_id]";
    expect(check(folderWith({ "packages/week/python/src/week/drops.py": parsed })).offenses).toEqual([]);
  });

  it("reads no test and no folder outside the source folders", () => {
    const root = folderWith({
      "apps/api/tests/test_next.py": RAW_PAIRING,
      ".claude/worktrees/old/apps/api/src/api/next.py": RAW_PAIRING,
    });
    expect(check(root)).toEqual({ files: 0, offenses: [] });
  });

  it("passes the code of this repo", () => {
    expect(check(ROOT).offenses).toEqual([]);
  });
});
