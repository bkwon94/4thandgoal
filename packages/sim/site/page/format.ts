import type { WeekSim } from "../schema/sim-types";

export const LABEL = "font-mono text-label leading-tight font-bold tracking-caps uppercase";

export const nameOf = (sim: WeekSim, id: number) => sim.names[id] ?? `Team ${id}`;

export const recordText = ([wins, losses]: [number, number]) => `${wins}-${losses}`;

export const PRESS =
  "press outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export const CARD = "flex min-w-0 flex-col gap-sp-2 rounded-card border border-rule bg-card p-sp-3";

export function oddsText(value: number | null, about = false): string {
  if (value === null) return "–";
  return about ? `about ${value}%` : `${value}%`;
}

type Result = { game: "win" | "loss"; median: "above" | "below" | null };

export function resultName({ game, median }: Result): string {
  const head = game === "win" ? "Win" : "Lose";
  if (median === null) return head;
  return `${head}, ${median === "above" ? "beat" : "miss"} median`;
}

export const chanceText = (chance: number) => `${Math.round(chance)}% likely`;

export const winsText = (wins: number) =>
  wins === 0 ? "No wins" : wins === 1 ? "+1 win" : `+${wins} wins`;

export function roundName(index: number, count: number): string {
  if (index === count - 1) return "Final";
  if (index === count - 2) return "Semifinals";
  return `Round ${index + 1}`;
}

export function winText(index: number, count: number): string {
  if (index === count - 1) return "Win and you take the title.";
  return `Win and you reach the ${roundName(index + 1, count).toLowerCase()}.`;
}

export const scoreText = (score: number) => score.toFixed(1);
