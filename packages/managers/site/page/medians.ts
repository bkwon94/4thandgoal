import type { SeasonWeek } from "../schema/manager-types";

export function mediansOf(weeks: SeasonWeek[]): number[] | null {
  const medians = weeks.map((week) => week.median);
  return medians.every((median): median is number => median !== null) ? medians : null;
}
