import { describe, expect, it } from "bun:test";
import { leagueWrappedLabel, yourWrappedLabel } from "./labels";

describe("the labels of Wrapped", () => {
  it("names the deck of Your team with the season", () => {
    expect(yourWrappedLabel(2025)).toBe("Your 2025 Fantasy Season Wrapped");
  });

  it("names the league deck with the season and the league name, with no space at either end", () => {
    expect(leagueWrappedLabel(2025, "Cornerstone League")).toBe("2025 Cornerstone League Wrapped");
    expect(leagueWrappedLabel(2026, " NorCal Redraft Apex #6 ")).toBe(
      "2026 NorCal Redraft Apex #6 Wrapped",
    );
  });
});
