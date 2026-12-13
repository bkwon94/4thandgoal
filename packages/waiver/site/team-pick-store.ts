/**
 * The manager's team pick on the waiver page in local storage, so a manager picks once per phone.
 * The value holds its season, so a pick of another season reads as no pick.
 * Every access is guarded, because a private window or blocked site data makes storage throw.
 */
import { type StoreSeasons, teamOf, teamText } from "@cpc/league/stored-season";

// Its own key, so the pick never mixes with the passphrase or the analyzer's two sides.
const KEY = "cpc.waiver-team";

/* The saved roster id of the season, or null. */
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
  } catch {
    // The page still holds the pick for this visit. The list asks again on the next load.
  }
}
