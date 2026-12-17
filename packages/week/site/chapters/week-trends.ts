import { num } from "@cpc/design/format/format";
import type { TrendPoint } from "@cpc/design/parts/tile";

export type TeamWeek = { week: number; points: number; median: number | null };

export type WeekTrends = { week: number; top: TrendPoint[]; median: TrendPoint[] };

export function medianOf(scores: number[]): number {
  const cents = scores.map((score) => Math.round(score * 100)).sort((a, b) => a - b);
  const middle = Math.floor(cents.length / 2);
  const value =
    cents.length % 2 === 1 ? cents[middle] : Math.round((cents[middle - 1] + cents[middle]) / 2);
  return value / 100;
}

export function weekTrends(teams: TeamWeek[][], pageWeek: number): WeekTrends {
  const top: TrendPoint[] = [];
  const median: TrendPoint[] = [];
  for (let week = 1; week <= pageWeek; week++) {
    const saved = teams.flatMap((weeks) => weeks.filter((item) => item.week === week));
    if (saved.length === 0) continue;
    const points = saved.map((item) => item.points);
    const published = saved.find((item) => item.median !== null)?.median ?? null;
    top.push({ week, value: Math.max(...points) });
    median.push({ week, value: published ?? medianOf(points) });
  }
  return { week: pageWeek, top, median };
}

export function trendText(points: TrendPoint[], week: number): string {
  const season = points.filter((point) => point.week <= week);
  const current = season.at(-1);
  const prior = season.at(-2);
  if (!current || !prior) return "The first week of the season.";
  const values = season.map((point) => point.value);
  if (current.value === Math.max(...values) && current.value > prior.value)
    return "The highest of the season so far.";
  if (current.value === Math.min(...values) && current.value < prior.value)
    return "The lowest of the season so far.";
  if (current.value === prior.value) return `Level with week ${prior.week}.`;
  const way = current.value > prior.value ? "Up" : "Down";
  return `${way} from ${num(prior.value)} in week ${prior.week}.`;
}
