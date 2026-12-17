import { describe, expect, it } from "bun:test";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addCommand,
  allowedTools,
  baseBranch,
  briefCommand,
  parseBrief,
  rulesDecision,
  rulesPrompt,
  rulesTools,
  STEP_NAMES,
  claudeCommand,
  fetchCommand,
  LABEL,
  mapDecision,
  mapPrompt,
  namesOutcome,
  ROOT,
  staleCommand,
  worktreePath,
  parseCli,
  parseOutcome,
  parseStale,
  plistText,
  queuePlan,
  main,
  USAGE,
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
  it("starts node scripts/upkeep.mjs run of the main checkout each day at 18:00, with its own PATH and log", () => {
    const text = plistText(JOB);
    expect(text).toStartWith('<?xml version="1.0" encoding="UTF-8"?>');
    expect(text).toContain("<key>Label</key>\n  <string>com.4thandgoal.upkeep</string>");
    expect(text).toContain(
      "<key>ProgramArguments</key>\n  <array>\n    <string>/Users/me/.nvm/versions/node/v24.15.0/bin/node</string>\n    <string>/Users/me/repos/4thandgoal/scripts/upkeep.mjs</string>\n    <string>run</string>\n  </array>",
    );
    expect(text).toContain(
      "<key>StartCalendarInterval</key>\n  <dict>\n    <key>Hour</key>\n    <integer>18</integer>\n    <key>Minute</key>\n    <integer>0</integer>\n  </dict>",
    );
    expect(text).not.toContain("Weekday");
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

  it("allows the name check of the PR title and body", () => {
    expect(allowedTools("upkeep-map-2026-12-16")).toContain("Bash(python3 scripts/names.py:*)");
  });

  it("ends each prefix rule at the end of a word, because claude matches a prefix by whole words", () => {
    const prefixes = [...allowedTools("upkeep-map-2026-12-16"), ...rulesTools("upkeep-rules-2026-12-16")]
      .map((tool) => /^Bash\((.+):\*\)$/.exec(tool)?.[1])
      .filter(Boolean);
    expect(prefixes.filter((prefix) => !/\w$/.test(prefix))).toEqual([]);
  });
});

describe("the base of a run", () => {
  it("is origin/main by default, and --base sets it", () => {
    expect(parseCli(["run"]).values.base).toBe("origin/main");
    expect(parseCli(["run", "--base", "upkeep-loop-pr-5"]).values.base).toBe("upkeep-loop-pr-5");
  });

  it("names the branch that the PR of a step targets", () => {
    expect(baseBranch("origin/main")).toBe("main");
    expect(baseBranch("origin/upkeep-loop-pr-5")).toBe("upkeep-loop-pr-5");
    expect(baseBranch("upkeep-loop-pr-5")).toBe("upkeep-loop-pr-5");
  });

  it("fetches a remote base, and reads the stale signal and starts the worktree from the base", () => {
    expect(fetchCommand("origin/main")).toEqual(["git", "fetch", "origin", "main"]);
    expect(fetchCommand("upkeep-loop-pr-5")).toBeNull();
    expect(staleCommand("upkeep-loop-pr-5")).toEqual([
      "bin/verify",
      "map",
      "stale",
      "--ref",
      "upkeep-loop-pr-5",
    ]);
    expect(addCommand("upkeep-map-2026-12-16", "upkeep-loop-pr-5")).toEqual([
      "python3",
      "-B",
      "scripts/worktree.py",
      "upkeep-map-2026-12-16",
      "upkeep-loop-pr-5",
    ]);
  });
});

describe("the prompt of the map step", () => {
  const prompt = mapPrompt("upkeep-map-2026-12-16", "main");

  it("limits the edits to verify-map/ and sends a fault of SKILL.md to the PR body", () => {
    expect(prompt).toContain("Edit only files under verify-map/.");
    expect(prompt).toContain(
      "Report a fault of .claude/plugin/skills/verify/SKILL.md in the PR body, and do not edit it.",
    );
  });

  it("asks for one command per Bash call, with no cd and no chain, also from each subagent", () => {
    expect(prompt).toContain(
      "Send one command per Bash call, with no cd and no chain of commands.",
    );
    expect(prompt).toContain("Give this rule to each subagent that you start.");
  });

  it("reports a recipe bullet that needs an answer of Claude as out of reach", () => {
    expect(prompt).toContain(
      "The app has no model key. Report each recipe bullet that needs an answer of Claude as out of reach, with the cause: the app has no model key.",
    );
  });

  it("checks the PR title and body for a name before it opens the PR", () => {
    expect(prompt).toContain("Write the PR body to the file .verify/pr-body.md.");
    expect(prompt).toContain('Run python3 scripts/names.py .verify/pr-body.md "<title>".');
    expect(prompt).toContain('Fix each hit, and open the PR only after "Hits: none".');
    expect(prompt).toContain("--body-file .verify/pr-body.md");
  });

  it("opens the PR on the base branch and ends with one outcome line", () => {
    expect(prompt).toContain("gh pr create --base main --head upkeep-map-2026-12-16");
    expect(prompt.split("\n").at(-1)).toBe(
      "End your last message with one line: outcome: clean, outcome: changed <PR URL>, or outcome: blocked: <reason>.",
    );
  });
});

describe("the headless claude of the map step", () => {
  it("runs with no model key, so the app that it launches has none", () => {
    const argv = claudeCommand("upkeep-map-2026-12-16", "main", "/pstack");
    expect(argv.slice(0, 6)).toEqual([
      "env",
      "-u",
      "ANTHROPIC_API_KEY",
      "-u",
      "TYPESAFE_API_KEY",
      "claude",
    ]);
    expect(argv).toContain("opus");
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

describe("the name check of a changed step", () => {
  const root = mkdtempSync(join(tmpdir(), "upkeep-names-"));
  mkdirSync(join(root, "scripts"));
  copyFileSync(join(ROOT, "scripts", "names.py"), join(root, "scripts", "names.py"));
  mkdirSync(join(root, "clients", "test", "data", "2026"), { recursive: true });
  writeFileSync(
    join(root, "clients", "test", "data", "2026", "users.json"),
    JSON.stringify([{ display_name: "Zed Quill", metadata: { team_name: "Gravel Owls" } }]),
  );
  const url = "https://github.com/bkwon94/4thandgoal/pull/185";
  const changed = { kind: "changed", url };

  it("blocks a PR whose body names a team", () => {
    const pr = { title: "docs(verify-map): refresh the feature map", body: "## Why\nThe Gravel Owls page moved." };
    expect(namesOutcome(changed, pr, root)).toEqual({
      kind: "blocked",
      reason: `the PR ${url} names a manager or a team in its title or body`,
    });
  });

  it("keeps a PR with no name as changed", () => {
    const pr = { title: "docs(verify-map): refresh the feature map", body: "## Why\nThe standings page moved." };
    expect(namesOutcome(changed, pr, root)).toEqual(changed);
  });
});

describe("the rules step", () => {
  const BRIEF = "fix PR: #158 Count the Judge rounds only after the last change of the test file\nred main: 2026-12-11 b81f8df9\nok: 2 corrections\n";

  it("runs after the map step, and --only rules chooses it", () => {
    expect(STEP_NAMES).toEqual(["map", "rules"]);
    expect(parseCli(["run", "--only", "rules"]).values.only).toBe("rules");
  });

  it("reads the brief of scripts/corrections.mjs with node", () => {
    expect(briefCommand().slice(1)).toEqual(["scripts/corrections.mjs"]);
    expect(briefCommand()[0]).toBe(process.execPath);
  });

  it("skips an empty brief and calls no model", () => {
    const brief = parseBrief("ok: 0 corrections\n");
    expect(brief).toEqual({ lines: [] });
    expect(rulesDecision(brief, { force: false })).toEqual({
      run: false,
      line: "skip: rules: 0 corrections",
    });
  });

  it("runs on a brief with a line, and on an empty brief with --force", () => {
    const brief = parseBrief(BRIEF);
    expect(brief.lines).toHaveLength(2);
    expect(rulesDecision(brief, { force: false })).toEqual({ run: true, line: "run: rules: 2 corrections" });
    expect(rulesDecision({ lines: [] }, { force: true })).toEqual({
      run: true,
      line: "run: rules: 0 corrections, forced",
    });
  });

  it("throws on a brief with no ok line", () => {
    expect(() => parseBrief("fail: gh auth")).toThrow("scripts/corrections.mjs printed no ok line");
  });

  it("puts each line of the brief in the prompt of /pstack:correct", () => {
    const prompt = rulesPrompt("upkeep-rules-2026-12-16", "main", parseBrief(BRIEF).lines);
    expect(prompt).toStartWith("/pstack:correct");
    expect(prompt).toContain("fix PR: #158 Count the Judge rounds only after the last change of the test file");
    expect(prompt).toContain("red main: 2026-12-11 b81f8df9");
  });

  it("asks for a proof on a past mistake, a row of the rule table, make check-fast, and no name", () => {
    const prompt = rulesPrompt("upkeep-rules-2026-12-16", "main", ["red main: 2026-12-11 b81f8df9"]);
    expect(prompt).toContain("Prove each new check on a past mistake");
    expect(prompt).toContain('Add one row to the table "Rules and their checks" of AGENTS.md for each new check.');
    expect(prompt).toContain("Run make check-fast.");
    expect(prompt).toContain("Never name a league manager or a team");
    expect(prompt).toContain("Run python3 scripts/names.py .verify/pr-body.md");
    expect(prompt).toContain("gh pr create --base main --head upkeep-rules-2026-12-16");
    expect(prompt.split("\n").at(-1)).toBe(
      "End your last message with one line: outcome: clean, outcome: changed <PR URL>, or outcome: blocked: <reason>.",
    );
  });

  it("lets the agent run make check-fast, the checks, and the CI runs, with no merge and no force push", () => {
    const tools = rulesTools("upkeep-rules-2026-12-16");
    for (const rule of ["make", "bun", "node", "python3", "gh run list", "gh run view"])
      expect(tools).toContain(`Bash(${rule}:*)`);
    expect(tools).toContain("Bash(git push -u origin upkeep-rules-2026-12-16)");
    for (const tool of tools) {
      expect(tool).not.toContain("gh pr merge");
      expect(tool).not.toContain("--force");
    }
  });

  it("starts claude with the prompt and the tools of the rules step", () => {
    const prompt = rulesPrompt("upkeep-rules-2026-12-16", "main", ["red main: 2026-12-11 b81f8df9"]);
    const argv = claudeCommand("upkeep-rules-2026-12-16", "main", "/pstack", {
      prompt,
      tools: rulesTools("upkeep-rules-2026-12-16"),
    });
    expect(argv).toContain(prompt);
    expect(argv).toContain("Bash(make:*)");
  });
});

describe("the queue task of a blocked step", () => {
  const SENT = [
    "python3",
    "-B",
    "scripts/queue.py",
    "add",
    "Bugs",
    "The upkeep step rules is blocked",
    "--description",
  ];

  it("is sent on a run with no --force", () => {
    const plan = queuePlan("rules", "time limit", { dryRun: false, force: false });
    expect(plan.send).toBe(true);
    expect(plan.argv.slice(0, SENT.length)).toEqual(SENT);
    expect(plan.argv.at(-1)).toStartWith("time limit. Log: ");
  });

  it("is printed and not sent on a forced run, which is a test by hand", () => {
    const plan = queuePlan("rules", "time limit", { dryRun: false, force: true });
    expect(plan.send).toBe(false);
    expect(plan.line).toStartWith("not sent: forced run: $ python3 -B scripts/queue.py add Bugs");
  });

  it("is printed and not sent on a dry run", () => {
    const plan = queuePlan("rules", "time limit", { dryRun: true, force: false });
    expect(plan.send).toBe(false);
    expect(plan.line).toStartWith("$ python3 -B scripts/queue.py add Bugs");
  });
});

describe("a bad command", () => {
  it("prints the commands and the usage, and exits 2", async () => {
    const lines = [];
    expect(await main(["bogus"], (line) => lines.push(line))).toBe(2);
    expect(lines).toEqual(["fail: the commands are run, install, uninstall, status", ...USAGE]);
  });
});
