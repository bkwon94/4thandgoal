/**
 * The home parts of the week package: the hero on the Matchup of the Week of the latest week with its four numbers,
 * and the Weekly Reports chapter with each week of the current season, newest first, then each past season.
 * The registry imports it only when the client takes week.
 */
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

/* The hero and the four numbers of the latest week. listWeeks sorts by season, then by week, so the last ref is the latest. */
function latestWeekPart(): HomeSection[] {
  const ref = listWeeks().at(-1);
  if (!ref) return [];
  const page = loadWeek(ref.season, ref.week);
  // A playoff week has no Matchup of the Week and no four numbers, so it has no hero.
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
            // The top part shows only with no takeover, so this hero is then the first hero of the home page.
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

/* The Weekly Reports chapter: the weeks of the current season, then the season page of each past season. A client with
   no published week still shows the chapter, with a plain line. */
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
