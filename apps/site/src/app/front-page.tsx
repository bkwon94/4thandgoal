import { Fragment } from "react";
import { TopBand } from "@cpc/design/shell/top-band";
import { PageColumn } from "@cpc/design/parts/page-column";
import { Rise } from "@cpc/design/parts/rise";
import { clientValues } from "@/generated/client-values";
import { homeBanners, homeSections, homeTools } from "@/generated/registry";
import type { HomePlace } from "@/lib/client-values";
import { season } from "@/lib/config";
import { homeHref } from "@/lib/routes";
import { shellProps } from "@/app/shell-props";
import { HomeChapter } from "@/app/home-chapter";

export default function FrontPage() {
  const sections = homeSections.flatMap((section) => section());
  const partsAt = (place: HomePlace) =>
    sections
      .filter((section) => section.place === place)
      .map((section, index) => <Fragment key={`${place}-${index}`}>{section.part}</Fragment>);
  const takeover = partsAt("takeover");
  return (
    <>
      <TopBand {...shellProps()} pageHref={homeHref()} />
      {homeBanners.map((Banner, index) => (
        <Banner key={index} />
      ))}
      <div className="bg-page">
        <PageColumn>
          <div className="gap-sp-6 px-gutter pt-sp-4 pb-sp-6 tablet:px-0 flex flex-col">
            <Rise step={0} className="gap-sp-1 flex flex-col">
              <span className="text-meta tracking-caps text-mute font-mono leading-tight uppercase">
                {`${season} // ${clientValues.copy.tagline}`}
              </span>
              <h1 className="text-score m-0 leading-tight font-bold">
                {clientValues.copy.siteName}
              </h1>
            </Rise>
            {takeover.length > 0 ? takeover : partsAt("top")}
            {partsAt("middle")}
            {homeTools.length > 0 && (
              <HomeChapter id="tools" title="Tools">
                <div className="gap-sp-2 grid grid-cols-2">
                  {homeTools.map((Tool, index) => (
                    <Tool key={index} />
                  ))}
                </div>
              </HomeChapter>
            )}
            {partsAt("bottom")}
          </div>
        </PageColumn>
      </div>
    </>
  );
}
