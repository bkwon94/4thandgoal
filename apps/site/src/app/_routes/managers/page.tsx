import type { Metadata } from "next";
import { TopBand } from "@cpc/design/shell/top-band";
import { ManagersIndex } from "@cpc/managers/page/managers-index";
import { PageColumn } from "@cpc/design/parts/page-column";
import { loadManagers, managersSeasons } from "@/lib/data/manager-data";
import { latestAvatars } from "@/lib/data/rankings-data";
import { finalSeeds } from "@/lib/data/season-end";
import { managersHref } from "@/lib/routes";
import { shellProps, pageTitle } from "@/app/shell-props";

type Props = { params: Promise<{ season: string }> };

export function generateStaticParams(): { season: string }[] {
  return managersSeasons().map((season) => ({ season }));
}

export const metadata: Metadata = {
  title: pageTitle(undefined, "Managers"),
};

export default async function ManagersPage({ params }: Props) {
  const { season } = await params;
  const managers = loadManagers(season)!;
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={managersHref(season)} />
      <PageColumn wide>
        <ManagersIndex
          managers={managers}
          avatars={latestAvatars(managers.season)}
          managersHref={managersHref(season)}
          seeds={finalSeeds(season)}
        />
      </PageColumn>
    </>
  );
}
