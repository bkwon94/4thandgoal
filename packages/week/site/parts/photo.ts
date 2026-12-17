import type { HeadshotMap } from "../schema/week-types";

export function photoOf(headshots: HeadshotMap, playerId: string): string | null {
  return headshots[playerId] ?? null;
}
