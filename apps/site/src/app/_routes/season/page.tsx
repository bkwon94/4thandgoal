/**
 * The season page at /<season>/: a link to each page of one season, then each week of it, newest first. It is the way
 * to a past season, so a reader reaches each page of that season in two taps from the menu.
 * The client build writes its route file when the client takes week and a season has a published week.
 */
import type { Metadata } from "next";
import { DicesIcon, FileTextIcon, TrophyIcon, UsersIcon, type LucideIcon } from "lucide-react";
import { TopBand } from "@cpc/design/shell/top-band";
import { PageColumn } from "@cpc/design/parts/page-column";
import { Rise } from "@cpc/design/parts/rise";
import { clientValues } from "@/generated/client-values";
import type { PackageName } from "@/lib/client-values";
import { managersSeasons } from "@/lib/data/manager-data";
import { midseasonSeasons } from "@/lib/data/midseason-data";
import { rankingsSeasons } from "@/lib/data/rankings-data";
import { weekSimSeasons } from "@/lib/data/sim-data";
import { listWeekSummaries, weekSeasons } from "@/lib/data/week-data";
import { managersHref, midseasonHref, seasonHref, seasonRankingsHref, simHref } from "@/lib/routes";
import { pageTitle, shellProps } from "@/app/shell-props";
import { HomeChapter } from "@/app/home-chapter";
import { HomeTile } from "@/app/home-tile";
import { WeekList, weekCount } from "@/app/week-list";

type Props = { params: Promise<{ season: string }> };

/* One page of a season: its package, the seasons that have its file, its link, and its tile. */
type SeasonPart = {
  pkg: PackageName;
  seasons: () => string[];
  href: (season: string) => string;
  icon: LucideIcon;
  name: string;
  line: string;
};

/* The pages of a season, in the order of the menu. The icons match the rows of the menu sheet. */
const PARTS: SeasonPart[] = [
  {
    pkg: "rankings",
    seasons: rankingsSeasons,
    href: seasonRankingsHref,
    icon: TrophyIcon,
    name: "Power Rankings",
    line: "The league, ranked, with the playoff odds.",
  },
  {
    pkg: "managers",
    seasons: managersSeasons,
    href: managersHref,
    icon: UsersIcon,
    name: "Managers",
    line: "One page per team: grade, odds, moves, and performers.",
  },
  {
    pkg: "midseason",
    seasons: midseasonSeasons,
    href: midseasonHref,
    icon: FileTextIcon,
    name: "Midseason Report",
    line: "The midseason awards, grades, and roasts.",
  },
  {
    pkg: "sim",
    seasons: weekSimSeasons,
    href: simHref,
    icon: DicesIcon,
    name: "The Race",
    line: "Each path to the playoffs.",
  },
];

/* The parts that the client takes and that the season has the file of. A part with no file has no route, so no tile. */
function partsOf(season: string): SeasonPart[] {
  return PARTS.filter(
    (part) =>
      clientValues.packages.includes(part.pkg) &&
      (part.pkg !== "sim" || clientValues.simPage) &&
      part.seasons().includes(season),
  );
}

export function generateStaticParams(): { season: string }[] {
  return weekSeasons().map((season) => ({ season }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { season } = await params;
  return { title: pageTitle(undefined, `${season} season`) };
}

export default async function SeasonPage({ params }: Props) {
  const { season } = await params;
  const parts = partsOf(season);
  const weeks = listWeekSummaries(season);
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={seasonHref(season)} />
      {/* The page color fills the width under the band, so the cards sit on the page in both themes. */}
      <div className="bg-page">
        <PageColumn>
          {/* The intro and the chapters of the home page, so a past season reads as the home page of its year. */}
          <div className="gap-sp-6 px-gutter pt-sp-4 pb-sp-6 tablet:px-0 flex flex-col">
            <Rise step={0} className="gap-sp-1 flex flex-col">
              <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
                {clientValues.copy.siteName}
              </span>
              <h1 className="text-score m-0 leading-tight font-bold">{`${season} season`}</h1>
            </Rise>
            {parts.length > 0 && (
              <HomeChapter id="pages" title="Season pages">
                {/* Two tiles per row, as the Tools chapter of the home page. */}
                <div className="gap-sp-2 grid grid-cols-2">
                  {parts.map((part) => (
                    <HomeTile
                      key={part.pkg}
                      href={part.href(season)}
                      icon={part.icon}
                      name={part.name}
                      line={part.line}
                    />
                  ))}
                </div>
              </HomeChapter>
            )}
            <HomeChapter id="weeks" title="Weekly Reports" note={weekCount(weeks.length)}>
              <WeekList weeks={weeks} />
            </HomeChapter>
          </div>
        </PageColumn>
      </div>
    </>
  );
}
