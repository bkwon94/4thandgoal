import { TopThree } from "@cpc/rankings/chapters/top-three";
import { latestAvatars, loadRankings } from "@/lib/data/rankings-data";
import { regularSeasonOver } from "@/lib/data/season-end";
import { rankingsHref } from "@/lib/routes";
import type { HomeSection } from "@/lib/client-values";
import { HomeChapter } from "@/app/home-chapter";

export const homeSection = (): HomeSection[] => {
  const rankings = loadRankings();
  const week = rankings?.weeks.at(-1);
  if (!rankings || !week) return [];
  const final = regularSeasonOver(String(rankings.season));
  return [
    {
      place: "middle",
      part: (
        <HomeChapter id="rankings" title="Power Rankings" note={final ? undefined : "Playoff odds"}>
          <TopThree
            week={week}
            avatars={latestAvatars(rankings.season)}
            href={rankingsHref()}
            final={final}
          />
        </HomeChapter>
      ),
    },
  ];
};
