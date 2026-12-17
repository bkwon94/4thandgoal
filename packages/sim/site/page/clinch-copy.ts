import type { ClinchLine, ClinchWay, WeekSim } from "../schema/sim-types";
import { nameOf } from "./format";

const OTHERS_SHOWN = 2;

function listText(items: string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function ownResults(way: ClinchWay, medianGame: boolean): string[] {
  const parts: string[] = [];
  if (way.game !== null) {
    const result = way.game === "win" ? "win" : "loss";
    parts.push(medianGame && way.median === null ? `any ${result}` : `a ${result}`);
  }
  if (way.median !== null) parts.push(way.median === "above" ? "a median win" : "a median miss");
  return parts;
}

function otherResult(sim: WeekSim, other: ClinchWay["others"][number]): string {
  const team = nameOf(sim, other.kind === "game" ? other.loser : other.roster_id);
  const result =
    other.kind === "game" ? "loss" : `median ${other.median === "above" ? "win" : "miss"}`;
  const to = other.kind === "game" ? ` to ${nameOf(sim, other.winner)}` : "";
  if (/^the\s/i.test(team)) return `a ${result} by ${team}${to}`;
  return `${/^[aeiou]/i.test(team) ? "an" : "a"} ${team} ${result}${to}`;
}

function wayText(sim: WeekSim, line: ClinchLine, way: ClinchWay, shown: number): string {
  const head =
    line.status === "in"
      ? `Clinches ${line.goal === "spot" ? "a spot" : "a bye"}`
      : line.goal === "spot"
        ? "Out of the playoffs"
        : "Out of the bye race";
  const others = way.others.map((other) => otherResult(sim, other));
  const more = others.length - shown;
  const parts = [
    ...ownResults(way, sim.parameters.median_game),
    ...others.slice(0, shown),
    ...(more > 0 ? [`${more} more ${more === 1 ? "result" : "results"}`] : []),
  ];
  const text =
    parts.length === 0 ? `${head} whatever happens this week` : `${head} with ${listText(parts)}`;
  return text.endsWith(".") ? text : `${text}.`;
}

export const clinchText = (sim: WeekSim, line: ClinchLine): string =>
  wayText(sim, line, line.ways[0], OTHERS_SHOWN);

export const clinchWayTexts = (sim: WeekSim, line: ClinchLine): string[] =>
  line.ways.map((way) => wayText(sim, line, way, Infinity));

export const clinchLinesOf = (lines: ClinchLine[], goal: string): ClinchLine[] =>
  lines.filter((line) => line.goal === goal);
