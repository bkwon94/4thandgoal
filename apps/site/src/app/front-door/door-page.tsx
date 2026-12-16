import { TopBand } from "@cpc/design/shell/top-band";
import { clientValues } from "@/generated/client-values";
import { homeBanners, menuLinks } from "@/generated/registry";
import { loadFrontDoor } from "@/lib/data/front-door-data";
import { askTarget, storeSeasons } from "@/lib/config";
import { homeHref } from "@/lib/routes";
import { shellProps } from "@/app/shell-props";
import { clientSitePages } from "@/app/site-pages";
import { FrontDoor } from "@/app/front-door/front-door";
import { TourButton, TourRow } from "@/app/front-door/tour-replay";
import { SimLinkProvider } from "@/app/front-door/sim-link";

export default function FrontDoorPage({ pageHref = homeHref() }: { pageHref?: string }) {
  const door = loadFrontDoor();
  const shell = shellProps();
  return (
    <>
      <TopBand
        {...shell}
        pageHref={pageHref}
        actions={door ? <TourButton /> : undefined}
        menuFoot={door ? <TourRow /> : undefined}
      />
      {homeBanners.map((Banner, index) => (
        <Banner key={index} />
      ))}
      <main className="bg-page">
        {door ? (
          <SimLinkProvider href={menuLinks.sim?.()?.href ?? null}>
            <FrontDoor
              siteName={clientValues.copy.siteName}
              week={door.week}
              teams={door.teams}
              answers={door.answers}
              personalHrefs={door.personalHrefs}
              pages={clientSitePages()}
              askTarget={askTarget}
              seasons={storeSeasons}
              tradesClosed={clientValues.tradesClosed}
            />
          </SimLinkProvider>
        ) : (
          <h1 className="px-gutter py-sp-6 text-score m-0 leading-tight font-bold">
            {clientValues.copy.siteName}
          </h1>
        )}
      </main>
    </>
  );
}
