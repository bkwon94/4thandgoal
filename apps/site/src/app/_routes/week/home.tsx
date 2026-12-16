import { Blurb } from "@cpc/design/parts/blurb";
import { HomeMatchup } from "@cpc/week/chapters/home-matchup";
import { WeekNumbers } from "@cpc/week/chapters/week-numbers";
import { matchupScene } from "@cpc/week/parts/matchup-scene";
import { latestAvatars } from "@/lib/data/rankings-data";
import { listWeeks, listWeekSummaries, loadWeek, pastSeasons } from "@/lib/data/week-data";
import type { HomeSection } from "@/lib/client-values";
import { seasonHref, weekHref } from "@/lib/routes";
import { HomeChapter } from "@/app/home-chapter";
import { WeekList, weekCount } from "@/app/week-list";
import { clientValues } from "@/generated/client-values";

function latestWeekPart(): HomeSection[] {
  const ref = listWeeks().at(-1);
  if (!ref) return [];
  const page = loadWeek(ref.season, ref.week);
  const { pick } = page;
  if (pick === null) return [];
  return [
    {
      place: "top",
      part: (
        <>
          <HomeMatchup
            week={page.week}
            pick={pick}
            avatars={latestAvatars(Number(ref.season))}
            blurb={page.blurbs.motw ?? ""}
            href={weekHref(ref.season, ref.week)}
            scene={matchupScene({ ...page, pick })}
          />
          {page.matchups.length > 0 && (
            <HomeChapter id="numbers" title={`Week ${page.week} in four numbers`}>
              <WeekNumbers
                matchups={page.matchups}
                median={page.median}
                gameChanger={page.game_changer}
              />
            </HomeChapter>
          )}
        </>
      ),
    },
  ];
}

function weeklyReportsPart(): HomeSection {
  const weeks = listWeekSummaries(String(clientValues.season));
  const seasons = pastSeasons().map((season) => ({
    label: `${season} season`,
    href: seasonHref(season),
    note: weekCount(listWeeks().filter((ref) => ref.season === season).length),
  }));
  const note = weekCount(weeks.length);
  return {
    place: "bottom",
    part: (
      <HomeChapter id="weeks" title="Weekly Reports" note={note}>
        {weeks.length === 0 ? (
          <Blurb className="text-lead">No weeks are published yet.</Blurb>
        ) : (
          <WeekList weeks={weeks} seasons={seasons} />
        )}
      </HomeChapter>
    ),
  };
}

export const homeSection = (): HomeSection[] => [...latestWeekPart(), weeklyReportsPart()];
