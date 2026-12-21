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

const SHORT: Record<Exclude<NavKind, "home" | "week">, string> = {
  midseason: "Report",
  rankings: "Rankings",
  managers: "Managers",
  analyzer: "Trade",
  waiver: "Waiver",
  sim: "Race",
};

export function menuPages(items: MenuItem[], links: MenuLinks, home: string): NavItem[] {
  return items.flatMap((item): NavItem[] => {
    if ("page" in item)
      return [
        {
          kind: "home",
          label: item.label ?? "Home",
          short: "Home",
          href: home,
          ...(item.note ? { note: item.note } : {}),
        },
      ];
    if (item.package === "midseason") return [];
    const link = links[item.package]?.();
    if (!link) return [];
    const short = item.package === "week" ? link.label : SHORT[item.package];
    return [{ kind: item.package, label: item.label ?? link.label, short, href: link.href }];
  });
}

function seasonWeekItem(item: NavItem, season: string, newest?: WeekSummary): NavItem {
  if (item.kind !== "week" || season === String(clientValues.season) || newest === undefined)
    return item;
  const label = `${season} · Week ${newest.number}`;
  return { kind: "week", label, short: label, href: newest.href };
}

const seasonLink = (season: string) => ({ label: `${season} season`, href: seasonHref(season) });

export function pageTitle(copy: ClientValues["copy"] = clientValues.copy, page?: string): string {
  return page ? `${page} · ${copy.siteName}` : copy.siteName;
}

export function weekSubtitle(): string {
  return clientValues.copy.tagline;
}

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

export function shellProps(season: string = String(clientValues.season)): {
  title: string;
  brand: Brand;
  menu: SiteMenu;
  strip: ReactNode;
} {
  const home = homeHref();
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
    strip: deadlineStrip(),
  };
}
