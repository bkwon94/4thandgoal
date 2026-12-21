import { clientValues } from "@/generated/client-values";
import { menuLinks, siteLines } from "@/generated/registry";
import type {
  ClientPackage,
  MenuItem,
  MenuLinks,
  PackageName,
  SiteLines,
} from "@/lib/client-values";
import { homeHref } from "@/lib/routes";
import { menuPages } from "./shell-props";

export type SitePage = {
  key: PackageName;
  label: string;
  href: string;
  blurb: string;
  tool: boolean;
};

const SIM_LABEL = "Playoff Sim";

export function sitePages(
  items: MenuItem[],
  links: MenuLinks,
  lines: SiteLines,
  packages: readonly ClientPackage[],
): SitePage[] {
  const pages = menuPages(items, links, homeHref()).flatMap((item): SitePage[] => {
    if (item.kind === "home") return [];
    const line = lines[item.kind];
    return line ? [{ key: item.kind, label: item.label, href: item.href, ...line }] : [];
  });
  const shown = new Set(pages.map((page) => page.key));
  const add = (key: PackageName, label: string | undefined, href: string | undefined) => {
    const line = lines[key];
    if (line && label && href && !shown.has(key)) pages.push({ key, label, href, ...line });
  };
  const report = packages.includes("midseason") ? links.midseason?.() : null;
  if (report) add("midseason", report.label, report.href);
  if (packages.includes("sim")) {
    const own = links.sim?.();
    if (own) add("sim", own.label, own.href);
    else if (report) add("sim", SIM_LABEL, `${report.href}#sim`);
  }
  return pages;
}

export function clientSitePages(): SitePage[] {
  return sitePages(clientValues.menu.items, menuLinks, siteLines, clientValues.packages);
}
