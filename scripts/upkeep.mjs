/**
 * The upkeep job: a launchd job runs `node scripts/upkeep.mjs run` each day at 18:00 (ADR 0046).
 * The map step reads `bin/verify map stale`. On a stale feature it runs the pstack skill maintain-verification-skill
 * headless in a worktree of the base. The rules step reads the brief of `scripts/corrections.mjs`. On a brief with a
 * line it runs the pstack skill correct the same way. The agent of each step opens at most one PR to the base branch.
 * The job never merges.
 *
 * Run `node scripts/upkeep.mjs <run|install|uninstall|status> [<option> ...]`.
 * - run [--dry-run] [--force] [--only map|rules] [--base <ref>]: --dry-run prints each command and calls no model. The
 *   default base is origin/main.
 * - install [--dry-run] [--label <label>] [--run-args "<args>"]: writes and loads the plist.
 * - uninstall [--label <label>] and status [--label <label>].
 * The job of the default label runs the script of the main checkout. A job of another label, such as a test job, runs
 * the script of the checkout that installs it.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const LABEL = "com.4thandgoal.upkeep";
export const SYSTEM_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
export const TOOLS_ON_PATH = ["claude", "gh", "uv", "bun", "git"];
export const STEP_LIMIT_MS = 90 * 60 * 1000;
export const MAP_FOLDER = "verify-map/";
export const SKILL_FILE = ".claude/plugin/skills/verify/SKILL.md";
export const MODEL_KEYS = ["ANTHROPIC_API_KEY", "TYPESAFE_API_KEY"];
export const DEFAULT_BASE = "origin/main";
const PSTACK = "pstack@cursor-plugins";
const LAUNCH_AGENTS = join(homedir(), "Library", "LaunchAgents");
const LOGS = join(homedir(), "Library", "Logs", "4thandgoal");

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const gitEnv = (env = process.env) =>
  Object.fromEntries(Object.entries(env).filter(([key]) => !key.startsWith("GIT_")));
const escapeXml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const strings = (values, indent) =>
  values.map((value) => `${indent}<string>${escapeXml(value)}</string>`).join("\n");

export function plistText({ label, node, root, path, log, runArgs }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${escapeXml(label)}</string>
  <key>ProgramArguments</key>
  <array>
${strings([node, join(root, "scripts", "upkeep.mjs"), "run", ...runArgs], "    ")}
  </array>
  <key>WorkingDirectory</key>
  <string>${escapeXml(root)}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${escapeXml(path)}</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>18</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>${escapeXml(log)}</string>
  <key>StandardErrorPath</key>
  <string>${escapeXml(log)}</string>
</dict>
</plist>
`;
}

export const worktreePath = (stdout) => stdout.trimEnd().split("\n").at(-1).trim();

export function parseStale(text) {
  const last = /^ok: (\d+) features?, (\d+) stale$/m.exec(text);
  if (!last) throw new Error(`bin/verify map stale printed no ok line: ${text.trim()}`);
  return { features: Number(last[1]), stale: Number(last[2]) };
}

export function mapDecision({ stale }, { force }) {
  const count = `${stale} stale features`;
  if (stale > 0) return { run: true, line: `run: map: ${count}` };
  if (force) return { run: true, line: `run: map: ${count}, forced` };
  return { run: false, line: `skip: map: ${count}` };
}

const OUTCOME = /^outcome: (clean|changed|blocked)(?::? (.*))?$/;

export function parseOutcome(text) {
  const found = text
    .split("\n")
    .map((line) => OUTCOME.exec(line.trim()))
    .filter(Boolean)
    .at(-1);
  if (!found) return { kind: "blocked", reason: "no outcome line" };
  const [, kind, rest = ""] = found;
  if (kind === "clean") return { kind };
  if (kind === "blocked") return { kind, reason: rest.trim() || "no reason given" };
  const url = /https:\/\/github\.com\/\S+\/pull\/\d+/.exec(rest)?.[0];
  return url ? { kind, url } : { kind: "blocked", reason: "changed with no PR URL" };
}

export const outcomeLine = (outcome) =>
  ({
    clean: "outcome: clean",
    changed: `outcome: changed ${outcome.url}`,
    blocked: `outcome: blocked: ${outcome.reason}`,
  })[outcome.kind];

export function allowedTools(branch) {
  return [
    "Read",
    "Edit",
    "Write",
    "Glob",
    "Grep",
    "Agent",
    "Task",
    "TodoWrite",
    "Skill",
    "Bash(bin/verify:*)",
    "Bash(git status:*)",
    "Bash(git diff:*)",
    "Bash(git log:*)",
    "Bash(git show:*)",
    "Bash(git rev-parse:*)",
    "Bash(git branch --show-current)",
    "Bash(git add:*)",
    "Bash(git commit:*)",
    `Bash(git push -u origin ${branch})`,
    "Bash(gh pr create:*)",
    "Bash(gh pr view:*)",
    "Bash(gh pr list:*)",
    "Bash(python3 scripts/names.py:*)",
    "Bash(lsof:*)",
    "Bash(ls:*)",
    "Bash(cat:*)",
    "Bash(head:*)",
    "Bash(tail:*)",
    "Bash(wc:*)",
    "Bash(grep:*)",
    "Bash(rg:*)",
    "Bash(find:*)",
    "Bash(mkdir:*)",
    "Bash(date:*)",
    "Bash(sleep:*)",
  ];
}

export const baseBranch = (base) => base.replace(/^origin\//, "");

export const fetchCommand = (base) =>
  base.startsWith("origin/") ? ["git", "fetch", "origin", baseBranch(base)] : null;

export const staleCommand = (base) => ["bin/verify", "map", "stale", "--ref", base];

export const addCommand = (branch, base) => ["python3", "-B", "scripts/worktree.py", branch, base];

const BODY_FILE = ".verify/pr-body.md";

const worktreeLines = (branch, target) => [
  `You work in a worktree of ${target} on the branch ${branch}. Run each command from the root of this worktree.`,
  "Send one command per Bash call, with no cd and no chain of commands.",
  "Give this rule to each subagent that you start.",
];

const pullRequestLines = (branch, target, firstSteps) => [
  "The repo is public. A PR title and body never name a league manager or a team.",
  `Write the PR body to the file ${BODY_FILE}.`,
  `Run python3 scripts/names.py ${BODY_FILE} "<title>".`,
  'Fix each hit, and open the PR only after "Hits: none".',
  `For changed: ${firstSteps}commit, run git push -u origin ${branch}, then gh pr create --base ${target} --head ${branch} --body-file ${BODY_FILE}. Never merge. Never force push.`,
  "End your last message with one line: outcome: clean, outcome: changed <PR URL>, or outcome: blocked: <reason>.",
];

export function mapPrompt(branch, target) {
  return [
    `/pstack:maintain-verification-skill The target is the skill 4ag:verify of this repo: ${SKILL_FILE} and its feature map ${MAP_FOLDER}.`,
    `Edit only files under ${MAP_FOLDER}. Never edit product code.`,
    `Report a fault of ${SKILL_FILE} in the PR body, and do not edit it.`,
    ...worktreeLines(branch, target),
    "Read AGENTS.md first. Check lsof before a launch, and never stop a process that you did not start.",
    "The app has no model key. Report each recipe bullet that needs an answer of Claude as out of reach, with the cause: the app has no model key.",
    ...pullRequestLines(branch, target, "run bin/verify map check, "),
  ].join("\n");
}

export function rulesPrompt(branch, target, brief) {
  return [
    "/pstack:correct The target is this repo. The brief below lists the corrections of agents in the last 7 days, one line each.",
    ...(brief.length ? brief : ["The brief has no line. Read the recent commits for the mistakes."]),
    "Prove each new check on a past mistake: run it on the file or the commit of that mistake, and show that it fails there.",
    'Add one row to the table "Rules and their checks" of AGENTS.md for each new check.',
    "Run make check-fast. It must pass.",
    "Never name a league manager or a team in a check, a test, a fixture, a commit, or the PR.",
    "In the PR body, name each mistake class with its proof on a past mistake.",
    ...worktreeLines(branch, target),
    "Read AGENTS.md first.",
    ...pullRequestLines(branch, target, ""),
  ].join("\n");
}

export const rulesTools = (branch) => [
  ...allowedTools(branch),
  "Bash(make:*)",
  "Bash(bun:*)",
  "Bash(node:*)",
  "Bash(python3:*)",
  "Bash(gh run list:*)",
  "Bash(gh run view:*)",
];

export const briefCommand = () => [process.execPath, "scripts/corrections.mjs"];

export function parseBrief(text) {
  if (!/^ok: \d+ corrections?$/m.test(text))
    throw new Error(`scripts/corrections.mjs printed no ok line: ${text.trim()}`);
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^(fix PR|red main|FAIL comment|memory): /.test(line));
  return { lines };
}

export function rulesDecision({ lines }, { force }) {
  const count = `${lines.length} corrections`;
  if (lines.length > 0) return { run: true, line: `run: rules: ${count}` };
  if (force) return { run: true, line: `run: rules: ${count}, forced` };
  return { run: false, line: `skip: rules: ${count}` };
}

export function namesOutcome(outcome, { title, body }, root = ROOT) {
  const bodyFile = join(mkdtempSync(join(tmpdir(), "upkeep-pr-body-")), "body.md");
  writeFileSync(bodyFile, body);
  const check = exec(["python3", "-B", "scripts/names.py", bodyFile, title], { cwd: root });
  rmSync(dirname(bodyFile), { recursive: true, force: true });
  if (check.out.includes("Hits: none.")) return outcome;
  if (/Hits: \d+\./.test(check.out))
    return {
      kind: "blocked",
      reason: `the PR ${outcome.url} names a manager or a team in its title or body`,
    };
  return { kind: "blocked", reason: `scripts/names.py failed on the PR ${outcome.url}` };
}

function checkNames(outcome, write) {
  if (outcome.kind !== "changed") return outcome;
  const view = step(["gh", "pr", "view", outcome.url, "--json", "title,body"], write);
  if (view.code !== 0)
    return { kind: "blocked", reason: `gh pr view failed on the PR ${outcome.url}` };
  return namesOutcome(outcome, JSON.parse(view.stdout));
}

const pstackFolder = () =>
  JSON.parse(readFileSync(join(homedir(), ".claude", "plugins", "installed_plugins.json"), "utf8"))
    .plugins[PSTACK][0].installPath;

export const claudeCommand = (
  branch,
  target,
  pstack,
  { prompt = mapPrompt(branch, target), tools = allowedTools(branch) } = {},
) => [
  "env",
  ...MODEL_KEYS.flatMap((key) => ["-u", key]),
  "claude",
  "-p",
  prompt,
  "--model",
  "opus",
  "--plugin-dir",
  pstack,
  "--permission-mode",
  "acceptEdits",
  "--output-format",
  "stream-json",
  "--verbose",
  "--allowedTools",
  ...tools,
];

const shown = (argv) =>
  argv.map((word) => (/^[\w@%+=:,./-]+$/.test(word) ? word : JSON.stringify(word))).join(" ");

function exec(argv, { cwd = ROOT } = {}) {
  const run = spawnSync(argv[0], argv.slice(1), { cwd, env: gitEnv(), encoding: "utf8" });
  return {
    code: run.status ?? 1,
    stdout: run.stdout ?? "",
    out: `${run.stdout ?? ""}${run.stderr ?? ""}`,
  };
}

function step(argv, write, options) {
  write(`$ ${shown(argv)}`);
  const result = exec(argv, options);
  for (const line of result.out.trimEnd().split("\n")) if (line) write(`  ${line}`);
  return result;
}

const today = () => {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/* One line of the log per event of the stream: each text, each tool call, each tool error, and the result. */
function streamLines(event) {
  if (event.type === "assistant")
    return (event.message?.content ?? []).flatMap((part) => {
      if (part.type === "text") return part.text.split("\n").map((line) => `  ${line}`);
      if (part.type !== "tool_use") return [];
      const input = part.input ?? {};
      const what =
        input.command ?? input.file_path ?? input.pattern ?? input.skill ?? input.description ?? "";
      return [`  tool: ${part.name} ${String(what).split("\n")[0]}`];
    });
  if (event.type === "user")
    return (event.message?.content ?? [])
      .filter((part) => part.type === "tool_result" && part.is_error)
      .map((part) => {
        const text = typeof part.content === "string" ? part.content : JSON.stringify(part.content);
        return `  tool error: ${text.split("\n")[0].slice(0, 300)}`;
      });
  if (event.type === "result") return [`  result: ${event.subtype}, ${event.num_turns} turns`];
  return [];
}

function runAgent(argv, cwd, write) {
  return new Promise((done) => {
    const child = spawn(argv[0], argv.slice(1), {
      cwd,
      env: gitEnv(),
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let result = "";
    let rest = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      process.kill(-child.pid, "SIGTERM");
    }, STEP_LIMIT_MS);
    child.stdout.on("data", (chunk) => {
      const lines = (rest + chunk).split("\n");
      rest = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        let event;
        try {
          event = JSON.parse(line);
        } catch {
          write(`  ${line}`);
          continue;
        }
        for (const each of streamLines(event)) write(each);
        if (event.type === "result") result = event.result ?? "";
      }
    });
    child.stderr.on("data", (chunk) => {
      for (const line of String(chunk).trimEnd().split("\n")) write(`  stderr: ${line}`);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      done({
        code: 1,
        result: `outcome: blocked: the agent did not start: ${error.message}`,
        timedOut,
      });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code, result, timedOut });
    });
  });
}

async function mapStep({ dryRun, force, base }, write) {
  const stale = step(staleCommand(base), write);
  if (stale.code !== 0)
    return { models: 0, outcome: { kind: "blocked", reason: "bin/verify map stale failed" } };
  const decision = mapDecision(parseStale(stale.out), { force });
  write(decision.line);
  if (!decision.run) return { models: 0 };
  return agentStep("map", { dryRun, base }, write, (branch, target) =>
    claudeCommand(branch, target, pstackFolder()),
  );
}

async function rulesStep({ dryRun, force, base }, write) {
  const made = step(briefCommand(), write);
  if (made.code !== 0)
    return { models: 0, outcome: { kind: "blocked", reason: "scripts/corrections.mjs failed" } };
  const brief = parseBrief(made.out);
  const decision = rulesDecision(brief, { force });
  write(decision.line);
  if (!decision.run) return { models: 0 };
  return agentStep("rules", { dryRun, base }, write, (branch, target) =>
    claudeCommand(branch, target, pstackFolder(), {
      prompt: rulesPrompt(branch, target, brief.lines),
      tools: rulesTools(branch),
    }),
  );
}

async function agentStep(name, { dryRun, base }, write, agentFor) {
  const branch = `upkeep-${name}-${today()}`;
  const add = addCommand(branch, base);
  const agent = agentFor(branch, baseBranch(base));
  if (dryRun) {
    for (const argv of [add, agent]) write(`$ ${shown(argv)}`);
    write(`skip: ${name}: dry run, no model call`);
    return { models: 0 };
  }
  const added = step(add, write);
  if (added.code !== 0)
    return { models: 0, outcome: { kind: "blocked", reason: "scripts/worktree.py failed" } };
  const tree = worktreePath(added.stdout);
  write(`$ ${shown(agent)}`);
  const run = await runAgent(agent, tree, write);
  const outcome = run.timedOut
    ? { kind: "blocked", reason: "time limit" }
    : checkNames(parseOutcome(run.result), write);
  if (outcome.kind !== "changed")
    step(["python3", "-B", "scripts/worktree.py", "--remove", branch, "--force"], write);
  if (outcome.kind === "clean") step(["git", "branch", "-D", branch], write);
  return { models: 1, outcome };
}

export function queuePlan(name, reason, { dryRun, force }) {
  const argv = [
    "python3",
    "-B",
    "scripts/queue.py",
    "add",
    "Bugs",
    `The upkeep step ${name} is blocked`,
    "--description",
    `${reason}. Log: ${LOGS}/${LABEL}.log`,
  ];
  if (force) return { send: false, line: `not sent: forced run: $ ${shown(argv)}` };
  if (dryRun) return { send: false, line: `$ ${shown(argv)}` };
  return { send: true, argv };
}

const STEPS = { map: mapStep, rules: rulesStep };
export const STEP_NAMES = Object.keys(STEPS);

async function runCommand({ "dry-run": dryRun, force, only, base }, write) {
  const names = only ? [only] : Object.keys(STEPS);
  const unknown = names.filter((name) => !STEPS[name]);
  if (unknown.length) {
    write(
      `fail: unknown step ${unknown.join(", ")}. The steps are ${Object.keys(STEPS).join(", ")}.`,
    );
    return 2;
  }
  const fetch = fetchCommand(base);
  if (fetch && dryRun) write(`$ ${shown(fetch)}`);
  else if (fetch && step(fetch, write).code !== 0) {
    write(`fail: ${shown(fetch)} failed`);
    return 1;
  }
  let models = 0;
  let blocked = 0;
  for (const name of names) {
    const result = await STEPS[name]({ dryRun, force, base }, write);
    models += result.models;
    if (!result.outcome) continue;
    write(outcomeLine(result.outcome));
    if (result.outcome.kind !== "blocked") continue;
    blocked += 1;
    const queue = queuePlan(name, result.outcome.reason, { dryRun, force });
    if (queue.send) step(queue.argv, write);
    else write(queue.line);
  }
  if (blocked) {
    write(`fail: upkeep, ${plural(models, "model call")}, ${blocked} blocked`);
    return 1;
  }
  write(`ok: upkeep, ${plural(models, "model call")}`);
  return 0;
}

const domain = () => `gui/${process.getuid()}`;
const plistPath = (label) => join(LAUNCH_AGENTS, `${label}.plist`);
const mainCheckout = () =>
  dirname(
    execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
      cwd: ROOT,
      env: gitEnv(),
      encoding: "utf8",
    }).trim(),
  );

function jobPath() {
  const folders = [dirname(process.execPath)];
  for (const tool of TOOLS_ON_PATH) {
    const found = exec(["/usr/bin/which", tool]).out.trim();
    if (!found) throw new Error(`${tool} is not on PATH, and the job needs it`);
    folders.push(dirname(found));
  }
  return [...new Set([...folders, ...SYSTEM_PATH.split(":")])].join(":");
}

function installCommand({ label, "dry-run": dryRun, "run-args": runArgs }, write) {
  if (Number(process.versions.node.split(".")[0]) < 24) {
    write(`fail: the job needs Node 24 or later, and this is Node ${process.versions.node}`);
    return 1;
  }
  const job = {
    label,
    node: process.execPath,
    root: label === LABEL ? mainCheckout() : ROOT,
    path: jobPath(),
    log: join(LOGS, `${label}.log`),
    runArgs: runArgs ? runArgs.split(" ").filter(Boolean) : [],
  };
  const text = plistText(job);
  if (dryRun) {
    write(text.trimEnd());
    write("ok: dry run, no file written");
    return 0;
  }
  mkdirSync(LOGS, { recursive: true });
  mkdirSync(LAUNCH_AGENTS, { recursive: true });
  exec(["launchctl", "bootout", `${domain()}/${label}`]);
  writeFileSync(plistPath(label), text);
  const loaded = step(["launchctl", "bootstrap", domain(), plistPath(label)], write);
  if (loaded.code !== 0) {
    write(`fail: launchctl bootstrap exited ${loaded.code}`);
    return 1;
  }
  write(`ok: the job ${label} is loaded, log in ${job.log}`);
  return 0;
}

function uninstallCommand({ label }, write) {
  step(["launchctl", "bootout", `${domain()}/${label}`], write);
  rmSync(plistPath(label), { force: true });
  write(`ok: the job ${label} is removed`);
  return 0;
}

export const isLoaded = (label) => exec(["launchctl", "print", `${domain()}/${label}`]).code === 0;

function statusCommand({ label }, write) {
  if (isLoaded(label)) {
    write("ok: the upkeep job is loaded");
    return 0;
  }
  write("warning: the upkeep job is not loaded");
  return 1;
}

const COMMANDS = {
  run: runCommand,
  install: installCommand,
  uninstall: uninstallCommand,
  status: statusCommand,
};

const joinRunArgs = (argv) =>
  argv.flatMap((word, index) => {
    if (argv[index - 1] === "--run-args") return [];
    return word === "--run-args" ? [`--run-args=${argv[index + 1] ?? ""}`] : [word];
  });

export function parseCli(argv) {
  const { values, positionals } = parseArgs({
    args: joinRunArgs(argv),
    allowPositionals: true,
    options: {
      "dry-run": { type: "boolean", default: false },
      force: { type: "boolean", default: false },
      only: { type: "string" },
      label: { type: "string", default: LABEL },
      "run-args": { type: "string" },
      base: { type: "string", default: DEFAULT_BASE },
    },
  });
  return { command: positionals[0], values };
}

export async function main(argv, write = (line) => console.log(line)) {
  const { command, values } = parseCli(argv);
  if (!COMMANDS[command]) {
    write(`fail: the commands are ${Object.keys(COMMANDS).join(", ")}`);
    return 2;
  }
  return COMMANDS[command](values, write);
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
