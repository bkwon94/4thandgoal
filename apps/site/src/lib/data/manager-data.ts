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

const SCHEMA_VERSION = 1;

function managersFileOf(season: string): string {
  return join(process.cwd(), "public", season, "managers.json");
}

const currentSeason = (): string => String(clientValues.season);

function byRecord(a: ManagerEntry, b: ManagerEntry): number {
  return b.wins - a.wins || b.points_for - a.points_for;
}

export function loadManagers(season: string = currentSeason()): Managers | null {
  const data = readPublished(managersFileOf(season), SCHEMA_VERSION, managersFileSchema);
  if (data === null) return null;
  const { through, managers } = data;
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

export function managersSeasons(): string[] {
  return seasonsWith("managers.json");
}

export function currentManagersHref(): string | null {
  return seasonManagersHref(currentSeason());
}

export function seasonManagersHref(season: string): string | null {
  if (!clientValues.packages.includes("managers")) return null;
  return existsSync(managersFileOf(season)) ? managersHref(season) : null;
}

export function loadSeasonWeeks(season: string): SeasonWeek[][] | null {
  const data = readPublished(managersFileOf(season), SCHEMA_VERSION, managersFileSchema);
  return data === null ? null : data.managers.map((entry) => entry.weeks);
}
