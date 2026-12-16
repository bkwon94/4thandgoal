/**
 * The manager page at /<season>/managers/<roster_id>/, one static page per entry in the season managers file.
 * The client build writes its route file only when the client takes managers and a season has a managers file.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopBand } from "@cpc/design/shell/top-band";
import { ManagerChapters, MANAGER_CHAPTERS } from "@cpc/managers/page/manager-chapters";
import { ManagerHero } from "@cpc/managers/page/manager-hero";
import { managerScene } from "@cpc/managers/page/manager-scene";
import { PageColumn } from "@cpc/design/parts/page-column";
import { ChapterRail } from "@cpc/design/parts/chapter-rail";
import { avatarSrc } from "@cpc/league/images";
import { loadManagers, managersSeasons, seasonManagersHref } from "@/lib/data/manager-data";
import { latestAvatars } from "@/lib/data/rankings-data";
import { finalSeeds } from "@/lib/data/season-end";
import { managerHref, managersHref } from "@/lib/routes";
import { shellProps, pageTitle } from "@/app/shell-props";

type Params = { season: string; roster: string };
type Props = { params: Promise<Params> };

export function generateStaticParams(): Params[] {
  return managersSeasons().flatMap((season) =>
    loadManagers(season)!.managers.map((manager) => ({
      season,
      roster: String(manager.roster_id),
    })),
  );
}

/* The entry of one roster in one season, or none when the file or the roster is missing. */
function managerOf(season: string, roster: string) {
  const managers = loadManagers(season);
  const manager = managers?.managers.find((entry) => String(entry.roster_id) === roster);
  return managers && manager ? { managers, manager } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { season, roster } = await params;
  const found = managerOf(season, roster);
  return { title: pageTitle(undefined, found?.manager.team.name ?? "Managers") };
}

export default async function ManagerPage({ params }: Props) {
  const { season, roster } = await params;
  const found = managerOf(season, roster);
  if (!found) notFound();
  const { managers, manager } = found;
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={managerHref(season, manager.roster_id)} />
      <PageColumn rail={<ChapterRail chapters={MANAGER_CHAPTERS} />}>
        {/* The back link comes first, so a reader moves to the next team in one tap. It is a full tap target. */}
        <div className="px-gutter pt-sp-4 tablet:px-0">
          <a
            href={managersHref(season)}
            className="min-h-touch text-body text-accent-ink inline-flex items-center font-bold no-underline"
          >
            ← All Managers
          </a>
        </div>
        {/* The hero rises in on load. Each chapter below reveals once as it enters the view. */}
        <div className="px-gutter tablet:px-0">
          <ManagerHero
            manager={manager}
            avatar={avatarSrc(latestAvatars(managers.season), manager.roster_id)}
            teams={managers.managers.length}
            through={managers.through}
            scene={managerScene(manager)}
            finalSeed={finalSeeds(season)?.[manager.roster_id]}
          />
        </div>
        <ManagerChapters
          manager={manager}
          managers={managers.managers}
          managersHref={seasonManagersHref(season)}
        />
      </PageColumn>
    </>
  );
}
