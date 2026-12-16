export type StoreSeasons = { season: number; first: number };

export function inSeason(stored: unknown, seasons: StoreSeasons): boolean {
  return (typeof stored === "number" ? stored : seasons.first) === seasons.season;
}

const ROSTER_ID = /^\d+$/;

export function teamText(rosterId: number, season: number): string {
  return JSON.stringify({ season, team: rosterId });
}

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
