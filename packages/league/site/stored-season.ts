/**
 * The season of a value that the browser stores, such as Your team or the Thread. A read keeps a value of its season and
 * drops a value of another season. A value with no season counts as the first season of the client, so a value from
 * before the season was stored still reads in that season.
 */

/* The season that a read is for, and the first season of the client. */
export type StoreSeasons = { season: number; first: number };

/* True when the stored season matches the season of the read. A season that is not a number counts as the first season. */
export function inSeason(stored: unknown, seasons: StoreSeasons): boolean {
  return (typeof stored === "number" ? stored : seasons.first) === seasons.season;
}

const ROSTER_ID = /^\d+$/;

/* The stored text of a team pick: its season and its roster id, such as {"season":2027,"team":3}. */
export function teamText(rosterId: number, season: number): string {
  return JSON.stringify({ season, team: rosterId });
}

/* The roster id of a stored team pick in the season of the read, or null. A bare roster id is a pick from before the
   season was stored. A value that is not a whole roster id reads as no pick. */
export function teamOf(raw: string | null, seasons: StoreSeasons): number | null {
  if (raw === null) return null;
  if (ROSTER_ID.test(raw)) return inSeason(undefined, seasons) ? Number(raw) : null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const { season, team } = parsed as { season?: unknown; team?: unknown };
  if (typeof team !== "number" || !Number.isInteger(team) || team < 0) return null;
  return inSeason(season, seasons) ? team : null;
}
