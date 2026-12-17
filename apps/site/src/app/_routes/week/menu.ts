import type { Destination } from "@cpc/design/shell/nav";
import type { SiteLine } from "@/lib/client-values";
import { listWeekSummaries } from "@/lib/data/week-data";

export const menuLink = (): Destination | null => {
  const current = listWeekSummaries()[0];
  return current ? { label: `Week ${current.number}`, href: current.href } : null;
};

export const siteLine: SiteLine = {
  blurb: "The recap, scores, and awards of the week.",
  tool: false,
};
