import { TopBand } from "@cpc/design/shell/top-band";
import { clientValues } from "@/generated/client-values";
import { loadWrappedHome } from "@/lib/data/wrapped-data";
import { storeSeasons } from "@/lib/config";
import { homeHref } from "@/lib/routes";
import { shellProps } from "@/app/shell-props";
import { HomeView } from "./home-view";

export function WrappedHomePage({ season }: { season: string }) {
  const home = loadWrappedHome(season);
  if (!home) return null;
  return (
    <>
      <TopBand {...shellProps(season)} pageHref={homeHref()} />
      <HomeView home={home} siteName={clientValues.copy.siteName} seasons={storeSeasons} />
    </>
  );
}

export function HomeTakeover() {
  return <WrappedHomePage season={String(clientValues.season)} />;
}
