import { managerHrefFrom, managerHrefOrNull } from "@cpc/league/hrefs";
import type { AnalyzerMode } from "@cpc/analyzer/lib/mode";

export const homeHref = () => "/";
export const rankingsHref = () => "/rankings/";
export const seasonRankingsHref = (season: string) => `/${season}/rankings/`;
export const analyzeHref = (mode?: AnalyzerMode) =>
  mode === undefined ? "/analyze/" : `/analyze/?mode=${mode}`;
export const seasonHref = (season: string) => `/${season}/`;
export const weekHref = (season: string, week: string) => `/${season}/${week}/`;
export const waiverHref = (season: string, week: string) => `${weekHref(season, week)}waiver/`;
export const managersHref = (season: string) => `/${season}/managers/`;
export const midseasonHref = (season: string) => `/${season}/midseason/`;
export const simHref = (season: string) => `/${season}/sim/`;
export const managerHref = (season: string, rosterId: number) =>
  managerHrefFrom(managersHref(season), rosterId);
export { managerHrefFrom, managerHrefOrNull };
export const logoSrc = (logo: string | null) => logo;
