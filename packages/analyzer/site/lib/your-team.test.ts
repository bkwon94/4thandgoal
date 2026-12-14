/**
 * Tests for Your team in local storage. The stored value holds its season, so a team of another season reads as no
 * pick. A value from before the season was stored counts as the first season of the client.
 */
import { beforeEach, describe, expect, it, spyOn } from "bun:test";
import { getYourTeam, setYourTeam, YOUR_TEAM_KEY } from "./your-team";

const SEASON_2026 = { season: 2026, first: 2026 };
const SEASON_2027 = { season: 2027, first: 2026 };

beforeEach(() => {
  localStorage.clear();
});

describe("Your team", () => {
  it("reads as no pick on a first visit", () => {
    expect(getYourTeam(SEASON_2026)).toBeNull();
  });

  it("keeps a team of the same season, with the season in the stored value", () => {
    setYourTeam(3, 2027);
    expect(getYourTeam(SEASON_2027)).toBe(3);
    expect(JSON.parse(localStorage.getItem(YOUR_TEAM_KEY)!)).toEqual({ season: 2027, team: 3 });
  });

  it("drops a team of another season", () => {
    setYourTeam(3, 2026);
    expect(getYourTeam(SEASON_2027)).toBeNull();
  });

  it("reads a value with no season as the first season", () => {
    localStorage.setItem(YOUR_TEAM_KEY, "3");
    expect(getYourTeam(SEASON_2026)).toBe(3);
    expect(getYourTeam(SEASON_2027)).toBeNull();
  });

  it("reads a value that is not a roster id as no pick", () => {
    localStorage.setItem(YOUR_TEAM_KEY, "abc");
    expect(getYourTeam(SEASON_2026)).toBeNull();
    localStorage.setItem(YOUR_TEAM_KEY, JSON.stringify({ season: 2026, team: "x" }));
    expect(getYourTeam(SEASON_2026)).toBeNull();
  });

  it("reads as no pick and saves nothing when storage throws", () => {
    spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => setYourTeam(3, 2026)).not.toThrow();
    expect(getYourTeam(SEASON_2026)).toBeNull();
  });
});
