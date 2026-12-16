import type { WeekSim } from "../schema/sim-types";
import { nameOf } from "../page/format";
import { boardOdds, boardOrder, pillOf } from "../page/goals";

export type PreviewRow = {
  id: number;
  name: string;
  record: [number, number];
  odds: number;
  pill: string | null;
};

export type PreviewData = { rows: PreviewRow[] };

export function previewOf(sim: WeekSim): PreviewData {
  const rows = boardOrder(sim, "spot").map((team) => {
    const [wins, losses] = sim.records[team.roster_id] ?? [0, 0];
    return {
      id: team.roster_id,
      name: nameOf(sim, team.roster_id),
      record: [wins, losses] as [number, number],
      odds: boardOdds(team, "spot"),
      pill: pillOf(team, "spot")?.label ?? null,
    };
  });
  return { rows };
}
