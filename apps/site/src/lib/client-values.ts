import type { ComponentType, ReactNode } from "react";
import type { BrandSets } from "@cpc/design/lib/theme";
import type { Destination } from "@cpc/design/shell/nav";

export type PackageName =
  "week" | "rankings" | "managers" | "waiver" | "analyzer" | "sim" | "midseason";

export type ClientPackage = PackageName | "wrapped";

export type ClientValues = {
  slug: string;
  packages: ClientPackage[];
  season: number;
  firstSeason: number;
  leagueId: string | null;
  usageCode: string | null;
  finder: boolean;
  simPage: boolean;
  lock: number | null;
  tradesClosed: boolean;
  deadlineWeek: boolean;
  frontDoor: boolean;
  menu: ClientMenu;
  brand: { sets: BrandSets; logo: string | null; league: string };
  copy: { siteName: string; masthead: string; tagline: string };
};

export type MenuItem =
  { page: "home"; label?: string; note?: string } | { package: PackageName; label?: string };

type ClientMenu = { items: MenuItem[] };

export type MenuLinks = Partial<Record<PackageName, () => Destination | null>>;

export type SiteLine = { blurb: string; tool: boolean };

export type SiteLines = Partial<Record<PackageName, SiteLine>>;

export type HomeBanner = ComponentType;

export type WeekTile = (
  season: string,
  week: string,
) => { chapter: { id: string; label: string }; tile: ReactNode } | null;

export type HomeTool = ComponentType;

export type HomeTakeover = ComponentType;

export type ManagerPart = ComponentType<{ season: string; rosterId: number }>;

export type HomePlace = "takeover" | "top" | "middle" | "bottom";

export type HomeSection = { place: HomePlace; part: ReactNode };

export type HomeSections = (() => HomeSection[])[];
