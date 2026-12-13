/**
 * The destinations of the shell and the rules that pick the open one: the item to mark.
 * It holds no markup, so the server components of the shell and the app layer share it.
 */

/* One place a link goes. The href carries the base path, because every link is a plain anchor. */
export type Destination = { label: string; href: string };

/* The kind of a destination. The menu sheet picks the icon of each item from it. */
export type NavKind =
  "home" | "week" | "rankings" | "managers" | "analyzer" | "waiver" | "sim" | "midseason";

/* One destination of the menu. The pill bar shows the full label, and the short label is for a menu with little room. */
export type NavItem = Destination & { kind: NavKind; short: string };

/* One published week of the season, for the menu sheet. */
export type WeekLink = { number: number; href: string };

/* The menu of the shell: the destinations in the order of client.toml, the published weeks of one season, newest first,
   and the season page of each past season, newest first. A client with one season has no past season. */
export type SiteMenu = { items: NavItem[]; weeks: WeekLink[]; seasons?: Destination[] };

/* The home link and the logo src of the brand, each with the base path. A brand with no logo gives null,
   and the top band shows its title as text. */
export type Brand = { home: string; logo: string | null };

/* The week that the open page is about: the week of a week page or of a page under it, else none. */
function weekOfPage(weeks: WeekLink[], pageHref?: string): WeekLink | undefined {
  return pageHref === undefined ? undefined : weeks.find((week) => pageHref.startsWith(week.href));
}

/* The href of the item to mark as the open destination, or none.
   Home matches only its own page, because every href starts with the home href. Another item matches its page and each
   page under it, such as one manager under Managers, and the longest match wins, so the waiver page of a week marks
   Waiver and not the week. The week item stands for every week, so the page of an older week marks it too. */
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

/* The label of a week in the menu sheet: "WK 08". The two digits keep every label the same width. */
export function weekChipLabel(number: number): string {
  return `WK ${String(number).padStart(2, "0")}`;
}
