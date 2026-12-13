/**
 * Tests for the waiver team pick in local storage. A pick survives a reload, and a blocked storage never throws.
 * A value that is not a whole roster id reads as no pick. The pick holds its season, so a pick of another season drops.
 */
import { beforeEach, describe, expect, it, spyOn } from "bun:test";
import { getTeamPick, setTeamPick } from "./team-pick-store";

const SEASON_2026 = { season: 2026, first: 2026 };
const SEASON_2027 = { season: 2027, first: 2026 };

beforeEach(() => {
  localStorage.clear();
});

describe("the team pick", () => {
  it("reads as no pick on a first visit", () => {
    expect(getTeamPick(SEASON_2026)).toBeNull();
  });

  it("reads back the roster id that a pick saved", () => {
    setTeamPick(7, 2026);
    expect(getTeamPick(SEASON_2026)).toBe(7);
  });

  it("saves under its own key, apart from the passphrase", () => {
    setTeamPick(7, 2026);
    expect(JSON.parse(localStorage.getItem("cpc.waiver-team")!)).toEqual({ season: 2026, team: 7 });
    expect(localStorage.getItem("cpc.passphrase")).toBeNull();
  });

  it("keeps a pick of the same season", () => {
    setTeamPick(7, 2027);
    expect(getTeamPick(SEASON_2027)).toBe(7);
  });

  it("drops a pick of another season", () => {
    setTeamPick(7, 2026);
    expect(getTeamPick(SEASON_2027)).toBeNull();
  });

  it("reads a pick with no season as the first season", () => {
    localStorage.setItem("cpc.waiver-team", "7");
    expect(getTeamPick(SEASON_2026)).toBe(7);
    expect(getTeamPick(SEASON_2027)).toBeNull();
  });

  it("reads a value that is not a roster id as no pick", () => {
    localStorage.setItem("cpc.waiver-team", "abc");
    expect(getTeamPick(SEASON_2026)).toBeNull();
  });

  it("reads as no pick and saves nothing when storage throws", () => {
    spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => setTeamPick(7, 2026)).not.toThrow();
    expect(getTeamPick(SEASON_2026)).toBeNull();
  });
});
