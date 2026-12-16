import type { Metadata } from "next";
import { Analyzer } from "@cpc/analyzer/form/analyzer";
import { TopBand } from "@cpc/design/shell/top-band";
import { apiTarget, finderOn } from "@/lib/config";
import { analyzeHref } from "@/lib/routes";
import { shellProps, pageTitle } from "@/app/shell-props";
import { clientValues } from "@/generated/client-values";

export const metadata: Metadata = {
  title: pageTitle(undefined, "Trade Analyzer"),
};

export default function AnalyzePage() {
  return (
    <>
      <TopBand {...shellProps()} pageHref={analyzeHref()} />
      <main className="max-w-page px-gutter pt-sp-6 pb-sp-6 mx-auto w-full">
        <Analyzer
          target={apiTarget}
          firstSeason={clientValues.firstSeason}
          finderOn={finderOn}
          lock={clientValues.lock}
          deadlineWeek={clientValues.deadlineWeek}
        />
      </main>
    </>
  );
}
