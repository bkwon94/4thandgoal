import type { Destination } from "@cpc/design/shell/nav";
import type { SiteLine } from "@/lib/client-values";
import { rankingsHref } from "@/lib/routes";

export const menuLink = (): Destination | null => ({
  label: "Power Rankings",
  href: rankingsHref(),
});

export const siteLine: SiteLine = {
  blurb: "Every team ranked, with the weekly moves.",
  tool: false,
};
