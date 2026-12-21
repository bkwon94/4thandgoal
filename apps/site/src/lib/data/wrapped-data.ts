import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { wrappedSchema } from "@cpc/wrapped/schema/wrapped";
import type { DoorTeam } from "./front-door-data";
import { listWeeks, loadWeek } from "./week-data";

export type WrappedFile = { src: string; avatars: Record<string, string> };

export type WrappedHome = WrappedFile & { season: number; leagueName: string; teams: DoorTeam[] };

const ORIGIN = "http://site.local";

function readWrapped(season: string) {
  const file = join(process.cwd(), "public", season, "wrapped.json");
  if (!existsSync(file)) return null;
  return wrappedSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

function latestWeek(season: string) {
  const latest = listWeeks()
    .filter((ref) => ref.season === season)
    .at(-1);
  return latest ? { ref: latest, page: loadWeek(latest.season, latest.week) } : null;
}

function avatarsOf(season: string, latest: ReturnType<typeof latestWeek>): Record<string, string> {
  if (!latest) return {};
  const base = `${ORIGIN}/${season}/${latest.ref.week}/`;
  return Object.fromEntries(
    Object.entries(latest.page.avatars).map(([rosterId, path]) => [
      rosterId,
      new URL(path, base).pathname,
    ]),
  );
}

export function loadWrapped(season: string): WrappedFile | null {
  if (!readWrapped(season)) return null;
  return { src: `/${season}/wrapped.json`, avatars: avatarsOf(season, latestWeek(season)) };
}

export function loadWrappedHome(season: string): WrappedHome | null {
  const wrapped = readWrapped(season);
  if (!wrapped) return null;
  const latest = latestWeek(season);
  const avatars = avatarsOf(season, latest);
  const teams = (latest?.page.table ?? []).map(({ team, standing }) => ({
    id: team.roster_id,
    name: team.name,
    avatar: avatars[String(team.roster_id)] ?? null,
    wins: standing.wins,
    losses: standing.losses,
    rank: standing.rank,
  }));
  teams.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  return {
    src: `/${season}/wrapped.json`,
    avatars,
    season: wrapped.season,
    leagueName: wrapped.league_name.trim(),
    teams,
  };
}
