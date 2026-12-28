import { describe, expect, it } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import median from "../fixtures/cpc-2026-median.json";
import { wrappedSchema } from "./wrapped";

describe("wrappedSchema", () => {
  it("reads the cpc 2025 decks of the pipeline: 14 league cards and 12 manager decks", () => {
    const wrapped = wrappedSchema.parse(fixture);
    expect(wrapped.season).toBe(2025);
    expect(wrapped.card_seconds).toBe(8);
    expect(wrapped.league.cards.map((card) => card.id)).toEqual([
      "L1",
      "L2",
      "L3",
      "L4",
      "L5",
      "L6",
      "L7",
      "L8",
      "L9",
      "L10",
      "L11",
      "L12",
      "L14",
      "L13",
    ]);
    expect(wrapped.managers).toHaveLength(12);
    const dkim = wrapped.managers.find((deck) => deck.team?.manager === "dkim475");
    expect(dkim?.team?.roster_id).toBe(9);
    expect(dkim?.cards).toHaveLength(14);
  });

  it("takes the bad breaks of each team on L4 and the two sides of the upsets on L5", () => {
    const wrapped = wrappedSchema.parse(fixture);
    const [l4, l5] = wrapped.league.cards.filter((card) => card.id === "L4" || card.id === "L5");
    if (l4?.id !== "L4" || l5?.id !== "L5") throw new Error("no L4 or L5 card");
    expect(l4.data.teams.map((row) => row.count)).toEqual([7, 6, 6, 5, 5, 5, 4, 4, 3, 3, 3, 2]);
    expect(l4.data.team.team).toBe("Woody's World");
    expect([l5.data.count, l5.data.wins.count, l5.data.losses.count]).toEqual([33, 6, 5]);
    expect(l5.data.losses.games.map((game) => game.gap)).toEqual([5.12, 29.94, 18.67, 1.39, 9.93]);
    expect(l5.data.biggest.week).toBe(9);
  });

  it("takes the median card and the split record of a season with the median game", () => {
    const deck = wrappedSchema.shape.league.parse({ team: median.team, cards: median.cards });
    expect(deck.cards.map((card) => card.id)).toEqual(["M1", "M15"]);
    const [m1, m15] = deck.cards;
    if (m1?.id !== "M1" || m15?.id !== "M15") throw new Error("no M1 or M15 card");
    expect(m1.data.median).toEqual({
      head_to_head_wins: 10,
      head_to_head_losses: 4,
      median_wins: 7,
      median_losses: 7,
    });
    expect([m15.data.seed, m15.data.seed_without, m15.data.biggest?.week]).toEqual([5, 3, 12]);
    expect(m15.data.weeks.map((week) => week.week)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
    ]);
    expect(m15.data.weeks[11]).toEqual({
      week: 12,
      score: 96.49,
      week_median: 109.78,
      won: true,
      median_won: false,
    });
  });

  it("takes the luck score of each team of the league luck card, in rank order", () => {
    const wrapped = wrappedSchema.parse(fixture);
    const l14 = wrapped.league.cards.find((card) => card.id === "L14");
    if (l14?.id !== "L14") throw new Error("no L14 card");
    expect(l14.data.league.map((row) => row.score)).toEqual([
      2.5, 3.5, 4, 4, 5.75, 7, 7.75, 7.75, 8.25, 8.25, 8.5, 9.25,
    ]);
  });

  it("refuses a card whose data does not fit its id", () => {
    const broken = structuredClone(fixture);
    broken.league.cards[0].data = { games: "many" } as never;
    expect(wrappedSchema.safeParse(broken).success).toBe(false);
  });
});
