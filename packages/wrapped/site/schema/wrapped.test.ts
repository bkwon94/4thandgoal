import { describe, expect, it } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import { wrappedSchema } from "./wrapped";

describe("wrappedSchema", () => {
  it("reads the cpc 2025 decks of the pipeline: 13 league cards and 12 manager decks", () => {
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
      "L13",
    ]);
    expect(wrapped.managers).toHaveLength(12);
    const dkim = wrapped.managers.find((deck) => deck.team?.manager === "dkim475");
    expect(dkim?.team?.roster_id).toBe(9);
    expect(dkim?.cards).toHaveLength(13);
  });

  it("refuses a card whose data does not fit its id", () => {
    const broken = structuredClone(fixture);
    broken.league.cards[0].data = { games: "many" } as never;
    expect(wrappedSchema.safeParse(broken).success).toBe(false);
  });
});
