import type { JoinedOdds } from "../schema/manager-types";

export type RaceGroup = "in" | "bubble" | "out";

export type FinalSeed = { seed: number; playoffs: boolean };

export type FinalSeeds = Readonly<Record<number, FinalSeed>>;

export const RACE_WORDS: Record<RaceGroup, string> = { in: "In", bubble: "Bubble", out: "Out" };

const IN_FROM = 75;
const BUBBLE_FROM = 25;

export function raceGroup(odds: Pick<JoinedOdds, "playoff" | "status"> | null): RaceGroup | null {
  if (odds === null) return null;
  if (odds.status === "in") return "in";
  if (odds.status === "out") return "out";
  if (odds.playoff >= IN_FROM) return "in";
  return odds.playoff >= BUBBLE_FROM ? "bubble" : "out";
}
