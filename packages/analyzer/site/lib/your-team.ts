import { type StoreSeasons, teamOf, teamText } from "@cpc/league/stored-season";

export const YOUR_TEAM_KEY = "cpc.your-team";

export function getYourTeam(seasons: StoreSeasons): number | null {
  try {
    return teamOf(localStorage.getItem(YOUR_TEAM_KEY), seasons);
  } catch {
    return null;
  }
}

export function setYourTeam(rosterId: number, season: number): void {
  try {
    localStorage.setItem(YOUR_TEAM_KEY, teamText(rosterId, season));
  } catch {}
}
