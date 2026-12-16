/**
 * The week page at /<season>/week-NN/, one static page per page.json in public/.
 * It renders the shell, then one scroll from that JSON: the hero, the four numbers, the chapters, and the footer.
 */
import type { Metadata } from "next";
import { TopBand } from "@cpc/design/shell/top-band";
import { WeekFooter } from "@cpc/week/chapters/week-footer";
import { weekTrends } from "@cpc/week/chapters/week-trends";
import { loadSeasonWeeks, seasonManagersHref } from "@/lib/data/manager-data";
import { listWeekSummaries, listWeeks, loadWeek, type WeekRef } from "@/lib/data/week-data";
import { weekHref } from "@/lib/routes";
import { weekTiles } from "@/generated/registry";
import { shellProps, pageTitle, weekSubtitle } from "@/app/shell-props";
import { EDITIONS, EditionColumn, tileSection } from "./sections";

type Props = { params: Promise<WeekRef> };

export function generateStaticParams(): WeekRef[] {
  return listWeeks();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { season, week } = await params;
  const page = loadWeek(season, week);
  return {
    title: pageTitle(undefined, `Week ${page.week}`),
    description: page.summary,
    // The pipeline reads this meta from a week page to list the week on the home page.
    other: { "cornerstone-summary": page.summary },
  };
}

export default async function WeekPage({ params }: Props) {
  const { season, week } = await params;
  const page = loadWeek(season, week);
  // The page reads the managers file once, and the team names of its chapters link from the one href.
  const managersHref = seasonManagersHref(season);
  // The Trend tiles of the week numbers read the saved weeks of every team. They stop at the page week.
  const teamWeeks = loadSeasonWeeks(season);
  const trends = teamWeeks === null ? null : weekTrends(teamWeeks, page.week);
  // The tile of each package of the client, such as the Sim tile, sits after Standings. A week with no data has none.
  const tiles = weekTiles.flatMap((weekTile) => weekTile(season, week) ?? []).map(tileSection);
  const sections = EDITIONS[page.edition ?? "regular"](tiles);
  // The footer links the nearest published weeks of the same season on each side. The list is newest first,
  // so the first lower number is the prior week and the last higher number is the next week.
  const seasonWeeks = listWeekSummaries().filter((summary) =>
    summary.href.startsWith(`/${season}/`),
  );
  const prior = seasonWeeks.find((summary) => summary.number < page.week) ?? null;
  const next = seasonWeeks.filter((summary) => summary.number > page.week).at(-1) ?? null;
  return (
    <>
      {/* The hero starts the page, so the top band holds no week line. */}
      <TopBand {...shellProps(season)} pageHref={weekHref(season, week)} />
      {/* The page color fills the width under the band, so the cards sit on the page in both themes. */}
      <div className="bg-page">
        <EditionColumn
          sections={sections}
          context={{ page, managersHref, trends }}
          footer={<WeekFooter prior={prior} next={next} />}
        />
      </div>
    </>
  );
}
