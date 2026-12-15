/**
 * The corrections brief: each correction of agents in the window, one line per correction.
 * The rules step of scripts/upkeep.mjs gives it to /pstack:correct (ADR 0046).
 *
 * Run `node scripts/corrections.mjs [--since <YYYY-MM-DD>] [--until <YYYY-MM-DD>] [--memory <folder>]`.
 * The window runs from the start of --since to the end of --until, in UTC. The default is the last 7 days.
 */
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const MEMORY = join(homedir(), ".claude", "projects", "-Users-brian-kwon-repos-4thandgoal", "memory");
export const BRIAN = "bkwon94";
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const day = (time) => new Date(time).toISOString().slice(0, 10);

export function defaultWindow(now = new Date()) {
  const until = day(now);
  return { since: day(Date.parse(until) - 6 * DAY_MS), until };
}

export function parseWindow({ since, until }) {
  for (const [flag, value] of [["--since", since], ["--until", until]])
    if (!DATE.test(value ?? "")) throw new Error(`${flag} takes a date as YYYY-MM-DD, not ${value}`);
  return { since, until, start: Date.parse(`${since}T00:00:00Z`), end: Date.parse(`${until}T00:00:00Z`) + DAY_MS };
}

const inWindow = (time, { start, end }) => {
  const at = typeof time === "number" ? time : Date.parse(time);
  return at >= start && at < end;
};

export const prCommand = ({ since, until }) => [
  "gh", "pr", "list", "--state", "merged", "--search", `merged:${since}..${until}`,
  "--json", "number,title,headRefName,mergedAt", "--limit", "1000",
];

export const runCommand = ({ since, until }) => [
  "gh", "run", "list", "--branch", "main", "--workflow", "check.yml", "--created", `${since}..${until}`,
  "--json", "conclusion,createdAt,headSha", "--limit", "1000",
];

export const commentCommand = ({ since }) => [
  "gh", "api", "--paginate", `repos/{owner}/{repo}/issues/comments?since=${since}T00:00:00Z&per_page=100`,
  "--jq", ".[] | {login: .user.login, created_at, issue_url, body}",
];

export const fixPrLines = (text, window) =>
  JSON.parse(text)
    .filter((pr) => pr.headRefName.startsWith("bug-") && inWindow(pr.mergedAt, window))
    .map((pr) => `fix PR: #${pr.number} ${pr.title}`);

export const redMainLines = (text, window) =>
  JSON.parse(text)
    .filter((run) => run.conclusion === "failure" && inWindow(run.createdAt, window))
    .map((run) => `red main: ${day(run.createdAt)} ${run.headSha.slice(0, 8)}`);

function verdictFails(body) {
  const lines = body.split(/\r?\n/).map((line) => line.trim());
  const heading = lines.findIndex((line) => /^test verdicts$/i.test(line));
  if (heading < 0) return [];
  return lines
    .slice(heading + 1)
    .map((line) => /^AT-(\d+):\s*FAIL\b/.exec(line)?.[1])
    .filter(Boolean);
}

export function failCommentLines(text, window) {
  const lines = text
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line))
    .filter((comment) => comment.login === BRIAN && inWindow(comment.created_at, window))
    .flatMap((comment) => {
      const pr = /\/issues\/(\d+)$/.exec(comment.issue_url)[1];
      return verdictFails(comment.body).map((test) => `FAIL comment: #${pr} AT-${test}`);
    });
  return [...new Set(lines)];
}

function frontmatter(text) {
  const found = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!found) return null;
  const field = (key) =>
    new RegExp(`^\\s*${key}:\\s*(.+)$`, "m").exec(found[1])?.[1].trim().replace(/^"(.*)"$/, "$1");
  return { name: field("name"), description: field("description"), type: field("type") };
}

export function memoryLines(folder, window) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) => join(folder, file))
    .filter((path) => inWindow(statSync(path).mtimeMs, window))
    .map((path) => frontmatter(readFileSync(path, "utf8")))
    .filter((memory) => memory?.type === "feedback")
    .map((memory) => `memory: ${memory.name}: ${memory.description}`);
}

const gitEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));

async function gh(argv) {
  const { stdout } = await promisify(execFile)(argv[0], argv.slice(1), {
    cwd: ROOT,
    env: gitEnv(),
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}

export async function brief(window, memory) {
  const [prs, runs, comments] = await Promise.all(
    [prCommand, runCommand, commentCommand].map((command) => gh(command(window))),
  );
  return [
    ...fixPrLines(prs, window),
    ...redMainLines(runs, window),
    ...failCommentLines(comments, window),
    ...memoryLines(memory, window),
  ];
}

export async function main(argv, write = (line) => console.log(line)) {
  const { values } = parseArgs({
    args: argv,
    options: { since: { type: "string" }, until: { type: "string" }, memory: { type: "string", default: MEMORY } },
  });
  const fallback = defaultWindow();
  let window;
  try {
    window = parseWindow({ since: values.since ?? fallback.since, until: values.until ?? fallback.until });
  } catch (error) {
    write(`fail: ${error.message}`);
    return 2;
  }
  let lines;
  try {
    lines = await brief(window, values.memory);
  } catch (error) {
    write(`fail: ${String(error.stderr || error.message).trim().split("\n")[0]}`);
    return 1;
  }
  for (const line of lines) write(line);
  write(`ok: ${lines.length} corrections`);
  return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
