/**
 * Tests of the pick of the verify skill on the real pick list: the globs of a diff pick the features.
 * A diff of one app folder picks its feature, a diff of the pipeline picks none, and a shared part picks each feature.
 */
import { afterAll, describe, expect, it } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "smol-toml";
import { describePick, PICK_LIST, pickFeatures, readPick } from "./flow-pick.mjs";

const features = readPick(PICK_LIST);
const ALL = [
  "Front door",
  "Week report",
  "Season page",
  "Managers",
  "Analyzer",
  "Power rankings",
  "Midseason report",
  "The Race",
];
const CLIENTS = join(PICK_LIST, "..", "..", "..", "..", "..", "clients");

/* Each package of a client builds the page of its folder of src/app/_routes/, the week package builds the season folder,
   and the flag front_door off builds the ask folder. */
function builtFolders() {
  const built = new Set();
  for (const slug of readdirSync(CLIENTS)) {
    const client = parse(readFileSync(join(CLIENTS, slug, "client.toml"), "utf8"));
    for (const name of client.packages) built.add(name);
    if (client.packages.includes("week")) built.add("season");
    if (client.front_door !== true) built.add("ask");
  }
  return [...built];
}

const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/* A temp pick list with the given features. */
function pickFile(list) {
  const dir = mkdtempSync(join(tmpdir(), "pick-"));
  dirs.push(dir);
  const file = join(dir, "pick.json");
  writeFileSync(file, JSON.stringify(list));
  return file;
}

describe("the pick", () => {
  it("picks only Analyzer for a diff of the analyzer site folder", () => {
    expect(
      pickFeatures(features, ["apps/site/src/app/_routes/analyzer/home.tsx"]).features,
    ).toEqual(["Analyzer"]);
  });

  it("picks only Analyzer for a diff of the site side of the analyzer package", () => {
    expect(pickFeatures(features, ["packages/analyzer/site/form/trade-form.tsx"]).features).toEqual(
      ["Analyzer"],
    );
  });

  it("picks only Front door for a diff of the passphrase sheet", () => {
    expect(
      pickFeatures(features, ["apps/site/src/app/front-door/passphrase-sheet.tsx"]).features,
    ).toEqual(["Front door"]);
  });

  it("picks no feature for a diff of the pipeline only, and says that the rebuild covers it", () => {
    const pick = pickFeatures(features, ["apps/pipeline/src/cornerstone/build.py"]);
    expect(pick.features).toEqual([]);
    expect(describePick(pick)).toBe(
      "No feature: the diff touches the pipeline only, and the base and head rebuild covers it.",
    );
  });

  it("picks each feature for a diff of the design package", () => {
    const pick = pickFeatures(features, ["packages/design/site/ui/button.tsx"]);
    expect(pick.features).toEqual(ALL);
    expect(describePick(pick)).toBe(ALL.join("\n"));
  });

  it("picks each feature for a diff of the shell of the site", () => {
    expect(pickFeatures(features, ["apps/site/src/app/layout.tsx"]).features).toEqual(ALL);
  });

  it("picks each feature for a diff of the code of the smoke run or of a recipe", () => {
    for (const file of [
      "apps/site/scripts/verify/smoke.mjs",
      ".claude/plugin/skills/verify/features/analyzer.md",
    ])
      expect(pickFeatures(features, [file]).features).toEqual(ALL);
  });

  it("picks no feature for a diff of records only, and says that no glob matches", () => {
    const pick = pickFeatures(features, [".scratch/trusted-green/PRD.md", "docs/adr/0001.md"]);
    expect(pick.features).toEqual([]);
    expect(describePick(pick)).toBe(
      "No feature: no file of the diff matches a glob of the pick list.",
    );
  });

  it("picks the features of each file of a mixed diff, in the order of the pick list", () => {
    const files = [
      "apps/site/src/app/_routes/rankings/page.tsx",
      "apps/pipeline/x.py",
      "packages/week/site/hero.tsx",
    ];
    expect(pickFeatures(features, files).features).toEqual(["Week report", "Power rankings"]);
  });

  it("picks a feature for the page of each folder of src/app/_routes/ that a client builds", () => {
    const unpicked = builtFolders().filter(
      (folder) =>
        pickFeatures(features, [`apps/site/src/app/_routes/${folder}/page.tsx`]).features.length ===
        0,
    );
    expect(unpicked).toEqual([]);
  });
});

describe("the pick list", () => {
  const plain = {
    name: "Power rankings",
    globs: ["packages/rankings/site/**"],
    claude: false,
    layout: false,
  };

  it("holds the name, the globs, and the two flags of each feature, and no steps", () => {
    for (const feature of features)
      expect(Object.keys(feature).sort()).toEqual(["claude", "globs", "layout", "name"]);
  });

  it("keeps the names that tracked plan files name in a Flow: line", () => {
    expect(features.map((feature) => feature.name)).toEqual(
      expect.arrayContaining(["Front door", "Week report", "Power rankings", "Analyzer"]),
    );
  });

  it("stops on a key steps, and names the feature and the key", () => {
    const file = pickFile([{ ...plain, steps: [{ expect: "text=The Ladder" }] }]);
    expect(() => readPick(file)).toThrow(
      /feature 1: unknown key .steps.\. The known keys are name, globs, claude, layout\./,
    );
  });

  it("stops on a feature with no Claude flag or no layout flag", () => {
    const { claude: _claude, ...noClaude } = plain;
    expect(() => readPick(pickFile([noClaude]))).toThrow(
      /feature 1 "Power rankings": "claude" must be true or false/,
    );
    expect(() => readPick(pickFile([{ ...plain, layout: "yes" }]))).toThrow(
      /feature 1 "Power rankings": "layout" must be true or false/,
    );
  });

  it("stops on a name that two features share", () => {
    expect(() => readPick(pickFile([plain, plain]))).toThrow(
      /feature 2: "name" must be a distinct name/,
    );
  });
});
