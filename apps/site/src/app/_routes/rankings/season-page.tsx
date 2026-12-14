/**
 * The power rankings page of one season at /<season>/rankings/, so a past season keeps its rankings after the next
 * season starts. The client build writes its route file only when the client takes rankings and a season has the file.
 */
import { rankingsSeasons } from "@/lib/data/rankings-data";
import { seasonRankingsHref } from "@/lib/routes";
import { SeasonRankings } from "./page";

export { metadata } from "./page";

type Props = { params: Promise<{ season: string }> };

export function generateStaticParams(): { season: string }[] {
  return rankingsSeasons().map((season) => ({ season }));
}

export default async function SeasonRankingsPage({ params }: Props) {
  const { season } = await params;
  return <SeasonRankings season={season} pageHref={seasonRankingsHref(season)} />;
}
