import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
// WARNING: Next.js loads next.config without the tsconfig @ alias, and next.config imports this reader, so an @ import here breaks the build.
import { weekHref } from "../routes";
import { parseVersioned } from "./published-file";
import { clientValues } from "../../generated/client-values";
import { playoffRound } from "@cpc/week/parts/bracket-model";
import { weekPageSchema } from "@cpc/week/schema/week";
import type { WeekPage, WeekSummary } from "@cpc/week/schema/week-types";

const publicDir = () => join(process.cwd(), "public");
const SEASON_DIR = /^\d{4}$/;
const WEEK_DIR = /^week-\d{2}$/;

export type WeekRef = { season: string; week: string };

function dirsMatching(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && pattern.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

export function seasonsWith(name: string): string[] {
  const root = publicDir();
  return dirsMatching(root, SEASON_DIR).filter((season) => existsSync(join(root, season, name)));
}

export function listWeeks(): WeekRef[] {
  const root = publicDir();
  return dirsMatching(root, SEASON_DIR).flatMap((season) =>
    dirsMatching(join(root, season), WEEK_DIR)
      .filter((week) => existsSync(join(root, season, week, "page.json")))
      .map((week) => ({ season, week })),
  );
}

const SCHEMA_VERSION = 2;

export function loadWeek(season: string, week: string): WeekPage {
  return parseVersioned(
    join(publicDir(), season, week, "page.json"),
    SCHEMA_VERSION,
    weekPageSchema,
  );
}

export function weekSeasons(): string[] {
  return [...new Set(listWeeks().map((ref) => ref.season))];
}

export function pastSeasons(): string[] {
  return weekSeasons()
    .filter((season) => season !== String(clientValues.season))
    .reverse();
}

export function listWeekSummaries(season?: string): WeekSummary[] {
  return listWeeks()
    .filter((ref) => season === undefined || ref.season === season)
    .sort(
      (a, b) => Number(b.season) - Number(a.season) || weekNumberOf(b.week) - weekNumberOf(a.week),
    )
    .map(({ season, week }) => {
      const page = loadWeek(season, week);
      return {
        number: page.week,
        dates: page.dates,
        href: weekHref(season, week),
        pickTeams: page.pick
          ? ([page.pick.sides[0].team.name, page.pick.sides[1].team.name] as [string, string])
          : null,
        round: playoffRound(page),
      };
    });
}

export function weekNumberOf(week: string): number {
  return Number(week.slice("week-".length));
}
