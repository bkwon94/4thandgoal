import type { Team } from "../schema/wrapped";
import type { Avatars } from "./pictures";

export type VizProps<Card> = {
  card: Card;
  team: Team | null;
  avatars: Avatars;
  openDeck: (rosterId: number) => void;
  yourTeam: number | null;
};
