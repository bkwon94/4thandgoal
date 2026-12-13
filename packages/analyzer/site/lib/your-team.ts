/**
 * Your team of the front door in local storage, read by the front door and by the analyzer.
 * The value holds its season, so a team of another season reads as no pick.
 * Every access is guarded, because a private window or blocked site data makes storage throw.
 */
import { type StoreSeasons, teamOf, teamText } from "@cpc/league/stored-season";

// Its own key, so Your team never mixes with the passphrase, the waiver pick, or the two sides of the analyzer.
export const YOUR_TEAM_KEY = "cpc.your-team";

/* The stored roster id of the season, or null. */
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
  } catch {
    // The page still holds Your team for this visit. The sheet asks again on the next load.
  }
}
