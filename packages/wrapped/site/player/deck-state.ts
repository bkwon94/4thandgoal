import type { WrappedGround } from "@cpc/design/brand/brand";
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

type Family = "path" | "chart" | "player" | "number" | "versus" | "list";

type Ground = "dark" | WrappedGround;

const GROUND_ORDER: readonly Ground[] = ["dark", "brand", "accent", "cool-1", "cool-2"];

export type Look = { family: Family; ground: Ground };

const LOOKS: Readonly<Record<CardId, Look>> = {
  L1: { family: "number", ground: "brand" },
  L2: { family: "path", ground: "dark" },
  L3: { family: "list", ground: "accent" },
  L4: { family: "chart", ground: "dark" },
  L5: { family: "versus", ground: "brand" },
  L6: { family: "number", ground: "dark" },
  L7: { family: "list", ground: "cool-1" },
  L8: { family: "player", ground: "brand" },
  L9: { family: "versus", ground: "dark" },
  L10: { family: "chart", ground: "accent" },
  L11: { family: "versus", ground: "cool-2" },
  L12: { family: "path", ground: "dark" },
  L13: { family: "number", ground: "brand" },
  L14: { family: "list", ground: "cool-1" },
  M1: { family: "number", ground: "brand" },
  M2: { family: "chart", ground: "dark" },
  M3: { family: "player", ground: "accent" },
  M4: { family: "versus", ground: "dark" },
  M5: { family: "list", ground: "cool-1" },
  M6: { family: "chart", ground: "dark" },
  M7: { family: "versus", ground: "accent" },
  M8: { family: "number", ground: "cool-2" },
  M9: { family: "number", ground: "dark" },
  M10: { family: "list", ground: "accent" },
  M11: { family: "versus", ground: "brand" },
  M12: { family: "player", ground: "dark" },
  M13: { family: "path", ground: "cool-1" },
  M14: { family: "number", ground: "cool-2" },
  M15: { family: "versus", ground: "cool-1" },
};

export function looksOf(ids: readonly CardId[]): Look[] {
  const looks: Look[] = [];
  ids.forEach((id, index) => {
    const own = LOOKS[id];
    const before = looks[index - 1]?.ground;
    const after = ids[index + 1] ? LOOKS[ids[index + 1]!].ground : undefined;
    const ground =
      own.ground !== before
        ? own.ground
        : GROUND_ORDER.find((each) => each !== before && each !== after)!;
    looks.push({ family: own.family, ground });
  });
  return looks;
}
