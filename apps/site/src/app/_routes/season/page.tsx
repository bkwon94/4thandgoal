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

type SeasonPart = {
  pkg: PackageName;
  seasons: () => string[];
  href: (season: string) => string;
  icon: LucideIcon;
  name: string;
  line: string;
};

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
      <div className="bg-page">
        <PageColumn>
          <div className="gap-sp-6 px-gutter pt-sp-4 pb-sp-6 tablet:px-0 flex flex-col">
            <Rise step={0} className="gap-sp-1 flex flex-col">
              <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
                {clientValues.copy.siteName}
              </span>
              <h1 className="text-score m-0 leading-tight font-bold">{`${season} season`}</h1>
            </Rise>
            {parts.length > 0 && (
              <HomeChapter id="pages" title="Season pages">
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
