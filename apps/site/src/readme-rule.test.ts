import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { describe, expect, it } from "bun:test";
import { type Offense, report } from "./rule-report";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");
const PACKAGES = join(ROOT, "..", "..", "packages");

const HEADINGS = ["## Knows", "## Ports", "## Does not do"];
const MAX_LINES = 24;

const RULE = `each package folder holds a README of under ${MAX_LINES + 1} lines with the headings Knows, Ports, and Does not do`;
const RULES_FILE_RULE =
  "no CLAUDE.md or AGENTS.md sits below the repo root, except one of each at the top of each app";
const RULES_FILES = ["CLAUDE.md", "AGENTS.md"];
const APP_RULES_FILE = /^apps\/[^/]+\/(CLAUDE|AGENTS)\.md$/;
const ADR = "docs/adr/0016-the-rules-are-checks.md";

function subfolders(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "node_modules")
    .map((entry) => join(dir, entry.name));
}

function packageFolders(): string[] {
  const components = join(SRC, "components");
  const lib = join(SRC, "lib");
  const packages = subfolders(PACKAGES);
  const siteFolders = packages.flatMap((dir) => subfolders(join(dir, "site")));
  const hooks = existsSync(join(SRC, "hooks")) ? [join(SRC, "hooks")] : [];
  return [
    ...subfolders(components),
    lib,
    ...subfolders(lib),
    ...hooks,
    ...packages,
    ...siteFolders,
  ];
}

function readFolder(dir: string): { path: string; source: string | null } {
  const file = join(dir, "README.md");
  return {
    path: relative(ROOT, file),
    source: existsSync(file) ? readFileSync(file, "utf8") : null,
  };
}

function offenses(path: string, source: string | null): Offense[] {
  const at = { path, line: 1, rule: RULE, adr: ADR };
  if (source === null) {
    return [
      {
        ...at,
        ruleId: "readme/missing",
        what: `${path.slice(0, -"/README.md".length)} holds no README.md.`,
        fix: "add a README.md with a one-line title and the headings Knows, Ports, and Does not do.",
      },
    ];
  }
  const found: Offense[] = [];
  const lines = source.replace(/\n$/, "").split("\n");
  const headings = lines.filter((line) => line.startsWith("#"));
  const titled = headings.length > 0 && headings[0].startsWith("# ");
  if (!titled || headings.slice(1).join("\n") !== HEADINGS.join("\n")) {
    found.push({
      ...at,
      ruleId: "readme/headings",
      what: `${basename(path)} has the headings ${headings.join(", ") || "none"}.`,
      fix: "write a one-line title, then exactly ## Knows, ## Ports, and ## Does not do, in that order.",
    });
  }
  if (lines.length > MAX_LINES) {
    found.push({
      ...at,
      line: MAX_LINES + 1,
      ruleId: "readme/length",
      what: `${basename(path)} has ${lines.length} lines.`,
      fix: `cut the README to under ${MAX_LINES + 1} lines, and move the detail into a name, a type, or a test of the package.`,
    });
  }
  return found;
}

function rulesFileOffenses(paths: string[]): Offense[] {
  return paths
    .filter(
      (path) =>
        RULES_FILES.includes(basename(path)) &&
        path !== basename(path) &&
        !APP_RULES_FILE.test(path),
    )
    .map((path) => ({
      path,
      line: 1,
      ruleId: "readme/no-nested-rules-file",
      what: `${path} is a tracked ${basename(path)} below the root.`,
      rule: RULES_FILE_RULE,
      adr: ADR,
      fix: `move the text into the README.md of the folder and delete the ${basename(path)}.`,
    }));
}

function trackedFiles(): string[] {
  return execFileSync("git", ["ls-files", "--full-name", "--", ":/"], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean);
}

describe("the readme rule", () => {
  it("finds the package folders", () => {
    const paths = packageFolders().map((dir) => relative(ROOT, dir));
    expect(paths).toEqual(
      expect.arrayContaining([
        "../../packages/rankings/site/chapters",
        "../../packages/week/site/chapters",
        "src/lib",
        "../../packages/design",
        "../../packages/design/site/shell",
      ]),
    );
  });

  it("finds a README with the three headings and under 25 lines in each package folder", () => {
    const found = packageFolders()
      .map(readFolder)
      .flatMap(({ path, source }) => offenses(path, source));
    if (found.length > 0) throw new Error(report(found));
  });

  it("finds no tracked CLAUDE.md below the root", () => {
    const paths = trackedFiles();
    expect(paths).toContain("CLAUDE.md");
    const found = rulesFileOffenses(paths);
    if (found.length > 0) throw new Error(report(found));
  });

  it("finds one offense in a README of 25 lines", () => {
    const source = ["# lib", ...HEADINGS, ...Array(21).fill("A line.")].join("\n") + "\n";
    const found = offenses("src/lib/README.md", source);
    expect(found.map(({ ruleId, line }) => ({ ruleId, line }))).toEqual([
      { ruleId: "readme/length", line: 25 },
    ]);
  });

  it("finds one offense in a CLAUDE.md below the root", () => {
    const found = rulesFileOffenses([
      "CLAUDE.md",
      "apps/pipeline/CLAUDE.md",
      "apps/site/src/lib/CLAUDE.md",
      ".scratch/notes-on-CLAUDE.md",
    ]);
    expect(found.map(({ path, ruleId }) => ({ path, ruleId }))).toEqual([
      { path: "apps/site/src/lib/CLAUDE.md", ruleId: "readme/no-nested-rules-file" },
    ]);
  });

  it("finds one offense in an AGENTS.md below the root", () => {
    const found = rulesFileOffenses([
      "AGENTS.md",
      "apps/pipeline/AGENTS.md",
      "apps/site/src/lib/AGENTS.md",
    ]);
    expect(found.map(({ path, ruleId }) => ({ path, ruleId }))).toEqual([
      { path: "apps/site/src/lib/AGENTS.md", ruleId: "readme/no-nested-rules-file" },
    ]);
  });

  it("finds one offense in a folder on disk with one source file and no README", () => {
    const dir = mkdtempSync(join(tmpdir(), "readme-rule-"));
    try {
      writeFileSync(join(dir, "standings.tsx"), "export const a = 1;\n");
      const { path, source } = readFolder(dir);
      expect(offenses(path, source).map(({ ruleId }) => ruleId)).toEqual(["readme/missing"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("finds one offense in a README on disk with the headings out of order", () => {
    const dir = mkdtempSync(join(tmpdir(), "readme-rule-"));
    try {
      writeFileSync(
        join(dir, "README.md"),
        "# week\n\n## Ports\n\nNone.\n\n## Knows\n\n## Does not do\n",
      );
      const { path, source } = readFolder(dir);
      expect(offenses(path, source).map(({ ruleId }) => ruleId)).toEqual(["readme/headings"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
