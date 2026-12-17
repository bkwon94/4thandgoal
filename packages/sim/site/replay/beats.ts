import type { ReplaySeason } from "./season";

export type Beat =
  | { kind: "week"; index: number; ms: number }
  | { kind: "split"; index: 0; ms: number }
  | { kind: "final"; index: 0; ms: number }
  | { kind: "draw"; index: number; ms: number }
  | { kind: "result"; index: number; ms: number }
  | { kind: "champion"; index: 0; ms: number };

const HOLD = {
  week: 1500,
  split: 1800,
  final: 1400,
  draw: 1000,
  result: 1800,
  champion: 0,
} as const;

export function beatsOf(season: ReplaySeason): Beat[] {
  return [
    ...season.weeks.map((_, index) => ({ kind: "week" as const, index, ms: HOLD.week })),
    { kind: "split", index: 0, ms: HOLD.split },
    { kind: "final", index: 0, ms: HOLD.final },
    ...season.rounds.flatMap((_, index) => [
      { kind: "draw" as const, index, ms: HOLD.draw },
      { kind: "result" as const, index, ms: HOLD.result },
    ]),
    { kind: "champion", index: 0, ms: HOLD.champion },
  ];
}

export function runLength(beats: Beat[]): number {
  return beats.reduce((total, beat) => total + beat.ms, 0);
}
