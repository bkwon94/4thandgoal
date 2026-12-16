/**
 * The end of the regular season: the newest published week of a season is a playoff week.
 * The managers file and the rankings file stop at the last regular week, so the pages learn the end from the week page.
 */
import type { FinalSeed, FinalSeeds } from "@cpc/managers/page/race-group";
import type { WeekPage } from "@cpc/week/schema/week-types";
import { listWeeks, loadWeek } from "./week-data";

/* The newest week page of a season, or null when the season has no week. */
function newestWeek(season: string): WeekPage | null {
  const ref = listWeeks()
    .filter((week) => week.season === season)
    .at(-1);
  return ref ? loadWeek(ref.season, ref.week) : null;
}

export function regularSeasonOver(season: string): boolean {
  return newestWeek(season)?.edition === "playoff";
}

/* The seed of each team from the brackets of the newest week, or null while that week is a regular week. */
export function finalSeeds(season: string): FinalSeeds | null {
  const page = newestWeek(season);
  if (page?.edition !== "playoff") return null;
  const seeds: Record<number, FinalSeed> = {};
  const brackets = [
    { rounds: page.bracket?.winners ?? [], playoffs: true },
    { rounds: page.bracket?.losers ?? [], playoffs: false },
  ];
  for (const { rounds, playoffs } of brackets)
    for (const round of rounds)
      for (const side of [...round.byes, ...round.games.flatMap((game) => [game.a, game.b])])
        if (side && !(side.team.roster_id in seeds))
          seeds[side.team.roster_id] = { seed: side.seed, playoffs };
  return seeds;
}
