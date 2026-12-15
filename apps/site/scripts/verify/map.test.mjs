/** Tests of the check of the feature map on fixture maps, one per offense, and on the real map of the skill verify, and of the stale signal on a temp git repo. */
import { afterAll, describe, expect, it } from "bun:test";
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { main } from "./cli.mjs";
import { ROOT } from "./instance.mjs";
import {
  checkMap,
  conditionOf,
  featureOfTitle,
  fillWord,
  MAP,
  splitWords,
  staleMap,
} from "./map.mjs";
import { gitEnv } from "./source.mjs";

const README = `# Fixture verification map

This map holds one feature for the tests of the check.

## Baseline preconditions

- Run \`bin/verify launch --client cpc\`.

## Driving conventions

- Prefer a role and an accessible name.

## Proof and skip reporting

- Capture the action and the state after it.

## Feature entry contract

- Each feature file has an H1, one paragraph, and four H2s.

## Features

- [Power rankings](./power-rankings.md) covers the ladder.
`;

const FEATURE = `# Power rankings

The power rankings rank each team of the league, week by week. The smoke run drives this recipe as \`Power rankings\`.

## Sub-features

- \`ladder-open\` shows the ladder of the latest week.

## How to get to it (user POV)

- Open the route \`/rankings/\`.

## Driving it with verify

Preconditions:

- An instance of cpc is live.

- **Open the ladder.** Run \`bin/verify browser open /rankings/ --size phone\`. The page opens.
- **See the ladder.** Run \`bin/verify browser expect --role heading --name "The Ladder"\`. The heading shows.
- **Grade a trade (Trades open).** Run \`bin/verify browser expect --role button --name "Grade the Trade"\`. The button shows.
- **Proof.** Run \`bin/verify browser snapshot --aria --path <proof>/ladder.aria.txt\` and \`bin/verify browser close\`. The file holds the ladder.

## Gotchas

- The latest week changes with each publish.
`;

const PICK = [{ name: "Power rankings", globs: [], claude: false, layout: false }];
const dirs = [];
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/* A fixture skill folder: features/README.md, features/power-rankings.md, and pick.json, with one change applied. */
function fixture({ readme = README, feature = FEATURE, pick = PICK, extra = {} } = {}) {
  const skill = mkdtempSync(join(tmpdir(), "verify-map-"));
  dirs.push(skill);
  const features = join(skill, "features");
  mkdirSync(features);
  writeFileSync(join(skill, "pick.json"), JSON.stringify(pick));
  for (const [name, text] of Object.entries({
    "README.md": readme,
    "power-rankings.md": feature,
    ...extra,
  }))
    writeFileSync(join(features, name), text);
  return features;
}

const messages = (features) => checkMap(features).offenses.map((offense) => offense.message);

describe("the check of the map", () => {
  it("passes a map that follows the feature entry contract", () => {
    const { features, offenses } = checkMap(fixture());
    expect(offenses).toEqual([]);
    expect(features.map((feature) => [feature.name, feature.ids])).toEqual([
      ["power-rankings", ["ladder-open"]],
    ]);
  });

  it("names a missing H2", () => {
    const features = fixture({ feature: FEATURE.replace("## Gotchas\n", "") });
    expect(messages(features)).toContainEqual('power-rankings.md has no H2 "Gotchas"');
  });

  it("names a wrong order of the H2s", () => {
    const swapped = FEATURE.replace("## Sub-features", "## TEMP")
      .replace("## How to get to it (user POV)", "## Sub-features")
      .replace("## TEMP", "## How to get to it (user POV)");
    expect(messages(fixture({ feature: swapped }))).toContainEqual(
      'power-rankings.md has the H2s in the wrong order: "Sub-features", "How to get to it (user POV)", "Driving it with verify", "Gotchas" is the order',
    );
  });

  it("names an extra H2", () => {
    const feature = `${FEATURE}\n## Notes\n\n- One note.\n`;
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md has the extra H2 "Notes"',
    );
  });

  it("names a recipe with no Preconditions: line", () => {
    const feature = FEATURE.replace("Preconditions:\n\n- An instance of cpc is live.\n\n", "");
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: "Driving it with verify" does not start with "Preconditions:"',
    );
  });

  it("names a bullet with no verify command", () => {
    const feature = FEATURE.replace(
      "- **Proof.**",
      "- **Look around.** Scroll and read the page.\n- **Proof.**",
    );
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: the bullet "Look around" has no bin/verify command',
    );
  });

  it("names a command that the CLI does not have", () => {
    const feature = FEATURE.replace("bin/verify browser close", "bin/verify browser closse");
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: the bullet "Proof" runs "bin/verify browser closse", and the CLI says: unknown action "closse". The nearest action is "close".',
    );
  });

  it("names a flag that the CLI does not have", () => {
    const feature = FEATURE.replace("--size phone", "--width phone");
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: the bullet "Open the ladder" runs "bin/verify browser open /rankings/ --width phone", and the CLI says: unknown flag "--width". The nearest flag is "--size".',
    );
  });

  it("names a command that map drive cannot run", () => {
    const feature = FEATURE.replace("bin/verify browser close", "bin/verify cleanup");
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: the bullet "Proof" runs "bin/verify cleanup", and map drive runs only the commands browser, run, and doctor',
    );
  });

  it("names a proof file outside the proof folder", () => {
    const feature = FEATURE.replace("<proof>/ladder.aria.txt", "ladder.aria.txt");
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: the bullet "Proof" writes "ladder.aria.txt", and a proof file goes under <proof>/',
    );
  });

  it("names a condition that map drive does not know", () => {
    const feature = FEATURE.replace("(Trades open)", "(Season over)");
    expect(messages(fixture({ feature }))).toContainEqual(
      'power-rankings.md: the bullet "Grade a trade (Season over)" ends with the condition "Season over", and a condition is "Trades open", "Trades closed", or a list of the sizes phone, tablet, tablet-wide, desktop',
    );
  });

  it("reads a list of sizes as the sizes of a bullet, and a state of the build as its condition", () => {
    expect(conditionOf("Menu entry (phone, tablet)")).toEqual({
      condition: null,
      sizes: ["phone", "tablet"],
      known: true,
    });
    expect(conditionOf("Grade a trade (Trades open)")).toEqual({
      condition: "Trades open",
      sizes: null,
      known: true,
    });
    expect(conditionOf("Open the ladder")).toEqual({ condition: null, sizes: null, known: true });
    expect(conditionOf("Menu entry (phone, laptop)").known).toBe(false);
    const feature = FEATURE.replace("(Trades open)", "(tablet-wide, desktop)");
    expect(messages(fixture({ feature }))).toEqual([]);
  });

  it("names a README link to no file", () => {
    const readme = `${README}- [Search](./search.md) covers the search.\n`;
    expect(messages(fixture({ readme }))).toContainEqual(
      "README.md links to search.md, and the map has no such file",
    );
  });

  it("names a feature file with no README entry", () => {
    const extra = { "the-race.md": FEATURE.replace("# Power rankings", "# The Race") };
    expect(messages(fixture({ extra }))).toContainEqual(
      "the-race.md has no entry in the Features section of README.md",
    );
  });

  it("names a wrong set of README sections", () => {
    const readme = README.replace("## Driving conventions", "## Conventions");
    expect(messages(fixture({ readme }))).toContainEqual(
      'README.md has the H2s "Baseline preconditions", "Conventions", "Proof and skip reporting", "Feature entry contract", "Features", and the contract is "Baseline preconditions", "Driving conventions", "Proof and skip reporting", "Feature entry contract", "Features"',
    );
  });

  it("names a feature of pick.json with no feature file of that title", () => {
    const pick = [...PICK, { name: "The Race", globs: [], claude: false, layout: true }];
    expect(messages(fixture({ pick }))).toContainEqual(
      'pick.json has the feature "The Race", and no feature file has the title "The Race"',
    );
  });

  it("names a key steps in pick.json", () => {
    const pick = [{ ...PICK[0], steps: [{ expect: "text=The Ladder" }] }];
    expect(messages(fixture({ pick }))).toContainEqual(
      expect.stringMatching(/^pick\.json: feature 1: unknown key .steps.\. The known keys are/),
    );
  });

  it("names each week number of a feature file and of the README by its line", () => {
    const feature = FEATURE.replace(
      '--name "The Ladder"',
      '--name "Week 13"` and `bin/verify browser click --role link --name "WK 12"',
    ).replace(
      "## Gotchas\n",
      "## Gotchas\n\n- Open `/<season>/week-13/`, with WEEK=13 and week 13.\n",
    );
    const readme = README.replace("- Prefer", "- The data is WEEK 14.\n- Prefer");
    expect(messages(fixture({ feature, readme }))).toEqual([
      'README.md:11 names the week "WEEK 14". Write <week>, <week-1>, or <week-2> in its place.',
      'power-rankings.md:20 names the week "Week 13". Write <week>, <week-1>, or <week-2> in its place.',
      'power-rankings.md:20 names the week "WK 12". Write <week>, <week-1>, or <week-2> in its place.',
      'power-rankings.md:26 names the week "week-13". Write <week>, <week-1>, or <week-2> in its place.',
      'power-rankings.md:26 names the week "WEEK=13". Write <week>, <week-1>, or <week-2> in its place.',
      'power-rankings.md:26 names the week "week 13". Write <week>, <week-1>, or <week-2> in its place.',
    ]);
  });

  it("passes each week placeholder, a plural, and a week word with no number", () => {
    const feature = FEATURE.replace(
      '--name "The Ladder"',
      '--name "Week <week>"` and `bin/verify browser click --role link --name "WK <week-2:02>"',
    ).replace(
      "## Gotchas\n",
      "## Gotchas\n\n- Open `/<season>/week-<week-1:02>/` with WEEK=<week-1>. Weeks 06 and 07 stay. The week report opens.\n",
    );
    expect(messages(fixture({ feature }))).toEqual([]);
  });

  it("names a second paragraph before the first H2", () => {
    const feature = FEATURE.replace(
      "`Power rankings`.\n",
      "`Power rankings`.\n\nA second paragraph.\n",
    );
    expect(messages(fixture({ feature }))).toContainEqual(
      "power-rankings.md has 2 paragraphs between the H1 and the first H2, and the contract is one",
    );
  });
});

describe("the split of a command into words", () => {
  it("keeps a quoted name and a quoted selector as one word each", () => {
    expect(
      splitWords(`bin/verify browser click --role button --name "Use this passphrase"`),
    ).toEqual([
      "bin/verify",
      "browser",
      "click",
      "--role",
      "button",
      "--name",
      "Use this passphrase",
    ]);
    expect(
      splitWords(
        `bin/verify browser click --selector 'role=list[name="Index List"] >> role=button'`,
      ),
    ).toEqual([
      "bin/verify",
      "browser",
      "click",
      "--selector",
      'role=list[name="Index List"] >> role=button',
    ]);
  });
});

describe("the fill of a word of a recipe", () => {
  const values = { proof: "/tmp/proof", season: 2026, week: 9 };

  it("puts the proof folder, the season, and the week in place of each placeholder", () => {
    expect(fillWord("<proof>/week-<week:02>.png", values)).toBe("/tmp/proof/week-09.png");
    expect(fillWord("/<season>/week-<week-1:02>/", values)).toBe("/2026/week-08/");
    expect(fillWord("Week <week> Scores and recaps", values)).toBe("Week 9 Scores and recaps");
    expect(fillWord("WK <week-2:02>", values)).toBe("WK 07");
    expect(fillWord("WEEK=<week-1>", values)).toBe("WEEK=8");
    expect(fillWord("Week <week-2>", { ...values, week: 14 })).toBe("Week 12");
  });

  it("keeps a week placeholder when the season has no published week", () => {
    expect(fillWord("/<season>/week-<week:02>/", { ...values, week: null })).toBe(
      "/2026/week-<week:02>/",
    );
  });
});

describe("the real map of the skill verify", () => {
  it("has nine features and no offense", () => {
    const { features, offenses } = checkMap(MAP);
    expect(offenses).toEqual([]);
    expect(features).toHaveLength(9);
  });

  it("prints ok: 9 features, 0 offenses through the CLI", async () => {
    const lines = [];
    const code = await main(["map", "check"], { write: (line) => lines.push(line) });
    expect(code).toBe(0);
    expect(lines.at(-1)).toBe("ok: 9 features, 0 offenses");
  });

  it("lists each feature with its file and its ids", async () => {
    const lines = [];
    const code = await main(["features"], { write: (line) => lines.push(line) });
    expect(code).toBe(0);
    expect(lines.filter((line) => line.includes(".md"))).toHaveLength(9);
    expect(lines.at(-1)).toBe("ok: 9 features");
  });

  it("sits in verify-map/features at the root of the repo, outside .claude", () => {
    expect(relative(ROOT, MAP)).toBe(join("verify-map", "features"));
  });

  it("has pick.json and no flows.json beside the features", () => {
    expect(existsSync(join(MAP, "..", "pick.json"))).toBe(true);
    expect(existsSync(join(MAP, "..", "flows.json"))).toBe(false);
  });

  it("skips the first-visit Tour right after the team pick in the recipe of the front door", () => {
    // The Tour opens about 0.9 s after the team pick. A tap on a topic before the Skip loses the race to it.
    const { bullets } = featureOfTitle(MAP, "Front door");
    const at = bullets.findIndex((bullet) =>
      bullet.commands.includes("bin/verify browser click --role radio"),
    );
    expect(bullets[at + 1].commands[0]).toBe(
      'bin/verify browser click --role button --name "Skip"',
    );
  });

  it("waits up to 10 s for the Tour dialog before each click on Skip in the recipe of the front door", () => {
    const commands = featureOfTitle(MAP, "Front door").bullets.flatMap((bullet) => bullet.commands);
    const skips = commands.flatMap((command, index) =>
      command === 'bin/verify browser click --role button --name "Skip"' ? [index] : [],
    );
    expect(skips.length).toBeGreaterThan(0);
    expect(skips.map((index) => commands[index - 1])).toEqual(
      skips.map(() => 'bin/verify browser expect --role dialog --name "Suggestions" --wait 10'),
    );
  });

  it("expects the closed line, the Home link, and a shot of the analyzer on a build with Trades closed", () => {
    const closed = featureOfTitle(MAP, "Analyzer").bullets.filter(
      (bullet) => bullet.condition === "Trades closed",
    );
    const commands = closed.flatMap((bullet) => bullet.commands);
    expect(commands).toContain(
      'bin/verify browser expect --role heading --name "The trade deadline has passed. Trades open again next season."',
    );
    expect(commands).toContain('bin/verify browser expect --role link --name "Home"');
    expect(commands.some((command) => command.startsWith("bin/verify browser screenshot"))).toBe(
      true,
    );
  });
});

function staleRepo() {
  const root = mkdtempSync(join(tmpdir(), "verify-stale-"));
  dirs.push(root);
  const map = join(root, "verify-map");
  const features = join(map, "features");
  mkdirSync(features, { recursive: true });
  mkdirSync(join(root, "packages", "rankings", "site"), { recursive: true });
  writeFileSync(join(features, "README.md"), README);
  writeFileSync(join(features, "power-rankings.md"), FEATURE);
  writeFileSync(
    join(features, "weekly-build.md"),
    FEATURE.replace("# Power rankings", "# Weekly build"),
  );
  writeFileSync(
    join(map, "pick.json"),
    JSON.stringify([{ ...PICK[0], globs: ["packages/rankings/site/**"] }]),
  );
  writeFileSync(join(root, "packages", "rankings", "site", "ladder.tsx"), "export {};\n");
  git(root, "init", "-q", "-b", "main");
  commitAll(root, "the map and the source");
  return { root, features };
}

const git = (cwd, ...args) =>
  execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
    cwd,
    env: gitEnv(),
    encoding: "utf8",
  });

function commitAll(root, message) {
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", message);
}

async function staleLines(features) {
  const lines = [];
  const code = await main(["map", "stale", "--map", features], {
    write: (line) => lines.push(line),
  });
  return { code, lines };
}

describe("the stale signal of the map", () => {
  it("reads fresh before a source commit, stale with 1 commit after it, and fresh after a commit on the feature file", async () => {
    const { root, features } = staleRepo();
    expect(staleMap(features).rows).toEqual([
      { name: "Power rankings", state: "fresh", commits: 0 },
      { name: "Weekly build", state: "no globs", commits: 0 },
    ]);

    appendFileSync(join(root, "packages", "rankings", "site", "ladder.tsx"), "\n");
    commitAll(root, "a source change");
    expect(staleMap(features).rows[0]).toEqual({
      name: "Power rankings",
      state: "stale",
      commits: 1,
    });

    appendFileSync(join(features, "power-rankings.md"), "\n");
    commitAll(root, "a map change");
    expect(staleMap(features).rows[0]).toEqual({
      name: "Power rankings",
      state: "fresh",
      commits: 0,
    });
  });

  it("prints one line per feature and a last ok line through the CLI, with exit code 0", async () => {
    const { root, features } = staleRepo();
    appendFileSync(join(root, "packages", "rankings", "site", "ladder.tsx"), "\n");
    commitAll(root, "a source change");
    expect(await staleLines(features)).toEqual({
      code: 0,
      lines: [
        "stale: Power rankings: 1 commits",
        "no globs: Weekly build",
        "ok: 2 features, 1 stale",
      ],
    });
  });

  it("counts the commits up to the ref of --ref", async () => {
    const { root, features } = staleRepo();
    git(root, "branch", "before");
    appendFileSync(join(root, "packages", "rankings", "site", "ladder.tsx"), "\n");
    commitAll(root, "a source change");
    expect(staleMap(features, "before").rows[0].state).toBe("fresh");
    expect(staleMap(features, "HEAD").rows[0].state).toBe("stale");
  });
});
