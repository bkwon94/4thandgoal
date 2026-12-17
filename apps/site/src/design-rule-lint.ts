import { spawnSync } from "node:child_process";
import { join } from "node:path";

// WARNING: Oxlint rejects a path with "..", so the lint runs from the repo root with a root-relative fixture path.
const ROOT_DIR = join(process.cwd(), "..", "..");
const OXLINT = join(process.cwd(), "node_modules", ".bin", "oxlint");

export function lintFixture(fixture: string): { status: number | null; output: string } {
  const run = spawnSync(
    OXLINT,
    ["--format", "default", `packages/design/lint/fixtures/${fixture}`],
    {
      cwd: ROOT_DIR,
      encoding: "utf8",
      env: { ...process.env, GITHUB_ACTIONS: undefined },
    },
  );
  const output = (run.stdout + run.stderr).replace(/\x1b\[[0-9;]*m/g, "");
  return { status: run.status, output };
}
