import type { Destination } from "@cpc/design/shell/nav";
import type { SiteLine } from "@/lib/client-values";
import { currentManagersHref } from "@/lib/data/manager-data";

export const menuLink = (): Destination | null => {
  const href = currentManagersHref();
  return href === null ? null : { label: "Managers", href };
};

export const siteLine: SiteLine = {
  blurb: "Each manager, with the grades of the season.",
  tool: false,
};
