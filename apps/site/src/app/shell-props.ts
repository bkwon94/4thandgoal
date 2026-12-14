/**
 * Builds the shell props of every page from client.toml, brand.toml, and copy.toml: the title, the brand, the menu, and the strip.
 * It reads public/ at build time in the app layer, so the shell itself reads no file and builds no route.
 */
import type { Brand, NavItem, NavKind, SiteMenu } from "@cpc/design/shell/nav";
import type { WeekSummary } from "@cpc/week/schema/week-types";
import { clientValues } from "@/generated/client-values";
import { createElement, type ReactNode } from "react";
import { menuLinks } from "@/generated/registry";
import type { ClientValues, MenuItem, MenuLinks } from "@/lib/client-values";
import { listWeekSummaries, pastSeasons } from "@/lib/data/week-data";
import { analyzeHref, homeHref, logoSrc, seasonHref } from "@/lib/routes";
import { apiTarget, finderOn } from "@/lib/config";
import { DeadlineBanner } from "@cpc/analyzer/deadline/deadline-banner";

/* The short label of each package, for a menu that shows no full label. The week item keeps the label of its
   package, "Week N", and the pill bar shows the full label of each item. The menu sheet leaves out the midseason
   item, so its short label serves only a menu with no pill bar. */
const SHORT: Record<Exclude<NavKind, "home" | "week">, string> = {
  midseason: "Report",
  rankings: "Rankings",
  managers: "Managers",
  analyzer: "Trade",
  waiver: "Waiver",
  sim: "Race",
};

/* One destination per menu item, in the order of the items. An item takes the label of its package unless it sets
   its own. A package that the registry omits, or with no page to link yet, gives no destination. */
export function menuPages(items: MenuItem[], links: MenuLinks, home: string): NavItem[] {
  return items.flatMap((item): NavItem[] => {
    if ("page" in item)
      return [{ kind: "home", label: item.label ?? "Home", short: "Home", href: home }];
    // The midseason report adds no menu item yet: a sixth item overflows the pill bar of CPC at 1280px. The home
    // takeover and the report tile link to the report.
    if (item.package === "midseason") return [];
    const link = links[item.package]?.();
    if (!link) return [];
    const short = item.package === "week" ? link.label : SHORT[item.package];
    return [{ kind: item.package, label: item.label ?? link.label, short, href: link.href }];
  });
}

/* The week item of the menu on a page of one season. The current season keeps the label of the package, "Week 13". A
   past season gets the newest week of that season, and the label names the season: "2026 · Week 13". */
function seasonWeekItem(item: NavItem, season: string, newest?: WeekSummary): NavItem {
  if (item.kind !== "week" || season === String(clientValues.season) || newest === undefined)
    return item;
  const label = `${season} · Week ${newest.number}`;
  return { kind: "week", label, short: label, href: newest.href };
}

/* The link of the menu to the season page of a past season: "2026 season". */
const seasonLink = (season: string) => ({ label: `${season} season`, href: seasonHref(season) });

/* The metadata title of a page: the page name, then the site name of copy.toml. The home page gives no page name. */
export function pageTitle(copy: ClientValues["copy"] = clientValues.copy, page?: string): string {
  return page ? `${page} · ${copy.siteName}` : copy.siteName;
}

/* The subtitle of the week page: the tagline of copy.toml. */
export function weekSubtitle(): string {
  return clientValues.copy.tagline;
}

/* The Deadline banner of a client with a Lock and deadline_week on, for a build before the Lock. The build clock decides:
   the build computes Trades closed once, so a build at or after the Lock holds no banner. A page open across the end hides the banner by itself, because the banner reads the clock of
   the reader. The banner reads the Trade Wire of the client, and its sheet links to the two modes of the analyzer. Find
   needs the finder flag. */
export function deadlineStrip(
  lock: number | null = clientValues.lock,
  deadlineWeek: boolean = clientValues.deadlineWeek,
  closedAtBuild: boolean = clientValues.tradesClosed,
): ReactNode {
  if (lock === null || !deadlineWeek || closedAtBuild) return null;
  return createElement(DeadlineBanner, {
    lock,
    api: apiTarget,
    gradeHref: analyzeHref("grade"),
    findHref: finderOn ? analyzeHref("find") : null,
  });
}

/* The shell of a page of one season, such as a week page. A page with no season, such as /, shows the current season. */
export function shellProps(season: string = String(clientValues.season)): {
  title: string;
  brand: Brand;
  menu: SiteMenu;
  strip: ReactNode;
} {
  // The registry holds only the packages of the client, so an omitted package has no link and no code in the bundle.
  const home = homeHref();
  // The published weeks of the season, newest first, for the menu sheet. A client with no week lists none.
  const hasWeeks = clientValues.packages.includes("week");
  const summaries = hasWeeks ? listWeekSummaries(season) : [];
  const weeks = summaries.map((summary) => ({ number: summary.number, href: summary.href }));
  const items = menuPages(clientValues.menu.items, menuLinks, home).map((item) =>
    seasonWeekItem(item, season, summaries[0]),
  );
  return {
    title: clientValues.copy.masthead,
    brand: { home, logo: logoSrc(clientValues.brand.logo) },
    menu: { items, weeks, seasons: hasWeeks ? pastSeasons().map(seasonLink) : [] },
    // The Deadline banner under the row of the band during Deadline week. A client with no Lock has none.
    strip: deadlineStrip(),
  };
}
