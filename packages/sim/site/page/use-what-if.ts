"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  BoardTeam,
  SetResult,
  SimPage,
  WeekCard,
  WeekSim,
  WhatIfAnswer,
} from "../schema/sim-types";
import type { WhatIfApi } from "../lib/what-if-api";

export type AnswerRuns = Pick<WhatIfAnswer, "teams" | "sample" | "sample_weights">;

export type Choice = Pick<SetResult, "game" | "median"> | null;

type State = {
  set: SetResult[];
  answer: { page: SimPage; board: BoardTeam[]; set: SetResult[]; runs: AnswerRuns } | null;
  card: WeekCard | null;
  pending: boolean;
  down: boolean;
};

export function heldCard(held: WeekCard | null, shown: WeekCard | null): WeekCard | null {
  if (held === null || shown === null || shown.week !== held.week) return shown ?? held;
  const goals = Object.fromEntries(
    Object.entries(held.goals).map(([key, goal]) => {
      const now = shown.goals[key];
      const pick = <T>(mine: T[][], theirs: T[][] | undefined) =>
        mine.map((rows, i) => (theirs?.[i]?.length ? theirs[i] : rows));
      return [
        key,
        {
          ...goal,
          odds: goal.odds.map((odds, i) => now?.odds[i] ?? odds),
          root_for: pick(goal.root_for, now?.root_for),
          median_root: pick(goal.median_root, now?.median_root),
        },
      ];
    }),
  );
  return { ...held, goals };
}

const EMPTY: State = { set: [], answer: null, card: null, pending: false, down: false };

export type WhatIf = {
  set: SetResult[];
  page: SimPage;
  board: BoardTeam[] | null;
  card: WeekCard | null;
  runs: AnswerRuns | null;
  pending: boolean;
  down: boolean;
  choose: (week: number, choice: Choice) => void;
  chooseAll: (set: SetResult[]) => void;
  reset: () => void;
};

export function useWhatIf(
  sim: Pick<WeekSim, "season" | "week">,
  file: SimPage,
  api: WhatIfApi | undefined,
): WhatIf {
  const [state, setState] = useState<State>(EMPTY);
  const call = useRef<AbortController | null>(null);

  const cancel = () => {
    call.current?.abort();
    call.current = null;
  };
  useEffect(() => cancel, []);

  const answered = state.set.length > 0 && state.answer !== null ? state.answer : null;
  const shown = answered?.page ?? file;
  const cardWeek = file.week_card?.week;

  const holdFor = (set: SetResult[], was: State) =>
    set.some((result) => result.week === cardWeek) ? (was.card ?? shown.week_card) : null;

  const start = (set: SetResult[]) => {
    setState((was) => ({ ...was, set, card: holdFor(set, was), pending: true }));
    const controller = new AbortController();
    call.current = controller;
    const failed = () =>
      setState((was) => {
        const kept = was.answer?.set ?? [];
        const card = kept.some((result) => result.week === cardWeek) ? was.card : null;
        return { ...was, set: kept, card, pending: false, down: true };
      });
    if (api === undefined) {
      failed();
      return;
    }
    api({ you: file.you, set }, controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        call.current = null;
        if (answer.season !== sim.season || answer.week !== sim.week) {
          failed();
          return;
        }
        setState((was) => ({
          ...was,
          answer: {
            page: answer.page,
            board: answer.board,
            set,
            runs: {
              teams: answer.teams,
              sample: answer.sample,
              sample_weights: answer.sample_weights,
            },
          },
          pending: false,
          down: false,
        }));
      },
      () => {
        if (controller.signal.aborted) return;
        call.current = null;
        failed();
      },
    );
  };

  const choose = useCallback(
    (week: number, choice: Choice) => {
      cancel();
      const rest = state.set.filter((result) => result.week !== week);
      const set =
        choice === null ? rest : [...rest, { week, ...choice }].sort((a, b) => a.week - b.week);
      if (set.length === 0) {
        setState({ ...EMPTY, down: state.down });
        return;
      }
      start(set);
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- start reads only refs, props, and setState
    [api, file.you, sim.season, sim.week, shown, state],
  );

  const chooseAll = useCallback(
    (set: SetResult[]) => {
      cancel();
      const sorted = [...set].sort((a, b) => a.week - b.week);
      if (sorted.length === 0) {
        setState({ ...EMPTY, down: state.down });
        return;
      }
      start(sorted);
    },
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- start reads only refs, props, and setState
    [api, file.you, sim.season, sim.week, shown, state],
  );

  const reset = useCallback(() => {
    cancel();
    setState(EMPTY);
  }, []);

  return {
    set: state.set,
    page: shown,
    board: answered !== null && answered.board.length > 0 ? answered.board : null,
    card: heldCard(state.card, shown.week_card),
    runs: answered?.runs ?? null,
    pending: state.pending,
    down: state.down,
    choose,
    chooseAll,
    reset,
  };
}
