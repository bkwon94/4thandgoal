/**
 * Tests for the end of the regular season, read from the edition of the newest week page of a season.
 * The playoff pages are the golden pages that the pipeline writes for the 2025 season of cpc.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { weekPageJson } from "@/fixtures/week-page-json";
import week15 from "../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-15/page.json";
import week16 from "../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-16/page.json";
import week17 from "../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { finalSeeds, regularSeasonOver } from "./season-end";

const GOLDEN: Record<string, unknown> = { "week-15": week15, "week-16": week16, "week-17": week17 };

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/* A temp public/ folder with a regular week 14 of 2025, then each named golden playoff week, and a regular week 6 of 2026. */
function publicWith(playoffWeeks: string[]) {
  const root = mkdtempSync(join(tmpdir(), "season-end-"));
  roots.push(root);
  const week = (season: string, folder: string) => {
    mkdirSync(join(root, "public", season, folder), { recursive: true });
    return join(root, "public", season, folder, "page.json");
  };
  writeFileSync(
    week("2025", "week-14"),
    weekPageJson({ season: 2025, week: 14, edition: "regular" }),
  );
  for (const folder of playoffWeeks)
    writeFileSync(week("2025", folder), JSON.stringify(GOLDEN[folder]));
  writeFileSync(week("2026", "week-06"), weekPageJson());
  spyOn(process, "cwd").mockReturnValue(root);
}

describe("regularSeasonOver", () => {
  it("is false while the newest week of the season is a regular week", () => {
    publicWith([]);
    expect(regularSeasonOver("2025")).toBe(false);
    expect(finalSeeds("2025")).toBeNull();
  });

  it("is true once the newest week of the season is a playoff week", () => {
    publicWith(["week-15"]);
    expect(regularSeasonOver("2025")).toBe(true);
  });

  it("is true for a past season that ends in week 17, and false for the season after it", () => {
    publicWith(["week-15", "week-16", "week-17"]);
    expect(regularSeasonOver("2025")).toBe(true);
    expect(regularSeasonOver("2026")).toBe(false);
    expect(finalSeeds("2026")).toBeNull();
  });

  it("is false for a season with no week", () => {
    publicWith([]);
    expect(regularSeasonOver("2024")).toBe(false);
  });
});

describe("finalSeeds", () => {
  it("gives each team its seed, and marks the six teams of the winners bracket", () => {
    publicWith(["week-15"]);
    const seeds = finalSeeds("2025")!;
    expect(Object.keys(seeds)).toHaveLength(12);
    expect(seeds[1]).toEqual({ seed: 1, playoffs: true });
    expect(seeds[12]).toEqual({ seed: 6, playoffs: true });
    expect(seeds[11]).toEqual({ seed: 10, playoffs: false });
    expect(seeds[7]).toEqual({ seed: 12, playoffs: false });
    expect(Object.values(seeds).filter((seed) => seed.playoffs)).toHaveLength(6);
  });

  it("keeps the same seeds in week 17", () => {
    publicWith(["week-15", "week-16", "week-17"]);
    expect(finalSeeds("2025")![1]).toEqual({ seed: 1, playoffs: true });
    expect(finalSeeds("2025")![7]).toEqual({ seed: 12, playoffs: false });
  });
});
