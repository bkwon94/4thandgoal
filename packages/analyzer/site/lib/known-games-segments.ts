import type { AsOf } from "./analyze-types";
import { count } from "@cpc/design/format/format";

export function knownGamesSegments(asOf: AsOf): string[] {
  const known = asOf.known_games;
  if (!known || known.games === 0) return [`Stats through week ${asOf.stats_through}`];

  const stats = `Stats through week ${asOf.completed_through ?? asOf.stats_through - 1}`;

  const inProgress = known.in_progress > 0 ? `, ${known.in_progress} in progress` : "";
  const pending = Object.entries(known.pending).map(
    ([name, n]) =>
      `${name.charAt(0).toUpperCase()}${name.slice(1)} pending for ${count(n, "game", "games")}`,
  );
  return [
    `${stats}, plus ${count(known.games, `week ${known.week} game`, `week ${known.week} games`)}${inProgress}`,
    ...pending,
  ];
}
