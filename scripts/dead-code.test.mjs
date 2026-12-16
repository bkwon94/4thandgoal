import { afterAll, beforeAll, describe, expect, it, setDefaultTimeout } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./python-rule.mjs";

setDefaultTimeout(30_000);

const LIMIT_SECONDS = 5;
const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function deadCode(...options) {
  const run = spawnSync("make", ["--no-print-directory", "dead-code", ...options], { cwd: ROOT, encoding: "utf8" });
  return { status: run.status, output: run.stdout + run.stderr };
}

function sourceWith(files) {
  const folder = mkdtempSync(join(tmpdir(), "dead-code-"));
  dirs.push(folder);
  for (const [name, code] of Object.entries(files)) writeFileSync(join(folder, name), code);
  return folder;
}

function jobText(workflow, name) {
  const match = workflow.match(new RegExp(`^  ${name}:\n([\\s\\S]*?)(?=^  \\S|(?![\\s\\S]))`, "m"));
  expect(match, `The workflow has no job ${name}`).not.toBeNull();
  return match[1];
}

describe("the dead code check of the Python source", () => {
  it(`passes the source of each Python member with ${LIMIT_SECONDS} s of CPU time or less`, () => {
    const run = spawnSync("bash", ["-c", "make --no-print-directory dead-code 2>&1; code=$?; times; exit $code"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    const lines = run.stdout.trim().split("\n");
    const [user, system] = lines
      .at(-1)
      .split(" ")
      .map((part) => {
        const [, minutes, seconds] = part.match(/^(\d+)m([\d.]+)s$/);
        return Number(minutes) * 60 + Number(seconds);
      });
    expect(run.stdout).not.toContain("confidence)");
    expect(run.status, run.stdout).toBe(0);
    expect(user + system).toBeLessThanOrEqual(LIMIT_SECONDS);
  });

  describe("on a planted source folder", () => {
    let planted;
    beforeAll(() => {
      planted = deadCode(
        `PYTHON_SRC=${sourceWith({
          "after_return.py": "def planted():\n    return 1\n    never = 2\n",
          "unused_import.py": "import json\n",
          "unused_variable.py": "def planted():\n    unused = 1\n    return 2\n",
        })}`,
      );
    });

    it("fails", () => {
      expect(planted.status).not.toBe(0);
    });

    it("names code after a return", () => {
      expect(planted.output).toContain("after_return.py:3: unreachable code after 'return'");
    });

    it("names an unused import", () => {
      expect(planted.output).toContain("unused_import.py:1: unused import 'json'");
    });

    it("passes a plain unused variable, which vulture gives under 80% confidence", () => {
      expect(planted.output).not.toContain("unused_variable.py");
    });
  });

  it("runs first in the scripts lane of check-fast and in each check of the root scripts", () => {
    for (const target of ["check-scripts-lane", "check-scripts"]) {
      const plan = spawnSync("make", ["-n", target], { cwd: ROOT, encoding: "utf8" }).stdout;
      expect(plan, target).toMatch(/; make --no-print-directory dead-code && bun test \.\/scripts && python3 /);
    }
  });

  it("has uv in the CI job of the root scripts", () => {
    const job = jobText(readFileSync(join(ROOT, ".github/workflows/check.yml"), "utf8"), "scripts");
    const uv = job.indexOf("uses: astral-sh/setup-uv@");
    expect(uv).toBeGreaterThan(-1);
    expect(uv).toBeLessThan(job.indexOf("run: make check-scripts\n"));
    expect(uv).toBeLessThan(job.indexOf("run: make check-scripts-lane\n"));
  });
});
