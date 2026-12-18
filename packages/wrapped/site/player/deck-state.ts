import { WRAPPED_TONES } from "@cpc/design/brand/brand";
import type { CardId, Deck, Wrapped } from "../schema/wrapped";

export type DeckState = {
  index: number;
  count: number;
  direction: 1 | -1;
  run: number;
  ended: boolean;
  closed: boolean;
};

export type DeckAction = { type: "next" } | { type: "back" } | { type: "timeUp" };

export function startDeck(count: number): DeckState {
  return { index: 0, count, direction: 1, run: 0, ended: false, closed: false };
}

function moveTo(state: DeckState, index: number, direction: 1 | -1): DeckState {
  return { ...state, index, direction, run: state.run + 1, ended: false };
}

export function deckReducer(state: DeckState, action: DeckAction): DeckState {
  const last = state.index === state.count - 1;
  switch (action.type) {
    case "next":
      return last ? { ...state, closed: true } : moveTo(state, state.index + 1, 1);
    case "back":
      return moveTo(state, Math.max(0, state.index - 1), -1);
    case "timeUp":
      return last ? { ...state, ended: true } : moveTo(state, state.index + 1, 1);
  }
}

const ROSTER_ID = /^\d+$/;

export function deckOf(wrapped: Wrapped, key: string): Deck | null {
  if (key === "league") return wrapped.league;
  if (!ROSTER_ID.test(key)) return null;
  return wrapped.managers.find((deck) => deck.team?.roster_id === Number(key)) ?? null;
}

export type Look = { tone: number; ground: "fill" | "ink" };

const FILL_CARDS: ReadonlySet<CardId> = new Set([
  "L1",
  "L5",
  "L13",
  "M1",
  "M3",
  "M5",
  "M12",
  "M14",
]);

export function looksOf(ids: readonly CardId[]): Look[] {
  return ids.map((id, index) => ({
    tone: index % WRAPPED_TONES,
    ground: FILL_CARDS.has(id) ? "fill" : "ink",
  }));
}
