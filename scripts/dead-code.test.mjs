import { afterAll, describe, expect, it } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./python-rule.mjs";

const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function deadCode(...options) {
  const run = spawnSync("make", ["--no-print-directory", "dead-code", ...options], { cwd: ROOT, encoding: "utf8" });
  return { status: run.status, output: run.stdout + run.stderr };
}

function sourceWith(code) {
  const folder = mkdtempSync(join(tmpdir(), "dead-code-"));
  dirs.push(folder);
  writeFileSync(join(folder, "planted.py"), code);
  return folder;
}

function jobText(workflow, name) {
  const match = workflow.match(new RegExp(`^  ${name}:\n([\\s\\S]*?)(?=^  \\S|(?![\\s\\S]))`, "m"));
  expect(match, `The workflow has no job ${name}`).not.toBeNull();
  return match[1];
}

describe("the dead code check of the Python source", () => {
  it("passes the source of each Python member", () => {
    const { status, output } = deadCode();
    expect(output).not.toContain("confidence)");
    expect(status, output).toBe(0);
  });

  it("fails code after a return and names the file", () => {
    const { status, output } = deadCode(`PYTHON_SRC=${sourceWith("def planted():\n    return 1\n    never = 2\n")}`);
    expect(output).toContain("planted.py:3: unreachable code after 'return'");
    expect(status).not.toBe(0);
  });

  it("fails an unused import", () => {
    const { status, output } = deadCode(`PYTHON_SRC=${sourceWith("import json\n")}`);
    expect(output).toContain("planted.py:1: unused import 'json'");
    expect(status).not.toBe(0);
  });

  it("passes a plain unused variable, which vulture gives under 80% confidence", () => {
    const { status, output } = deadCode(`PYTHON_SRC=${sourceWith("def planted():\n    unused = 1\n    return 2\n")}`);
    expect(status, output).toBe(0);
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
