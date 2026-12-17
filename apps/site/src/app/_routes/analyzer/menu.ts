import type { Destination } from "@cpc/design/shell/nav";
import type { SiteLine } from "@/lib/client-values";
import { analyzeHref } from "@/lib/routes";

export const menuLink = (): Destination | null => ({
  label: "Trade Analyzer",
  href: analyzeHref(),
});

export const siteLine: SiteLine = {
  blurb: "Grades a trade between two or more teams.",
  tool: true,
};
