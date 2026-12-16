/**
 * The power rankings page at /rankings/, read from the rankings file of the current season at build time.
 * It reads the file and the shell values, and the rankings package renders the page from them.
 */
import type { Metadata } from "next";
import { RankingsScreen } from "@cpc/rankings/chapters/rankings-screen";
import { seasonManagersHref } from "@/lib/data/manager-data";
import { latestAvatars, loadRankings } from "@/lib/data/rankings-data";
import { regularSeasonOver } from "@/lib/data/season-end";
import { rankingsHref } from "@/lib/routes";
import { shellProps, pageTitle } from "@/app/shell-props";

export const metadata: Metadata = {
  title: pageTitle(undefined, "Power Rankings"),
};

/* The page of the rankings file of one season, or of the current season with no season. */
export function SeasonRankings({ season, pageHref }: { season?: string; pageHref: string }) {
  const rankings = loadRankings(season);
  const filled = rankings && rankings.weeks.length > 0 ? rankings : null;
  return (
    <RankingsScreen
      rankings={filled}
      avatars={filled ? latestAvatars(filled.season) : {}}
      managersHref={filled ? seasonManagersHref(String(filled.season)) : null}
      finalWeek={
        filled && regularSeasonOver(String(filled.season)) ? filled.weeks.at(-1)!.week : null
      }
      shell={shellProps(season)}
      pageHref={pageHref}
    />
  );
}

export default function RankingsPage() {
  return <SeasonRankings pageHref={rankingsHref()} />;
}
