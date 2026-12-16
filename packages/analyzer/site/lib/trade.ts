import type { AnalyzeRequest, Team } from "./api";

export type Get = { playerId: string; fromSide: number };

export type Side = { id: number; rosterId: number | null; gets: Get[] };

export type Sides = Side[];

export const SIDE_TITLES = ["Your Team", "Team Two", "Team Three", "Team Four"];

export const MAX_SIDES = 4;

export const EMPTY_SIDES: Sides = [
  { id: 0, rosterId: null, gets: [] },
  { id: 1, rosterId: null, gets: [] },
];

export function teamOf(teams: Team[], rosterId: number | null): Team | undefined {
  return teams.find((t) => t.roster_id === rosterId);
}

function sideChecks(side: Side, sides: Sides): boolean[] {
  return [
    side.rosterId !== null,
    side.gets.length > 0,
    sides.some((other) => other !== side && other.gets.some((get) => get.fromSide === side.id)),
  ];
}

export function everySideTrades(sides: Sides): boolean {
  return sides.every((side) => sideChecks(side, sides).every(Boolean));
}

export function haloLevel(sides: Sides): number {
  if (everySideTrades(sides)) return 1;
  const passed = sides.flatMap((side) => sideChecks(side, sides)).filter(Boolean).length;
  return passed / (3 * sides.length);
}

export function analyzeRequest(sides: Sides, season: number): AnalyzeRequest | null {
  if (sides.some((side) => side.rosterId === null)) return null;
  return {
    season,
    asker: sides[0].rosterId!,
    sides: sides.map((side) => ({
      roster_id: side.rosterId!,
      gives: sides.flatMap((card) =>
        card.gets
          .filter((get) => get.fromSide === side.id)
          .map((get) => ({ player_id: get.playerId, to: card.rosterId! })),
      ),
    })),
  };
}

export function dropStaleGets(sides: Sides, teams: Team[]): Sides {
  const rosterOf = (sideId: number) => {
    const team = teamOf(teams, sides.find((side) => side.id === sideId)?.rosterId ?? null);
    return new Set(team?.players.map((p) => p.player_id) ?? []);
  };
  let changed = false;
  const next = sides.map((side) => {
    const known = side.rosterId === null || teamOf(teams, side.rosterId) !== undefined;
    const gets = side.gets.filter((get) => rosterOf(get.fromSide).has(get.playerId));
    if (known && gets.length === side.gets.length) return side;
    changed = true;
    return { ...side, rosterId: known ? side.rosterId : null, gets };
  });
  return changed ? next : sides;
}
