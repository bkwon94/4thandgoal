import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";
import { lintFixture } from "./design-rule-lint";

const ROOT_DIR = join(process.cwd(), "..", "..");
const BOUNDARY = "A site package imports only itself, @cpc/design, and @cpc/league.";
const APP = "A site package imports nothing from the app except apps/site/src/fixtures/.";

type Pattern = { group?: string[]; regex?: string; message: string };
type Override = { files: string[]; rules: Record<string, unknown> };

function sitePackages(): string[] {
  return readdirSync(join(ROOT_DIR, "packages")).filter((name) =>
    readdirSync(join(ROOT_DIR, "packages", name)).includes("site"),
  );
}

function relativeRegexes(): RegExp[] {
  const config = JSON.parse(readFileSync(join(ROOT_DIR, ".oxlintrc.json"), "utf8")) as {
    overrides: Override[];
  };
  return config.overrides.flatMap((override) => {
    const rule = override.rules["no-restricted-imports"];
    if (!Array.isArray(rule)) return [];
    const { patterns } = rule[1] as { patterns: Pattern[] };
    return patterns.flatMap((pattern) => (pattern.regex ? [new RegExp(pattern.regex)] : []));
  });
}

describe("the site package boundary rule", () => {
  const { status, output } = lintFixture("package-boundary");

  it("fails a package import of another package by name, by a relative path, and of app code", () => {
    expect(status).not.toBe(0);
    for (const line of [1, 2, 3]) {
      expect(output).toMatch(
        new RegExp(`no-restricted-imports\\)[^\\n]*\\n[^\\n]*package-boundary/bad\\.ts:${line}:`),
      );
    }
    expect(output).toContain(BOUNDARY);
    expect(output).toContain(APP);
  });

  it("passes @cpc/design, @cpc/league, a fixture JSON file of the app, and a short relative path", () => {
    expect(output).not.toContain("package-boundary/good.ts");
  });

  it("names each site package in each relative pattern", () => {
    const regexes = relativeRegexes();
    expect(regexes.length).toBeGreaterThan(0);
    for (const name of sitePackages()) {
      for (const regex of regexes) {
        expect({ name, matched: regex.test(`../../${name}/site/x`) }).toEqual({
          name,
          matched: true,
        });
      }
    }
  });
});
