import { spawnSync } from "node:child_process";

// WARNING: bun test --changed follows only imports, so a change to these files, which no test imports, must run the full suite.
export const FULL_SUITE_FILES = [
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "apps/site/package.json",
  "packages/*/site/package.json",
  ".bun-version",
  "apps/site/bunfig.toml",
  "apps/site/test/",
  "apps/site/tsconfig.json",
  ".oxlintrc.json",
  "packages/design/lint/",
  "apps/site/scripts/bun-test.mjs",
  "apps/site/scripts/test-scope.mjs",
  ".github/workflows/check.yml",
];

function patternOf(entry) {
  const escaped = entry.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]+");
  return new RegExp(entry.endsWith("/") ? `^${escaped}` : `^${escaped}$`);
}

const FULL_SUITE_PATTERNS = FULL_SUITE_FILES.map(patternOf);

export function needsFullSuite(changedFiles) {
  return changedFiles.some((file) => FULL_SUITE_PATTERNS.some((pattern) => pattern.test(file)));
}

export const LOCAL_WORKERS = 3;
export function workerCount({ env, cores }) {
  if (env.BUN_TEST_WORKERS) return env.BUN_TEST_WORKERS;
  return String(env.CI ? cores : LOCAL_WORKERS);
}

export const TIMINGS_FILE = "bun-test-timings.json";

export function shardArg(value) {
  if (value === undefined || value === "") return [];
  const match = /^(\d+)\/(\d+)$/.exec(value);
  const current = match ? Number(match[1]) : 0;
  const total = match ? Number(match[2]) : 0;
  if (current < 1 || current > total) {
    throw new Error(
      `BUN_TEST_SHARD must be <current>/<total>, with 1 <= current <= total, not "${value}".`,
    );
  }
  return [`--shard=${current}/${total}`, `--timings=${TIMINGS_FILE}`];
}

export function scopeArgs({ base, changedFiles }) {
  if (base === undefined || base === "") return [];
  if (changedFiles === null || needsFullSuite(changedFiles)) return [];
  return [`--changed=${base}`];
}

export function testRuns({ base, changedFiles, files, onlyFiles, folders }) {
  const fromSite = files.map((file) =>
    file.startsWith("apps/site/") ? `./${file.slice("apps/site/".length)}` : `../../${file}`,
  );
  const fileRuns = fromSite.length > 0 ? [fromSite] : [];
  if (onlyFiles) return fileRuns;
  const scope = scopeArgs({ base, changedFiles });
  return scope.length === 0 ? [folders] : [[...scope, ...folders], ...fileRuns];
}

export function changedFilesSince(base) {
  const diff = spawnSync("git", ["diff", "--name-only", "--no-renames", base, "--"], {
    cwd: import.meta.dirname,
    encoding: "utf8",
  });
  if (diff.status !== 0) return null;
  return diff.stdout.split("\n").filter((line) => line !== "");
}
