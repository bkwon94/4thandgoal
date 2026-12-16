/**
 * Reads the week page JSON files from public/ at build time.
 * The week folder is the data folder, so the route and the images share one path.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
// Relative imports, not the @ alias: next.config imports the readers, which import this module.
import { weekHref } from "../routes";
import { parseVersioned } from "./published-file";
import { clientValues } from "../../generated/client-values";
import { playoffRound } from "@cpc/week/parts/bracket-model";
import { weekPageSchema } from "@cpc/week/schema/week";
import type { WeekPage, WeekSummary } from "@cpc/week/schema/week-types";

/* The build and the tests both run from the repo root, so public/ sits under the working folder. Each call reads the
   working folder again, because a test points it at a fixture folder after this module loads. */
const publicDir = () => join(process.cwd(), "public");
const SEASON_DIR = /^\d{4}$/;
const WEEK_DIR = /^week-\d{2}$/;

/* The route params are the folder names, for example { season: "2026", week: "week-06" }. */
export type WeekRef = { season: string; week: string };

function dirsMatching(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && pattern.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

/* Each season folder that holds the season file `name`, such as managers.json, oldest first. */
export function seasonsWith(name: string): string[] {
  const root = publicDir();
  return dirsMatching(root, SEASON_DIR).filter((season) => existsSync(join(root, season, name)));
}

/* Every week folder that holds a page.json. A folder with only images is not a week page yet. */
export function listWeeks(): WeekRef[] {
  const root = publicDir();
  return dirsMatching(root, SEASON_DIR).flatMap((season) =>
    dirsMatching(join(root, season), WEEK_DIR)
      .filter((week) => existsSync(join(root, season, week, "page.json")))
      .map((week) => ({ season, week })),
  );
}

/* The page JSON layout version this site reads. */
const SCHEMA_VERSION = 2;

/* A schema change must fail the build loud, so a page never renders from keys it misreads. */
export function loadWeek(season: string, week: string): WeekPage {
  // The version check runs first, so a layout change reads as a version error and not as a list of bad fields.
  return parseVersioned(
    join(publicDir(), season, week, "page.json"),
    SCHEMA_VERSION,
    weekPageSchema,
  );
}

/* Each season folder with a published week, oldest first. */
export function weekSeasons(): string[] {
  return [...new Set(listWeeks().map((ref) => ref.season))];
}

/* Each season with a published week but the current season, newest first. A client with one season has none. */
export function pastSeasons(): string[] {
  return weekSeasons()
    .filter((season) => season !== String(clientValues.season))
    .reverse();
}

/* Every published week, newest first, or only the weeks of one season. The sort reads the folder names as numbers, so
   week-10 follows week-09. */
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

/* The number in a folder name such as week-06. */
export function weekNumberOf(week: string): number {
  return Number(week.slice("week-".length));
}
