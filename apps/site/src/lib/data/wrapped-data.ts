import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { wrappedSchema } from "@cpc/wrapped/schema/wrapped";
import { listWeeks, loadWeek } from "./week-data";

export type WrappedFile = { src: string; avatars: Record<string, string> };

const ORIGIN = "http://site.local";

export function loadWrapped(season: string): WrappedFile | null {
  const file = join(process.cwd(), "public", season, "wrapped.json");
  if (!existsSync(file)) return null;
  wrappedSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  const latest = listWeeks()
    .filter((ref) => ref.season === season)
    .at(-1);
  const base = latest ? `${ORIGIN}/${season}/${latest.week}/` : ORIGIN;
  const avatars = latest ? loadWeek(latest.season, latest.week).avatars : {};
  return {
    src: `/${season}/wrapped.json`,
    avatars: Object.fromEntries(
      Object.entries(avatars).map(([rosterId, path]) => [rosterId, new URL(path, base).pathname]),
    ),
  };
}
