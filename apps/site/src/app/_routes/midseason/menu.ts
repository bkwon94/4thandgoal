import type { Destination } from "@cpc/design/shell/nav";
import type { SiteLine } from "@/lib/client-values";
import { midseasonSeasons } from "@/lib/data/midseason-data";
import { listWeeks } from "@/lib/data/week-data";
import { midseasonHref } from "@/lib/routes";

export const menuLink = (): Destination | null => {
  const latest = listWeeks().sort((a, b) => Number(b.season) - Number(a.season))[0];
  return latest && midseasonSeasons().includes(latest.season)
    ? { label: "Midseason Report", href: midseasonHref(latest.season) }
    : null;
};

export const siteLine: SiteLine = {
  blurb: "The midseason awards, grades, and roasts.",
  tool: false,
};
