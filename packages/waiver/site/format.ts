import { num, thousands } from "@cpc/design/format/format";
import type { ClaimStance, DropInfo, TeamNames, WaiverPlayer } from "./types";

export function teamName(teams: TeamNames, rosterId: number): string {
  return teams[String(rosterId)]?.name ?? `Roster ${rosterId}`;
}

export function waiverMetaLine(player: WaiverPlayer): string {
  const parts = [player.position, player.team];
  if (player.bye != null) parts.push(`Bye ${player.bye}`);
  if (player.injury_status) parts.push(player.injury_status);
  if (player.return_week != null) parts.push(`Back week ${player.return_week}`);
  return parts.join(" · ");
}

export function priceText(player: WaiverPlayer): string | null {
  return player.price ? `$${player.price.bid}` : null;
}

export function trendingLine(player: WaiverPlayer): string | null {
  const adds = player.trending_count ?? 0;
  return adds > 0 ? `${thousands(adds)} adds on Sleeper in the last day` : null;
}

export const STANCE: Record<ClaimStance, string> = {
  backs: "Backs the board",
  disputes: "Disputes the board",
  news: "News",
};

export function holderLine(drop: DropInfo): string {
  return `On ${drop.holder}`;
}

export function beatenLine(drop: DropInfo): string {
  return `${drop.beaten_by_name} projects ${num(drop.margin)} a week higher`;
}
