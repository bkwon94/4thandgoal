import type { BoardTeam, GoalOdds, SimPage, WeekSim } from "../schema/sim-types";

export type GoalKey = "spot" | "bye" | `seed-${number}`;

export const seedOf = (goal: GoalKey): number | null =>
  goal.startsWith("seed-") ? Number(goal.slice("seed-".length)) : null;

export function goalName(goal: GoalKey): string {
  const seed = seedOf(goal);
  if (seed !== null) return `the ${seed} seed`;
  return goal === "bye" ? "a bye" : "a playoff spot";
}

export function goalShort(goal: GoalKey): string {
  const seed = seedOf(goal);
  if (seed !== null) return `Seed ${seed}`;
  return goal === "bye" ? "Bye" : "Spot";
}

export function pageGoals(page: SimPage): Record<string, GoalOdds> {
  if (Object.keys(page.goals).length > 0) return page.goals;
  return { spot: { odds: page.playoff, status: page.status } };
}

export const openGoal = (page: SimPage): GoalKey => (page.open_goal ?? "spot") as GoalKey;

export function boardOf(sim: WeekSim): BoardTeam[] {
  if (sim.board.length > 0) return sim.board;
  return Object.values(sim.teams).map((team) => ({
    roster_id: team.roster_id,
    goals: { spot: { odds: team.playoff, status: "open" as const } },
    clinch: [],
  }));
}

export const boardOdds = (team: BoardTeam, goal: GoalKey): number => team.goals[goal]?.odds ?? 0;

export function boardOrder(
  sim: WeekSim,
  goal: GoalKey,
  board: BoardTeam[] = boardOf(sim),
): BoardTeam[] {
  const record = (id: number) => sim.records[id] ?? [0, 0, 0, 0];
  const standings = (a: number, b: number) => {
    const [aw, , apf, apa = 0] = record(a);
    const [bw, , bpf, bpa = 0] = record(b);
    return bw - aw || bpf - apf || bpa - apa || a - b;
  };
  return [...board].sort(
    (a, b) => boardOdds(b, goal) - boardOdds(a, goal) || standings(a.roster_id, b.roster_id),
  );
}

export type StatusPill = { kind: "clinched" | "out"; label: string };

export function pillOf(team: BoardTeam, goal: GoalKey): StatusPill | null {
  const status = (key: string) => team.goals[key]?.status;
  if (status(goal) === "out") return { kind: "out", label: "Out" };
  if (status(goal) !== "in") return null;
  const seed = seedOf(goal);
  if (seed !== null) return { kind: "clinched", label: `Clinched ${seed} seed` };
  if (status("seed-1") === "in") return { kind: "clinched", label: "Clinched 1 seed" };
  if (status("bye") === "in") return { kind: "clinched", label: "Clinched bye" };
  return { kind: "clinched", label: "Clinched spot" };
}

export const hasBye = (sim: WeekSim) => sim.parameters.bye_count > 0;
