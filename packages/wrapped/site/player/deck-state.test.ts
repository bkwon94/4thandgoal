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

  it("never gives two cards in a row the same family or the same ground", () => {
    for (const deck of decks) {
      const looks = looksOf(deck.cards.map((card) => card.id));
      looks.slice(1).forEach((look, index) => {
        expect(look.family).not.toBe(looks[index]!.family);
        expect(look.ground).not.toBe(looks[index]!.ground);
      });
    }
  });

  it("gives each card the family and the ground of the map", () => {
    expect(looksOf(["L1", "L2", "L3"])).toEqual([
      { family: "number", ground: "brand" },
      { family: "path", ground: "dark" },
      { family: "list", ground: "accent" },
    ]);
  });

  it("gives the median card the path family between the record and the chart of each week", () => {
    expect(looksOf(["M1", "M15", "M2"]).map((look) => look.family)).toEqual([
      "number",
      "path",
      "chart",
    ]);
  });

  it("moves a card to another ground when a dropped card puts two dark grounds in a row", () => {
    const looks = looksOf(["M2", "M4", "M5"]);
    expect(looks.map((look) => look.ground)).toEqual(["dark", "brand", "cool-1"]);
  });

  it("keeps the families and the grounds apart in each deck that drops a card with no story", () => {
    for (const ids of [LEAGUE_IDS, MANAGER_IDS]) {
      DROPS.forEach((drop) => {
        const looks = looksOf(ids.filter((id) => id !== drop));
        looks.slice(1).forEach((look, index) => {
          expect(look.ground).not.toBe(looks[index]!.ground);
          expect(look.family).not.toBe(looks[index]!.family);
        });
      });
    }
  });
});

const DROPS = ["L2", "L4", "L5", "L11", "L12", "M3", "M6", "M7", "M8", "M11", "M15"];
const LEAGUE_IDS = [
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
] as const;
const MANAGER_IDS = [
  "M1",
  "M15",
  "M2",
  "M3",
  "M4",
  "M8",
  "M5",
  "M6",
  "M7",
  "M9",
  "M10",
  "M11",
  "M12",
  "M13",
  "M14",
] as const;
