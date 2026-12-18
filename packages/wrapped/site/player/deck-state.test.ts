import { describe, expect, it } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import { wrappedSchema } from "../schema/wrapped";
import { deckOf, deckReducer, looksOf, startDeck } from "./deck-state";

const wrapped = wrappedSchema.parse(fixture);

describe("deckReducer", () => {
  it("moves to the next card when the time of a card ends, and stays on the last card", () => {
    let state = startDeck(3);
    state = deckReducer(state, { type: "timeUp" });
    expect(state.index).toBe(1);
    state = deckReducer(deckReducer(state, { type: "timeUp" }), { type: "timeUp" });
    expect(state).toMatchObject({ index: 2, ended: true, closed: false });
  });

  it("goes forward on next and back on back, and starts the first card again on back", () => {
    let state = deckReducer(deckReducer(startDeck(4), { type: "next" }), { type: "next" });
    expect(state).toMatchObject({ index: 2, direction: 1 });
    state = deckReducer(state, { type: "back" });
    expect(state).toMatchObject({ index: 1, direction: -1 });
    const first = deckReducer(state, { type: "back" });
    const again = deckReducer(first, { type: "back" });
    expect(again.index).toBe(0);
    expect(again.run).toBeGreaterThan(first.run);
  });

  it("closes the deck on next from the last card", () => {
    const last = deckReducer(deckReducer(startDeck(2), { type: "next" }), { type: "timeUp" });
    expect(deckReducer(last, { type: "next" }).closed).toBe(true);
  });
});

describe("deckOf", () => {
  it("gives the league deck for league and the deck of a roster for its id", () => {
    expect(deckOf(wrapped, "league")?.team).toBeNull();
    expect(deckOf(wrapped, "9")?.team?.manager).toBe("dkim475");
  });

  it("gives no deck for an unknown roster id", () => {
    expect(deckOf(wrapped, "99")).toBeNull();
    expect(deckOf(wrapped, "nine")).toBeNull();
  });
});

describe("looksOf", () => {
  const decks = [wrapped.league, ...wrapped.managers];

  it("never gives two cards in a row the same tone", () => {
    for (const deck of decks) {
      const looks = looksOf(deck.cards.map((card) => card.id));
      looks.slice(1).forEach((look, index) => expect(look.tone).not.toBe(looks[index]!.tone));
    }
  });

  it("opens each deck on the first color of the client, a brand color", () => {
    for (const deck of decks) expect(looksOf(deck.cards.map((card) => card.id))[0]!.tone).toBe(0);
  });

  it("fills the ground of a hero card with its color and keeps the ink under the rest", () => {
    expect(looksOf(["L1", "L2", "M12", "M6"])).toEqual([
      { tone: 0, ground: "fill" },
      { tone: 1, ground: "ink" },
      { tone: 2, ground: "fill" },
      { tone: 3, ground: "ink" },
    ]);
  });
});
