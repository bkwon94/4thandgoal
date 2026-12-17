import { type StoreSeasons, teamOf, teamText } from "@cpc/league/stored-season";

const KEY = "cpc.waiver-team";

export function getTeamPick(seasons: StoreSeasons): number | null {
  try {
    return teamOf(localStorage.getItem(KEY), seasons);
  } catch {
    return null;
  }
}

export function setTeamPick(rosterId: number, season: number): void {
  try {
    localStorage.setItem(KEY, teamText(rosterId, season));
  } catch {}
}
