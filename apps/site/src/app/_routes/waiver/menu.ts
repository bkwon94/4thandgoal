import type { Destination } from "@cpc/design/shell/nav";
import { currentWaiverHref } from "@/lib/data/waiver-data";

export const menuLink = (): Destination | null => {
  const href = currentWaiverHref();
  return href === null ? null : { label: "Waiver Wire", href };
};
