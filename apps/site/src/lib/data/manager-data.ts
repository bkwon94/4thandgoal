/**
 * Reads the season managers file from public/ at build time and joins it with the last week of the rankings file.
 * The file sits beside the rankings file, so a missing file means the pipeline has not written it yet.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { managersHref } from "../routes";
import { managersFileSchema } from "@cpc/managers/schema/managers";
import type {
  Manager,
  ManagerEntry,
  Managers,
  SeasonWeek,
} from "@cpc/managers/schema/manager-types";
import { clientValues } from "../../generated/client-values";
import { readPublished } from "./published-file";
import { loadRankings } from "./rankings-data";
import { seasonsWith } from "./week-data";
import type { RankingsRow } from "@cpc/rankings/schema/rankings-types";

/* The managers file layout version this site reads. It counts apart from the page JSON version. */
const SCHEMA_VERSION = 1;

/* The managers file of a season. */
function managersFileOf(season: string): string {
  return join(process.cwd(), "public", season, "managers.json");
}

/* The current season of the client. The menu and the home tile link its managers index. */
const currentSeason = (): string => String(clientValues.season);

/* The standings order with no rankings file: more wins first, then more points. */
function byRecord(a: ManagerEntry, b: ManagerEntry): number {
  return b.wins - a.wins || b.points_for - a.points_for;
}

/* A schema change must fail the build loud, the same rule as the week reader. A missing file is not an error:
   the site ships before the pipeline writes the file, so the routes do not build and the menu has no entry. */
export function loadManagers(season: string = currentSeason()): Managers | null {
  const data = readPublished(managersFileOf(season), SCHEMA_VERSION, managersFileSchema);
  if (data === null) return null;
  const { through, managers } = data;
  // One number has one source, so the odds and the power rank come from the last week of the rankings file of the season.
  const weeks = loadRankings(season)?.weeks ?? [];
  const rowsOf = (index: number) =>
    new Map((weeks.at(index)?.rows ?? []).map((row) => [row.roster_id, row]));
  const last = rowsOf(-1);
  const before = weeks.length > 1 ? rowsOf(-2) : new Map<number, RankingsRow>();
  const fallback = [...managers].sort(byRecord).map((entry) => entry.roster_id);
  const joined: Manager[] = managers.map((entry) => {
    const row = last.get(entry.roster_id);
    const prior = before.get(entry.roster_id)?.odds;
    const odds = row?.odds ?? null;
    return {
      ...entry,
      standing: row ? row.components.standing : fallback.indexOf(entry.roster_id) + 1,
      rank: row?.rank ?? null,
      movement: row?.movement ?? null,
      odds,
      odds_change: odds && prior ? odds.playoff - prior.playoff : null,
    };
  });
  return {
    season: data.season,
    through,
    managers: joined.sort((a, b) => a.standing - b.standing),
  };
}

/* Each season with a managers file. Each one builds its managers routes, so a page of an older season keeps its links. */
export function managersSeasons(): string[] {
  return seasonsWith("managers.json");
}

/* The masthead link to the managers index of the current season. A season with no file has no route, so no link.
   A client that omits the managers package has no route either, even with a managers file in its published data.
   The link is a plain anchor, so the route builder puts the base path in it. */
export function currentManagersHref(): string | null {
  return seasonManagersHref(currentSeason());
}

/* The managers index of the season a page shows, for the links from its team names. A season with no managers file
   has no route, so its page gets null and plain names. */
export function seasonManagersHref(season: string): string | null {
  if (!clientValues.packages.includes("managers")) return null;
  return existsSync(managersFileOf(season)) ? managersHref(season) : null;
}

/* The saved weeks of every team of a season, one list per team, for the Trend tiles of the week page of that season.
   An older season keeps its own managers file, so its pages read it and not the latest file. No file gives null. */
export function loadSeasonWeeks(season: string): SeasonWeek[][] | null {
  const data = readPublished(managersFileOf(season), SCHEMA_VERSION, managersFileSchema);
  return data === null ? null : data.managers.map((entry) => entry.weeks);
}
