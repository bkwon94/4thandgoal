import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, spyOn } from "bun:test";
import wrapped from "@cpc/wrapped/fixtures/cpc-2025.json";
import week17 from "../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { clientValues } from "@/generated/client-values";
import { loadWrapped, loadWrappedHome } from "./wrapped-data";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function publicWith(files: Record<string, unknown>) {
  const root = mkdtempSync(join(tmpdir(), "wrapped-data-"));
  roots.push(root);
  for (const [path, data] of Object.entries(files)) {
    const file = join(root, "public", path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
  }
  spyOn(process, "cwd").mockReturnValue(root);
}

describe("loadWrapped", () => {
  it("gives the address of wrapped.json and the avatar of each team from the latest week", () => {
    publicWith({ "2025/wrapped.json": wrapped, "2025/week-17/page.json": week17 });
    const found = loadWrapped("2025");
    expect(found?.src).toBe("/2025/wrapped.json");
    expect(found?.avatars["8"]).toBe("/images/avatar-default.svg");
    expect(Object.keys(found?.avatars ?? {})).toHaveLength(12);
  });

  it("gives an avatar path from the week folder for a path in that folder", () => {
    const page = { ...week17, avatars: { "8": "avatars/8.jpg" } };
    publicWith({ "2025/wrapped.json": wrapped, "2025/week-17/page.json": page });
    expect(loadWrapped("2025")?.avatars["8"]).toBe("/2025/week-17/avatars/8.jpg");
  });

  it("gives nothing for a season with no wrapped.json", () => {
    publicWith({ "2025/week-17/page.json": week17 });
    expect(loadWrapped("2025")).toBeNull();
  });

  it("refuses a wrapped.json that breaks the schema", () => {
    publicWith({ "2025/wrapped.json": { season: 2025 } });
    expect(() => loadWrapped("2025")).toThrow();
  });
});

describe("loadWrappedHome", () => {
  it("gives the season, the league name with no space at either end, and each team of the latest week for the picker", () => {
    publicWith({
      "2025/wrapped.json": { ...wrapped, league_name: "The Sleeper Name " },
      "2025/week-17/page.json": week17,
    });
    const home = loadWrappedHome("2025");
    expect(home?.season).toBe(2025);
    expect(home?.leagueName).toBe(clientValues.brand.league);
    expect(home?.leagueName).not.toContain("Sleeper");
    expect(home?.src).toBe("/2025/wrapped.json");
    expect(home?.teams).toHaveLength(12);
    const names = home!.teams.map((team) => team.name);
    expect(names).toEqual(
      [...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })),
    );
    expect(home?.teams.find((team) => team.id === 8)).toEqual({
      id: 8,
      name: "Tet2 Holiday",
      avatar: null,
      wins: 8,
      losses: 6,
      rank: 3,
    });
  });

  it("gives the avatar file of a team, and no avatar for a team with the default picture", () => {
    const page = { ...week17, avatars: { ...week17.avatars, "8": "avatars/8.webp" } };
    publicWith({ "2025/wrapped.json": wrapped, "2025/week-17/page.json": page });
    const teams = loadWrappedHome("2025")!.teams;
    expect(teams.find((team) => team.id === 8)?.avatar).toBe("/2025/week-17/avatars/8.webp");
    expect(teams.find((team) => team.id === 1)?.avatar).toBeNull();
  });

  it("gives nothing for a season with no wrapped.json", () => {
    publicWith({ "2025/week-17/page.json": week17 });
    expect(loadWrappedHome("2025")).toBeNull();
  });
});
