export type Destination = { label: string; href: string };

export type NavKind =
  "home" | "week" | "rankings" | "managers" | "analyzer" | "waiver" | "sim" | "midseason";

export type NavItem = Destination & { kind: NavKind; short: string; note?: string };

export type WeekLink = { number: number; href: string };

export type SiteMenu = { items: NavItem[]; weeks: WeekLink[]; seasons?: Destination[] };

export type Brand = { home: string; logo: string | null };

function weekOfPage(weeks: WeekLink[], pageHref?: string): WeekLink | undefined {
  return pageHref === undefined ? undefined : weeks.find((week) => pageHref.startsWith(week.href));
}

export function currentHref(
  items: NavItem[],
  weeks: WeekLink[],
  pageHref?: string,
): string | undefined {
  if (pageHref === undefined) return undefined;
  let best: NavItem | undefined;
  for (const item of items) {
    const match = item.kind === "home" ? item.href === pageHref : pageHref.startsWith(item.href);
    if (match && (best === undefined || item.href.length > best.href.length)) best = item;
  }
  if (best !== undefined && best.kind !== "week") return best.href;
  const week = items.find((item) => item.kind === "week");
  return week !== undefined && weekOfPage(weeks, pageHref) !== undefined ? week.href : best?.href;
}

export function weekChipLabel(number: number): string {
  return `WK ${String(number).padStart(2, "0")}`;
}
