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
    other: { "cornerstone-summary": page.summary },
  };
}

export default async function WeekPage({ params }: Props) {
  const { season, week } = await params;
  const page = loadWeek(season, week);
  const managersHref = seasonManagersHref(season);
  const teamWeeks = loadSeasonWeeks(season);
  const trends = teamWeeks === null ? null : weekTrends(teamWeeks, page.week);
  const tiles = weekTiles.flatMap((weekTile) => weekTile(season, week) ?? []).map(tileSection);
  const sections = EDITIONS[page.edition ?? "regular"](tiles);
  const seasonWeeks = listWeekSummaries().filter((summary) =>
    summary.href.startsWith(`/${season}/`),
  );
  const prior = seasonWeeks.find((summary) => summary.number < page.week) ?? null;
  const next = seasonWeeks.filter((summary) => summary.number > page.week).at(-1) ?? null;
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={weekHref(season, week)} />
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
