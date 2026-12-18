import { AVATAR_FALLBACK, sleeperHeadshot } from "@cpc/league/images";
import type { Player } from "../schema/wrapped";

export type Avatars = Readonly<Record<string, string>>;

const PLAYER_ID = /^\d+$/;

export function headshotOf(player: Player): string {
  return PLAYER_ID.test(player.player_id)
    ? sleeperHeadshot(player.player_id)
    : `https://sleepercdn.com/images/team_logos/nfl/${player.player_id.toLowerCase()}.png`;
}

export function avatarOf(avatars: Avatars, rosterId: number): string {
  return avatars[String(rosterId)] ?? AVATAR_FALLBACK;
}
