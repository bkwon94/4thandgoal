import type { Finish, FinishPath, PlanWeek, WeekPlan, WeekSim } from "../schema/sim-types";
import { nameOf, recordText } from "./format";
import { type GoalKey, seedOf } from "./goals";

export const finishName = (finish: Finish, winsLeft: number) =>
  `${finish.more_wins}-${winsLeft - finish.more_wins}`;

export const finishLine = (finish: Finish, winsLeft: number) =>
  `${finishName(finish, winsLeft)} · ends ${recordText(finish.record)} · ${Math.round(finish.chance)}% likely`;

function reach(goal: GoalKey, mine: boolean): string {
  const who = mine ? "You" : "They";
  const seed = seedOf(goal);
  if (seed !== null) return `${who} get the ${seed} seed`;
  if (goal === "bye") return `${who} get a bye`;
  return mine ? "You're in" : "They're in";
}

export const sureText = (goal: GoalKey, mine: boolean) =>
  `${reach(goal, mine)} whatever the others do.`;

export function noneText(goal: GoalKey): string {
  const seed = seedOf(goal);
  if (seed !== null) return `No way to the ${seed} seed at this record.`;
  return goal === "bye" ? "No way to a bye at this record." : "No way in at this record.";
}

export const openText = "No Path to show at this record.";

export function conditionsText(sim: WeekSim, path: FinishPath): string {
  const parts = path.conditions.map(
    (condition) =>
      `${nameOf(sim, condition.roster_id)} ends ${recordText(condition.record)} or worse`,
  );
  if (parts.length === 1) return `If ${parts[0]}.`;
  if (parts.length === 2) return `If ${parts[0]} and ${parts[1]}.`;
  return `If ${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}.`;
}

export function happensText(path: FinishPath, goal: GoalKey, mine: boolean): string {
  const odds = reach(goal, mine);
  return `Happens ${Math.round(path.chance)}% · ${odds[0].toLowerCase()}${odds.slice(1)} ${path.odds}%.`;
}

export function planHeader(finish: Finish, plan: WeekPlan, goal: GoalKey, mine: boolean): string {
  const odds = reach(goal, mine);
  return `${mine ? "Your" : "Their"} plan to ${recordText(finish.record)} · ${odds[0].toLowerCase()}${odds.slice(1)} ${plan.odds}%`;
}

export function orderLine(
  finish: Finish,
  plan: WeekPlan,
  winsLeft: number,
  mine: boolean,
): string | null {
  if (!plan.any_order) return null;
  const wins = finish.more_wins;
  return `Any ${wins} ${wins === 1 ? "win" : "wins"} of ${mine ? "your" : "their"} ${winsLeft} ${wins === 1 ? "works" : "work"}. This is the most common order.`;
}

export function planResult(week: PlanWeek): string {
  const win = week.game === "win";
  if (week.median === null) return win ? "Win." : "Lose.";
  if (week.median === "above")
    return win ? "Win and beat the median." : "Lose, but beat the median.";
  return win ? "Win, but miss the median." : "Lose and miss the median.";
}

export function planScores(week: PlanWeek): string | null {
  const parts: string[] = [];
  if (week.win !== null) parts.push(`Score ${week.win} to win, ${week.win_sure} to be sure.`);
  if (week.median_score !== null)
    parts.push(`Score ${week.median_score} to beat the median, ${week.median_sure} to be sure.`);
  return parts.length > 0 ? parts.join(" ") : null;
}

export function planRootFor(sim: WeekSim, week: PlanWeek): string | null {
  if (week.root_for.length === 0) return null;
  return week.root_for
    .map((game) => `${nameOf(sim, game.winner)} over ${nameOf(sim, game.loser)}`)
    .join(" · ");
}
