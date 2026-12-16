/**
 * Tests for the week data loader against the real public/ folder.
 * The week 6 JSON is the fixture, so these tests break if the publish layout changes.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { weekPageJson } from "@/fixtures/week-page-json";
import { playoff15, playoff16, playoff17 } from "@cpc/week/fixtures/week-page";
import { listWeeks, listWeekSummaries, loadWeek } from "./week-data";

/* The temp folders of the tests. Each one goes after its test, so a run leaves no folder in the temp folder of the OS. */
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("listWeeks", () => {
  it("lists week 6 of 2026 by its folder names", () => {
    expect(listWeeks()).toContainEqual({ season: "2026", week: "week-06" });
  });
});

describe("loadWeek", () => {
  it("reads the week 6 page JSON", () => {
    const page = loadWeek("2026", "week-06");
    expect(page.week).toBe(6);
    expect(page.season).toBe(2026);
    expect(page.pick?.sides[0].team.name).toBe("behold the lamb");
    expect(page.avatars["10"]).toBe("avatars/10.jpg");
  });
});

describe("loadWeek schema check", () => {
  it("throws when the schema version is not 2", async () => {
    // A temp public/ folder holds a page at the old version.
    const root = mkdtempSync(join(tmpdir(), "week-data-"));
    roots.push(root);
    mkdirSync(join(root, "public", "2026", "week-01"), { recursive: true });
    writeFileSync(
      join(root, "public", "2026", "week-01", "page.json"),
      JSON.stringify({ schema_version: 1 }),
    );
    spyOn(process, "cwd").mockReturnValue(root);
    // The module reads the working folder on each call, so the spy points it at the temp folder.
    const { loadWeek: load } = await import("./week-data");
    expect(() => load("2026", "week-01")).toThrow(/schema_version 1/);
  });
});

describe("listWeekSummaries", () => {
  it("summarizes week 6 with its dates, its link, and the teams of its Matchup of the Week", () => {
    expect(listWeekSummaries()).toContainEqual({
      number: 6,
      dates: "Oct 15 – Oct 19, 2026",
      href: "/2026/week-06/",
      pickTeams: ["behold the lamb", "Bo Girds"],
      round: null,
    });
  });

  it("names the round of each playoff week, from the golden weeks of the 2025 fixture", () => {
    const root = mkdtempSync(join(tmpdir(), "week-data-"));
    roots.push(root);
    for (const [week, page] of [
      ["week-15", playoff15],
      ["week-16", playoff16],
      ["week-17", playoff17],
    ] as const) {
      mkdirSync(join(root, "public", "2025", week), { recursive: true });
      writeFileSync(join(root, "public", "2025", week, "page.json"), JSON.stringify(page));
    }
    spyOn(process, "cwd").mockReturnValue(root);
    expect(
      listWeekSummaries("2025").map(({ number, pickTeams, round }) => ({
        number,
        pickTeams,
        round,
      })),
    ).toEqual([
      { number: 17, pickTeams: null, round: "Final" },
      { number: 16, pickTeams: null, round: "Semifinals" },
      { number: 15, pickTeams: null, round: "Round 1" },
    ]);
  });

  it("sorts the newest week first", () => {
    const numbers = listWeekSummaries().map((summary) => summary.number);
    expect(numbers).toEqual([...numbers].sort((a, b) => b - a));
  });

  it("sorts by season, then by week, as numbers", async () => {
    // A temp public/ folder holds weeks 2 and 10 of 2026 and week 1 of 2027.
    const root = mkdtempSync(join(tmpdir(), "week-data-"));
    roots.push(root);
    for (const [season, week, number] of [
      ["2026", "week-02", 2],
      ["2026", "week-10", 10],
      ["2027", "week-01", 1],
    ] as const) {
      mkdirSync(join(root, "public", season, week), { recursive: true });
      writeFileSync(
        join(root, "public", season, week, "page.json"),
        weekPageJson({ week: number, dates: "d" }),
      );
    }
    spyOn(process, "cwd").mockReturnValue(root);
    const { listWeekSummaries: list } = await import("./week-data");
    expect(list().map((summary) => summary.href)).toEqual([
      "/2027/week-01/",
      "/2026/week-10/",
      "/2026/week-02/",
    ]);
  });
});
