import { describe, expect, it } from "bun:test";
import fixture from "../fixtures/cpc-2025.json";
import { wrappedSchema } from "../schema/wrapped";
import { deckOf, deckReducer, fieldsOf, startDeck } from "./deck-state";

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

describe("fieldsOf", () => {
  const decks = [wrapped.league, ...wrapped.managers];

  it("never gives two cards in a row the same field", () => {
    for (const deck of decks) {
      const fields = fieldsOf(deck.cards.map((card) => card.id));
      fields.slice(1).forEach((field, index) => expect(field).not.toBe(fields[index]));
    }
  });

  it("never puts a card with a large headshot on red", () => {
    for (const deck of decks) {
      const ids = deck.cards.map((card) => card.id);
      fieldsOf(ids).forEach((field, index) => {
        if (["L5", "L8", "M3", "M8", "M10", "M12"].includes(ids[index]))
          expect(field).not.toBe("red");
      });
    }
  });

  it("opens the league deck on red, then ink, then paper", () => {
    expect(fieldsOf(["L1", "L2", "L3"])).toEqual(["red", "ink", "paper"]);
  });
});
