/**
 * Tests for the Thread in local storage. Each kept Thread holds its season, so week N of a later season never shows the
 * Thread of week N of an earlier season. A Thread with no season counts as the first season of the client.
 */
import { beforeEach, describe, expect, it } from "bun:test";
import type { ThreadItem } from "./ask-thread";
import { clearThread, getThread, saveThread, THREAD_KEY } from "./thread-store";

const SEASON_2026 = { season: 2026, first: 2026 };
const SEASON_2027 = { season: 2027, first: 2026 };
const TOPIC: ThreadItem = { kind: "topic", key: "start-sit", team: 3, question: null };

beforeEach(() => {
  localStorage.clear();
});

describe("the Thread", () => {
  it("keeps a Thread of the same season and week, with the season in the stored value", () => {
    saveThread(3, 7, SEASON_2027, [TOPIC]);
    expect(getThread(3, 7, SEASON_2027)).toEqual([TOPIC]);
    expect(JSON.parse(localStorage.getItem(THREAD_KEY)!)["3"]).toMatchObject({
      season: 2027,
      week: 7,
    });
  });

  it("drops a Thread of the same week of another season", () => {
    saveThread(3, 7, SEASON_2026, [TOPIC]);
    expect(getThread(3, 7, SEASON_2027)).toEqual([]);
  });

  it("reads a Thread with no season as the first season", () => {
    localStorage.setItem(THREAD_KEY, JSON.stringify({ "3": { week: 7, entries: [TOPIC] } }));
    expect(getThread(3, 7, SEASON_2026)).toEqual([TOPIC]);
    expect(getThread(3, 7, SEASON_2027)).toEqual([]);
  });

  it("clears the Thread of the season and week", () => {
    saveThread(3, 7, SEASON_2027, [TOPIC]);
    clearThread(3, 7, SEASON_2027);
    expect(getThread(3, 7, SEASON_2027)).toEqual([]);
  });
});
