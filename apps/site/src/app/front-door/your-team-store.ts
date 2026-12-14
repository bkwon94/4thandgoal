/**
 * Your team of the front door in local storage, so a manager picks once per browser and never logs in.
 * The stored value holds the current season, so a team of an earlier season reads as no pick.
 */
// The key and the read live in the analyzer package, so the analyzer opens with the same team.
import {
  getYourTeam as readYourTeam,
  setYourTeam as keepYourTeam,
} from "@cpc/analyzer/lib/your-team";
import { storeSeasons } from "@/lib/config";

export function getYourTeam(): number | null {
  return readYourTeam(storeSeasons);
}

export function setYourTeam(rosterId: number): void {
  keepYourTeam(rosterId, storeSeasons.season);
}
