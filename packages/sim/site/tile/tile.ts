import { nameOf, oddsText, roundName, winText } from "../page/format";
import type { SimPage, WeekSim } from "../schema/sim-types";

export type TeamTile = { label: string; odds: string; line: string };

export type SimTileData = { fact: string | null; teams: Record<number, TeamTile | null> };

function playoffLine(sim: WeekSim, page: SimPage): string {
  const playoffs = page.playoffs!;
  if (playoffs.game !== null) {
    const index = playoffs.rounds.findIndex((round) => round.week === playoffs.game!.week);
    const vs = `Week ${playoffs.game.week} vs ${nameOf(sim, playoffs.game.opponent)}.`;
    return `${vs} ${winText(index, playoffs.rounds.length)}`;
  }
  if (playoffs.bye && playoffs.week !== null)
    return `Seed ${playoffs.seed}, a bye in week ${playoffs.week}.`;
  return `Seed ${playoffs.seed}, in the ${roundName(0, playoffs.rounds.length).toLowerCase()}.`;
}

function teamTile(sim: WeekSim, page: SimPage): TeamTile | null {
  const playoffs = page.playoffs;
  if (playoffs === null)
    return { label: "Playoff odds", odds: oddsText(page.playoff), line: page.sentence };
  if (playoffs.champion !== null || !playoffs.alive) return null;
  return { label: "Title odds", odds: oddsText(playoffs.title), line: playoffLine(sim, page) };
}

export function simTileOf(sim: WeekSim): SimTileData {
  const teams = Object.fromEntries(
    Object.values(sim.pages).map((page) => [page.you, teamTile(sim, page)]),
  );
  return { fact: sim.fact, teams };
}
