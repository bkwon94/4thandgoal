/**
 * Tests for the opened Topics in local storage. Each kept set holds its season, so week N of a later season shows each
 * Topic again. A set with no season counts as the first season of the client.
 */
import { beforeEach, describe, expect, it } from "bun:test";
import { getOpened, markOpened, OPENED_KEY } from "./opened-store";

const SEASON_2026 = { season: 2026, first: 2026 };
const SEASON_2027 = { season: 2027, first: 2026 };

beforeEach(() => {
  localStorage.clear();
});

describe("the opened Topics", () => {
  it("keeps an opened Topic of the same season and week, with the season in the stored value", () => {
    markOpened(3, 7, SEASON_2027, "start-sit", "fact");
    expect(getOpened(3, 7, SEASON_2027)).toEqual({ "start-sit": "fact" });
    expect(JSON.parse(localStorage.getItem(OPENED_KEY)!)["3"]).toMatchObject({
      season: 2027,
      week: 7,
    });
  });

  it("drops an opened Topic of the same week of another season", () => {
    markOpened(3, 7, SEASON_2026, "start-sit", "fact");
    expect(getOpened(3, 7, SEASON_2027)).toEqual({});
  });

  it("reads an opened Topic with no season as the first season", () => {
    localStorage.setItem(
      OPENED_KEY,
      JSON.stringify({ "3": { week: 7, topics: { "start-sit": "fact" } } }),
    );
    expect(getOpened(3, 7, SEASON_2026)).toEqual({ "start-sit": "fact" });
    expect(getOpened(3, 7, SEASON_2027)).toEqual({});
  });
});
