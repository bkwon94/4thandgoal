import type { Destination } from "@cpc/design/shell/nav";
import type { SiteLine } from "@/lib/client-values";
import { weekSimSeasons } from "@/lib/data/sim-data";
import { listWeeks } from "@/lib/data/week-data";
import { simHref } from "@/lib/routes";

export const menuLink = (): Destination | null => {
  const latest = listWeeks().sort((a, b) => Number(b.season) - Number(a.season))[0];
  return latest && weekSimSeasons().includes(latest.season)
    ? { label: "The Race", href: simHref(latest.season) }
    : null;
};

export const siteLine: SiteLine = {
  blurb: "Plays out the rest of the season, game by game.",
  tool: true,
};
