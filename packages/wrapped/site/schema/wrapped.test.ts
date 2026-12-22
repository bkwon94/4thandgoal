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
  });

  it("refuses a card whose data does not fit its id", () => {
    const broken = structuredClone(fixture);
    broken.league.cards[0].data = { games: "many" } as never;
    expect(wrappedSchema.safeParse(broken).success).toBe(false);
  });
});
