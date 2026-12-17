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
