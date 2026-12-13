import { describe, expect, it } from "bun:test";
import {
  allowedTools,
  LABEL,
  mapDecision,
  worktreePath,
  parseCli,
  parseOutcome,
  parseStale,
  plistText,
} from "./upkeep.mjs";

const JOB = {
  label: LABEL,
  node: "/Users/me/.nvm/versions/node/v24.15.0/bin/node",
  root: "/Users/me/repos/4thandgoal",
  path: "/Users/me/.local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",
  log: "/Users/me/Library/Logs/4thandgoal/com.4thandgoal.upkeep.log",
  runArgs: [],
};

describe("the plist of the upkeep job", () => {
  it("starts node scripts/upkeep.mjs run of the main checkout each Wednesday at 18:00, with its own PATH and log", () => {
    const text = plistText(JOB);
    expect(text).toStartWith('<?xml version="1.0" encoding="UTF-8"?>');
    expect(text).toContain("<key>Label</key>\n  <string>com.4thandgoal.upkeep</string>");
    expect(text).toContain(
      "<key>ProgramArguments</key>\n  <array>\n    <string>/Users/me/.nvm/versions/node/v24.15.0/bin/node</string>\n    <string>/Users/me/repos/4thandgoal/scripts/upkeep.mjs</string>\n    <string>run</string>\n  </array>",
    );
    expect(text).toContain(
      "<key>StartCalendarInterval</key>\n  <dict>\n    <key>Weekday</key>\n    <integer>3</integer>\n    <key>Hour</key>\n    <integer>18</integer>\n    <key>Minute</key>\n    <integer>0</integer>\n  </dict>",
    );
    expect(text).toContain(`<key>PATH</key>\n    <string>${JOB.path}</string>`);
    expect(text).toContain(
      "<key>WorkingDirectory</key>\n  <string>/Users/me/repos/4thandgoal</string>",
    );
    expect(text).toContain(`<key>StandardOutPath</key>\n  <string>${JOB.log}</string>`);
  });

  it("adds the run arguments of a test job after run", () => {
    const text = plistText({ ...JOB, label: "com.4thandgoal.upkeep-test", runArgs: ["--dry-run"] });
    expect(text).toContain("<string>run</string>\n    <string>--dry-run</string>\n  </array>");
    expect(text).toContain("<string>com.4thandgoal.upkeep-test</string>");
  });
});

describe("the map step", () => {
  it("skips a fresh map and calls no model", () => {
    const stale = parseStale(
      "fresh: Front door\nno globs: Weekly build\nok: 8 features, 0 stale\n",
    );
    expect(stale).toEqual({ features: 8, stale: 0 });
    expect(mapDecision(stale, { force: false })).toEqual({
      run: false,
      line: "skip: map: 0 stale features",
    });
  });

  it("runs on a stale map, and on a fresh map with --force", () => {
    const stale = parseStale("stale: The Race: 1 commits\nok: 8 features, 1 stale");
    expect(mapDecision(stale, { force: false })).toEqual({
      run: true,
      line: "run: map: 1 stale features",
    });
    expect(mapDecision({ features: 8, stale: 0 }, { force: true })).toEqual({
      run: true,
      line: "run: map: 0 stale features, forced",
    });
  });

  it("throws on stale output with no ok line", () => {
    expect(() => parseStale("fail: no map")).toThrow("bin/verify map stale printed no ok line");
  });
});

describe("the outcome of a step", () => {
  it("reads each outcome line", () => {
    expect(parseOutcome("I drove 8 features.\noutcome: clean")).toEqual({ kind: "clean" });
    expect(
      parseOutcome(
        "Opened the PR.\noutcome: changed https://github.com/bkwon94/4thandgoal/pull/170\n",
      ),
    ).toEqual({ kind: "changed", url: "https://github.com/bkwon94/4thandgoal/pull/170" });
    expect(parseOutcome("outcome: blocked: doctor failed twice")).toEqual({
      kind: "blocked",
      reason: "doctor failed twice",
    });
  });

  it("reads a missing outcome line, and a changed line with no PR URL, as blocked", () => {
    expect(parseOutcome("I drove 8 features.")).toEqual({
      kind: "blocked",
      reason: "no outcome line",
    });
    expect(parseOutcome("outcome: changed")).toEqual({
      kind: "blocked",
      reason: "changed with no PR URL",
    });
  });
});

describe("the tool list of the headless run", () => {
  it("holds no merge and no force push", () => {
    const tools = allowedTools("upkeep-map-2026-12-16");
    expect(tools).toContain("Bash(git push -u origin upkeep-map-2026-12-16)");
    for (const tool of tools) {
      expect(tool).not.toContain("gh pr merge");
      expect(tool).not.toContain("--force");
      expect(tool).not.toContain(" -f");
      expect(tool).not.toContain("+");
    }
    expect(tools.some((tool) => /^Bash\(git push(:|\))/.test(tool))).toBe(false);
  });
});

describe("the command line", () => {
  it("takes run arguments that start with a dash", () => {
    const { command, values } = parseCli([
      "install",
      "--label",
      "com.4thandgoal.upkeep-test",
      "--run-args",
      "--dry-run",
    ]);
    expect(command).toBe("install");
    expect(values.label).toBe("com.4thandgoal.upkeep-test");
    expect(values["run-args"]).toBe("--dry-run");
    expect(values["dry-run"]).toBe(false);
  });
});

describe("the worktree of a step", () => {
  it("reads the path from the last line of the stdout of scripts/worktree.py", () => {
    const stdout =
      "Run: pnpm install --frozen-lockfile\nDone in 3s\nRun: uv sync --all-packages\n/Users/me/repos/4thandgoal/.claude/worktrees/upkeep-map-2026-12-16\n";
    expect(worktreePath(stdout)).toBe(
      "/Users/me/repos/4thandgoal/.claude/worktrees/upkeep-map-2026-12-16",
    );
  });
});
