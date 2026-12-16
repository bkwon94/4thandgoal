import { join } from "node:path";
// WARNING: Next.js loads next.config without the tsconfig @ alias, and next.config imports this reader, so an @ import here breaks the build.
import { rankingsSchema } from "@cpc/rankings/schema/rankings";
import type { Rankings } from "@cpc/rankings/schema/rankings-types";
import { clientValues } from "../../generated/client-values";
import { readPublished } from "./published-file";
import { listWeeks, loadWeek, seasonsWith } from "./week-data";
import type { AvatarMap } from "@cpc/week/schema/week-types";

const SCHEMA_VERSION = 1;

export function loadRankings(season = String(clientValues.season)): Rankings | null {
  return readPublished(
    join(process.cwd(), "public", season, "rankings.json"),
    SCHEMA_VERSION,
    rankingsSchema,
  );
}

export function rankingsSeasons(): string[] {
  return seasonsWith("rankings.json");
}

export function latestAvatars(season: number): AvatarMap {
  const ref = listWeeks()
    .filter((week) => week.season === String(season))
    .at(-1);
  if (!ref) return {};
  const folder = `/${ref.season}/${ref.week}`;
  const avatars = loadWeek(ref.season, ref.week).avatars;
  return Object.fromEntries(Object.entries(avatars).map(([id, path]) => [id, `${folder}/${path}`]));
}
