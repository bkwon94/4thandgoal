import type { Card, Team } from "../schema/wrapped";
import type { Avatars } from "./pictures";

export type VizProps<Shown> = {
  card: Shown;
  deck: readonly Card[];
  team: Team | null;
  avatars: Avatars;
  openDeck: (rosterId: number) => void;
  yourTeam: number | null;
  season: number;
};
