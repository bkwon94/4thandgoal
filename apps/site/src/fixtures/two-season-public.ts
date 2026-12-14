/**
 * A temp public/ folder of two seasons, as the season state two-seasons of the CLI verify gives it: 2026 and 2027 each
 * hold a week 6 page, the managers file, and the rankings file. The 2027 rankings file holds week 1 only, so a page
 * shows which season it read. The caller removes the folder.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { weekPageJson } from "@/fixtures/week-page-json";
import { managers } from "@cpc/managers/fixtures/managers";
import { rankings } from "@cpc/rankings/fixtures/rankings";

export const TWO_SEASONS = ["2026", "2027"];

export function twoSeasonPublic(): string {
  const root = mkdtempSync(join(tmpdir(), "two-seasons-"));
  for (const season of TWO_SEASONS) {
    const folder = join(root, "public", season);
    mkdirSync(join(folder, "week-06"), { recursive: true });
    writeFileSync(join(folder, "week-06", "page.json"), weekPageJson({ avatars: {} }));
    const year = Number(season);
    writeFileSync(join(folder, "managers.json"), JSON.stringify({ ...managers, season: year }));
    const weeks = season === "2026" ? rankings.weeks : rankings.weeks.slice(0, 1);
    writeFileSync(
      join(folder, "rankings.json"),
      JSON.stringify({ ...rankings, season: year, weeks }),
    );
  }
  return root;
}
