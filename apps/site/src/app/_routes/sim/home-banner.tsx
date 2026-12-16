import { previewOf } from "@cpc/sim/announcement/preview";
import { clientValues } from "@/generated/client-values";
import { latestWeekSim } from "@/lib/data/sim-data";
import { listWeeks } from "@/lib/data/week-data";
import { simHref } from "@/lib/routes";
import { SimAnnouncement } from "./announcement";

export function HomeBanner() {
  const season = listWeeks().sort((a, b) => Number(b.season) - Number(a.season))[0]?.season;
  const sim = season === undefined ? null : latestWeekSim(season);
  if (season === undefined || sim === null) return null;
  return (
    <SimAnnouncement
      data={previewOf(sim)}
      siteName={clientValues.copy.siteName}
      href={simHref(season)}
    />
  );
}
