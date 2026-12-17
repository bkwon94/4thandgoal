import type { Metadata } from "next";
import { PageColumn } from "@cpc/design/parts/page-column";
import { TopBand } from "@cpc/design/shell/top-band";
import { latestAvatars } from "@/lib/data/rankings-data";
import { latestWeekSim, weekSimSeasons } from "@/lib/data/sim-data";
import { simHref } from "@/lib/routes";
import { pageTitle, shellProps } from "@/app/shell-props";
import { YourSimPage } from "./your-sim-page";

type Props = { params: Promise<{ season: string }> };

export function generateStaticParams(): { season: string }[] {
  return weekSimSeasons().map((season) => ({ season }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { season } = await params;
  return { title: pageTitle(undefined, `The Race ${season}`) };
}

export default async function SimRoute({ params }: Props) {
  const { season } = await params;
  const sim = latestWeekSim(season)!;
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={simHref(season)} />
      <div className="bg-page">
        <PageColumn>
          <YourSimPage sim={sim} avatars={latestAvatars(Number(season))} />
        </PageColumn>
      </div>
    </>
  );
}
