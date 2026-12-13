/**
 * Tests for the season of a value that the browser stores. A value of the season reads, a value of another season
 * drops, and a value with no season counts as the first season of the client.
 */
import { describe, expect, it } from "bun:test";
import { inSeason } from "./stored-season";

const SEASONS_2027 = { season: 2027, first: 2026 };

describe("inSeason", () => {
  it("keeps a value of the same season", () => {
    expect(inSeason(2027, SEASONS_2027)).toBe(true);
  });

  it("drops a value of another season", () => {
    expect(inSeason(2026, SEASONS_2027)).toBe(false);
  });

  it("reads a value with no season as the first season", () => {
    expect(inSeason(undefined, SEASONS_2027)).toBe(false);
    expect(inSeason(undefined, { season: 2026, first: 2026 })).toBe(true);
  });

  it("reads a season that is not a number as no season", () => {
    expect(inSeason("2027", SEASONS_2027)).toBe(false);
    expect(inSeason("2027", { season: 2026, first: 2026 })).toBe(true);
  });
});
