import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gameId } from "@cpc/week/chapters/next-week";
import { loadFrontDoor } from "./front-door-data";

/* The golden page.json of the playoff weeks of the fixture playoffs-2025 of the pipeline. */
const GOLDEN = join(
  __dirname,
  "..",
  "..",
  "..",
  "..",
  "pipeline",
  "tests",
  "fixtures",
  "golden",
  "playoffs-2025",
);
const PUKACHU = 1;
const TOOT_TOOT = 3;
const TOP_HEAVY = 10;
const TET2_HOLIDAY = 8;
const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/* A temp public/ folder with the golden page.json of one playoff week and a topics.json with three Answers per team. */
function playoffWeek(week: number) {
  const root = mkdtempSync(join(tmpdir(), "front-door-playoffs-"));
  roots.push(root);
  const folder = join(root, "public", "2025", `week-${week}`);
  mkdirSync(folder, { recursive: true });
  copyFileSync(join(GOLDEN, `week-${week}`, "page.json"), join(folder, "page.json"));
  const answer = (topic: string) => ({
    topic,
    fact: "f",
    stats: [],
    rows: [],
    text: [],
    block: null,
  });
  const answers = ["last_matchup", "next_matchup", "playoff_race"].map(answer);
  const teams = Object.fromEntries(
    [PUKACHU, TOOT_TOOT, TOP_HEAVY].map((rid) => [String(rid), answers]),
  );
  writeFileSync(
    join(folder, "topics.json"),
    JSON.stringify({ schema_version: 2, season: 2025, week, teams }),
  );
  // The readers read the working folder on each call. The preload restores the spy after the test.
  spyOn(process, "cwd").mockReturnValue(root);
  const data = loadFrontDoor();
  return (rid: number, topic: string) => data?.answers[rid].find((a) => a.topic === topic)?.href;
}

describe("the links of the league Topics in a playoff week", () => {
  it("send the Playoffs and the last game to the bracket of the team", () => {
    const href = playoffWeek(16);
    expect(href(PUKACHU, "playoff_race")).toBe("/2025/week-16/#winners-bracket");
    expect(href(PUKACHU, "last_matchup")).toBe("/2025/week-16/#winners-bracket");
    expect(href(TOOT_TOOT, "playoff_race")).toBe("/2025/week-16/#toilet-bowl");
    expect(href(TOOT_TOOT, "last_matchup")).toBe("/2025/week-16/#toilet-bowl");
  });

  it("send the next matchup to the game of next week, or to the bracket for a team with no game", () => {
    const href = playoffWeek(16);
    expect(href(PUKACHU, "next_matchup")).toBe(
      `/2025/week-16/#${gameId("next", PUKACHU, TET2_HOLIDAY)}`,
    );
    expect(href(TOP_HEAVY, "next_matchup")).toBe("/2025/week-16/#winners-bracket");
  });

  it("send the next matchup of the last week to the bracket, as that week has no Next week", () => {
    const href = playoffWeek(17);
    expect(href(PUKACHU, "next_matchup")).toBe("/2025/week-17/#winners-bracket");
    expect(href(TOOT_TOOT, "next_matchup")).toBe("/2025/week-17/#toilet-bowl");
  });
});
