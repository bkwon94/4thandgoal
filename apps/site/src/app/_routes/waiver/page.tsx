/**
 * The waiver page at /<season>/week-NN/waiver/, one static page per waiver.json in public/.
 * The client build writes its route file only when the client takes waiver and at least one week has a waiver file.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopBand } from "@cpc/design/shell/top-band";
import { WeekLine } from "@cpc/design/parts/week-line";
import { TeamPicker } from "@cpc/analyzer/form/team-picker";
import { WarChest } from "@cpc/waiver/war-chest";
import { listWaiverWeeks, loadWaiver } from "@/lib/data/waiver-data";
import { loadWeek, type WeekRef } from "@/lib/data/week-data";
import { waiverHref, weekHref } from "@/lib/routes";
import type { AvatarMap } from "@cpc/waiver/types";
import { shellProps, pageTitle } from "@/app/shell-props";
import { clientValues } from "@/generated/client-values";

type Props = { params: Promise<WeekRef> };

export function generateStaticParams(): WeekRef[] {
  return listWaiverWeeks();
}

export const metadata: Metadata = {
  title: pageTitle(undefined, "Waiver Wire"),
};

/* The league plays on US Eastern time, and the static build must not read the time zone of the build machine. */
const BUILT = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
  timeZoneName: "short",
});

/* The week JSON avatar paths are relative to the week folder, but this route sits one folder down, so each path gets the folder in front. */
function weekAvatars(season: string, week: string, avatars: AvatarMap): AvatarMap {
  // The week href ends in a slash, so the path joins it with no slash of its own.
  const folder = weekHref(season, week);
  return Object.fromEntries(Object.entries(avatars).map(([id, path]) => [id, `${folder}${path}`]));
}

export default async function WaiverPage({ params }: Props) {
  const { season, week } = await params;
  const board = loadWaiver(season, week);
  if (!board) notFound();
  const page = loadWeek(season, week);
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={waiverHref(season, week)}>
        <WeekLine label="WEEK" number={board.week} />
        <div className="mt-sp-1 text-meta text-on-dark-2 tabular-nums">{`Built ${BUILT.format(new Date(board.built))}`}</div>
      </TopBand>
      <main className="max-w-page bg-page mx-auto">
        {/* The War chest shows the team picker of the analyzer through its port, so the waiver package imports no other core package. */}
        <WarChest
          board={board}
          teams={page.teams}
          avatars={weekAvatars(season, week, page.avatars)}
          seasons={{ season: Number(season), first: clientValues.firstSeason }}
          TeamPicker={TeamPicker}
        />
      </main>
    </>
  );
}
