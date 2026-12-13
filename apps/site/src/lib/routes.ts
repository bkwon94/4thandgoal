/**
 * One builder per href or src. Each client serves at the root of its own host, so each route starts at /.
 * The app layer calls them, so a link change starts in this file.
 */
import { managerHrefFrom, managerHrefOrNull } from "@cpc/league/hrefs";
import type { AnalyzerMode } from "@cpc/analyzer/lib/mode";

export const homeHref = () => "/";
export const rankingsHref = () => "/rankings/";
/* The power rankings of one season, such as /2026/rankings/. /rankings/ shows the current season. */
export const seasonRankingsHref = (season: string) => `/${season}/rankings/`;
/* With a mode, the analyzer opens on that half of its switch, such as /analyze/?mode=find for the links of the Trade Wire. */
export const analyzeHref = (mode?: AnalyzerMode) =>
  mode === undefined ? "/analyze/" : `/analyze/?mode=${mode}`;
/* The season page of one season, such as /2026/, with a link to each page of that season. */
export const seasonHref = (season: string) => `/${season}/`;
/* The week is the folder name, such as week-06, as the published folders name it. */
export const weekHref = (season: string, week: string) => `/${season}/${week}/`;
export const waiverHref = (season: string, week: string) => `${weekHref(season, week)}waiver/`;
export const managersHref = (season: string) => `/${season}/managers/`;
/* The midseason report of one season, such as /2026/midseason/. */
export const midseasonHref = (season: string) => `/${season}/midseason/`;
/* The sim page of one season, such as /2026/sim/. */
export const simHref = (season: string) => `/${season}/sim/`;
export const managerHref = (season: string, rosterId: number) =>
  managerHrefFrom(managersHref(season), rosterId);
/* The builders from a managers index href need no other value, so the league package holds them for the package parts.
   The app parts take them from here, so a link change still starts in this file. */
export { managerHrefFrom, managerHrefOrNull };
/* The logo is a plain img on every page, and its src is a path from the root. A client with no logo gives null. */
export const logoSrc = (logo: string | null) => logo;
