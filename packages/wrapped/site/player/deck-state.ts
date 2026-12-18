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

export type Field = "red" | "ink" | "paper";

const FIELD_OF: Record<CardId, Field> = {
  L1: "red",
  L2: "ink",
  L3: "paper",
  L4: "red",
  L5: "paper",
  L6: "ink",
  L7: "red",
  L8: "paper",
  L9: "ink",
  L10: "paper",
  L11: "ink",
  L12: "paper",
  L13: "red",
  M1: "red",
  M2: "paper",
  M3: "ink",
  M4: "red",
  M5: "paper",
  M6: "red",
  M7: "ink",
  M8: "paper",
  M9: "ink",
  M10: "paper",
  M11: "ink",
  M12: "paper",
  M13: "ink",
  M14: "red",
};

const LARGE_HEADSHOT: ReadonlySet<CardId> = new Set(["L5", "L8", "M3", "M8", "M10", "M12"]);

export function fieldsOf(ids: readonly CardId[]): Field[] {
  const fields: Field[] = [];
  ids.forEach((id, index) => {
    const allowed = (field: Field) =>
      field !== fields[index - 1] && !(field === "red" && LARGE_HEADSHOT.has(id));
    const next = ids[index + 1];
    const choices: Field[] = [FIELD_OF[id], "paper", "ink", "red"];
    const field =
      choices.find(
        (choice) =>
          allowed(choice) && (choice === FIELD_OF[id] || choice !== (next && FIELD_OF[next])),
      ) ??
      choices.find(allowed) ??
      "paper";
    fields.push(field);
  });
  return fields;
}
