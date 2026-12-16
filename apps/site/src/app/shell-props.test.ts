/**
 * Tests for the shell props: the menu items of client.toml become the destinations of the menu, in order.
 * One test reads the real generated client values of cpc and the fixed copy of the published weeks.
 */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, setSystemTime, spyOn } from "bun:test";
import { stubPhone } from "../../test/phone";
import { readFixtureSite } from "@/fixtures/sites";
import { TopBand } from "@cpc/design/shell/top-band";
import type { MenuLinks } from "@/lib/client-values";
import "@cpc/design/ui/sheet-jsdom";
import { DeadlineBanner } from "@cpc/analyzer/deadline/deadline-banner";
import { apiTarget, finderOn } from "@/lib/config";
import { clientValues } from "@/generated/client-values";
import { twoSeasonPublic } from "@/fixtures/two-season-public";
import { rmSync } from "node:fs";
import { deadlineStrip, shellProps, menuPages, pageTitle } from "./shell-props";

/* The readers of public/ read the fixed copy of the cpc data, so a weekly publish never changes these tests. Each test
   sets the folder, and the preload puts the real one back after each test. */
beforeEach(() => readFixtureSite("cpc"));

/* The menu sheet closes at the desktop tier, and happy-dom has a desktop-wide window, so each test sees a phone. */
beforeEach(stubPhone);

/* The menu links of a client that takes each package, as the registry gives them. */
const LINKS: MenuLinks = {
  week: () => ({ label: "Week 7", href: "/2026/week-07/" }),
  rankings: () => ({ label: "Power Rankings", href: "/rankings/" }),
  managers: () => ({ label: "Managers", href: "/2026/managers/" }),
  analyzer: () => ({ label: "Trade Analyzer", href: "/analyze/" }),
  waiver: () => ({ label: "Waiver Wire", href: "/2026/week-07/waiver/" }),
};

describe("menuPages", () => {
  it("gives one destination per item, in the order of the items", () => {
    const pages = menuPages(
      [{ package: "analyzer" }, { page: "home" }, { package: "week" }],
      LINKS,
      "/",
    );
    expect(pages).toEqual([
      { kind: "analyzer", label: "Trade Analyzer", short: "Trade", href: "/analyze/" },
      { kind: "home", label: "Home", short: "Home", href: "/" },
      { kind: "week", label: "Week 7", short: "Week 7", href: "/2026/week-07/" },
    ]);
  });

  it("gives the sim page a destination, The Race, with the short label Race (AT-50)", () => {
    const links = { ...LINKS, sim: () => ({ label: "The Race", href: "/2026/sim/" }) };
    const pages = menuPages([{ page: "home" }, { package: "sim" }], links, "/");
    expect(pages).toEqual([
      { kind: "home", label: "Home", short: "Home", href: "/" },
      { kind: "sim", label: "The Race", short: "Race", href: "/2026/sim/" },
    ]);
  });

  it("lists no sim page when no week of the season has a sim file", () => {
    const pages = menuPages([{ package: "sim" }], { ...LINKS, sim: () => null }, "/");
    expect(pages).toEqual([]);
  });

  it("lists no midseason item, because a sixth item overflows the pill bar of CPC at 1280px", () => {
    const links = {
      ...LINKS,
      midseason: () => ({ label: "Midseason Report", href: "/2026/midseason/" }),
    };
    const pages = menuPages(
      [{ package: "rankings" }, { package: "midseason", label: "Midseason Report" }],
      links,
      "/",
    );
    expect(pages.map((page) => page.kind)).toEqual(["rankings"]);
  });

  it("lists no report when the season has no report", () => {
    const links = { ...LINKS, midseason: () => null };
    expect(menuPages([{ package: "midseason" }], links, "/")).toEqual([]);
  });

  it("takes the label of an item in place of the label of the package, in the pill bar only", () => {
    const pages = menuPages(
      [
        { page: "home", label: "Start" },
        { package: "analyzer", label: "Trades" },
      ],
      LINKS,
      "/",
    );
    expect(pages.map((page) => page.label)).toEqual(["Start", "Trades"]);
    // The dock keeps the short label of the look, so five items fit the width of a phone.
    expect(pages.map((page) => page.short)).toEqual(["Home", "Trade"]);
  });

  it("lists the waiver page after the trade analyzer when the items put it there", () => {
    const pages = menuPages([{ package: "analyzer" }, { package: "waiver" }], LINKS, "/");
    expect(pages).toEqual([
      { kind: "analyzer", label: "Trade Analyzer", short: "Trade", href: "/analyze/" },
      { kind: "waiver", label: "Waiver Wire", short: "Waiver", href: "/2026/week-07/waiver/" },
    ]);
  });

  it("lists no page of a package that the registry omits", () => {
    const { rankings: _rankings, analyzer: _analyzer, ...rest } = LINKS;
    const pages = menuPages(
      [{ package: "week" }, { package: "rankings" }, { package: "analyzer" }],
      rest,
      "/",
    );
    expect(pages.map((page) => page.label)).toEqual(["Week 7"]);
  });

  it("lists no page of a package with no page to link yet, such as managers with no managers file", () => {
    const pages = menuPages(
      [{ package: "rankings" }, { package: "managers" }],
      { ...LINKS, managers: () => null },
      "/",
    );
    expect(pages.map((page) => page.label)).toEqual(["Power Rankings"]);
  });
});

describe("shellProps of cpc", () => {
  // The front door of cpc is on, so the menu is the front_door_items. The client build tests prove the [menu] items with it off.
  it("keeps the items and the labels of the CPC menu, with the short labels of the menu (AT-9, AT-10)", () => {
    // The report item shows once the season publishes a report, so this test leaves it out.
    const items = shellProps().menu.items.filter((item) => item.kind !== "midseason");
    expect(items.map((item) => item.label)).toEqual([
      "Home",
      "Week 8",
      "Power Rankings",
      "Managers",
      "Trade Analyzer",
    ]);
    expect(items.map((item) => item.short)).toEqual([
      "Home",
      "Week 8",
      "Rankings",
      "Managers",
      "Trade",
    ]);
  });

  it("lists every published week, newest first, for the menu sheet (AT-11)", () => {
    expect(shellProps().menu.weeks).toEqual([
      { number: 8, href: "/2026/week-08/" },
      { number: 7, href: "/2026/week-07/" },
      { number: 6, href: "/2026/week-06/" },
    ]);
  });

  it("links no past season for a client with one season", () => {
    expect(shellProps().menu.seasons).toEqual([]);
  });

  it("takes the top band text of copy.toml and the CPC logo", () => {
    const { title, brand } = shellProps();
    expect(title).toBe("Cornerstone Fantasy Football League");
    expect(brand).toEqual({ home: "/", logo: "/brand/logo.png" });
  });

  it("puts the Deadline banner with the Lock of client.toml under the band during Deadline week, and none after it (AT-50)", () => {
    // Only `Date` is fixed. The real timers keep running.
    const built = clientValues.tradesClosed;
    try {
      setSystemTime(new Date("2026-11-21T09:55:00-05:00"));
      clientValues.tradesClosed = false;
      const strip = shellProps().strip as ReactElement<{
        lock: number;
        api: unknown;
        gradeHref: string;
        findHref: string | null;
      }>;
      expect(strip.type).toBe(DeadlineBanner);
      expect(strip.props.lock).toBe(Date.parse("2026-11-24T00:00:00-05:00"));
      // The banner reads the Trade Wire of the client, and its links open the two modes of the analyzer. The finder
      // flag of cpc is off, so the banner gets no Find link (AT-27).
      expect(strip.props.api).toEqual(apiTarget);
      expect(strip.props.gradeHref).toBe("/analyze/?mode=grade");
      expect(strip.props.findHref).toBe(finderOn ? "/analyze/?mode=find" : null);
      // A build with trades closed holds no banner. No closed day follows the Lock.
      clientValues.tradesClosed = true;
      expect(shellProps().strip).toBeNull();
    } finally {
      clientValues.tradesClosed = built;
      setSystemTime();
    }
  });

  it("decides the banner from the build value of Trades closed, not from the clock of the prerender (AT-50)", () => {
    const lock = Date.parse("2026-11-24T00:00:00-05:00");
    try {
      // A build clock before the Lock gives the banner, even when the clock of the prerender is past the Lock.
      setSystemTime(new Date("2026-11-25T09:00:00-05:00"));
      expect(deadlineStrip(lock, true, false)).not.toBeNull();
      // A build clock at the Lock gives no banner, even when the clock of the prerender is before the Lock.
      setSystemTime(new Date("2026-11-21T09:55:00-05:00"));
      expect(deadlineStrip(lock, true, true)).toBeNull();
    } finally {
      setSystemTime();
    }
  });

  it("puts no Deadline banner for a client with a Lock and no deadline_week (AT-20)", () => {
    try {
      setSystemTime(new Date("2026-11-21T09:55:00-05:00"));
      expect(deadlineStrip(Date.parse("2026-11-24T00:00:00-05:00"), false)).toBeNull();
    } finally {
      setSystemTime();
    }
  });

  it("gives the menu of cpc its five items", () => {
    const shell = shellProps();
    render(createElement(TopBand, { ...shell, pageHref: "/" }));
    fireEvent.click(
      within(screen.getByRole("banner")).getByRole("button", { name: "Open the menu" }),
    );
    expect(
      within(screen.getByRole("navigation", { name: "Pages" })).getAllByRole("link"),
    ).toHaveLength(5);
    cleanup();
  });
});

describe("shellProps of two seasons", () => {
  const built = clientValues.season;
  let root = "";

  beforeEach(() => {
    root = twoSeasonPublic();
    clientValues.season = 2027;
    spyOn(process, "cwd").mockReturnValue(root);
  });

  afterEach(() => {
    clientValues.season = built;
    rmSync(root, { recursive: true, force: true });
  });

  it("lists only the weeks of the current season on a page with no season, and links each past season", () => {
    const { menu } = shellProps();
    expect(menu.weeks).toEqual([{ number: 6, href: "/2027/week-06/" }]);
    expect(menu.seasons).toEqual([{ label: "2026 season", href: "/2026/" }]);
    expect(menu.items.find((item) => item.kind === "week")).toMatchObject({
      label: "Week 6",
      href: "/2027/week-06/",
    });
  });

  it("lists only the weeks of the season of the page, and names that season in the week item", () => {
    const { menu } = shellProps("2026");
    expect(menu.weeks).toEqual([{ number: 6, href: "/2026/week-06/" }]);
    expect(menu.items.find((item) => item.kind === "week")).toEqual({
      kind: "week",
      label: "2026 · Week 6",
      short: "2026 · Week 6",
      href: "/2026/week-06/",
    });
  });
});

describe("pageTitle", () => {
  const NORCAL = { siteName: "NorCal Apex 6", masthead: "NorCal Apex 6", tagline: "League Weekly" };

  it("gives the site name of copy.toml alone for the home page", () => {
    expect(pageTitle(NORCAL)).toBe("NorCal Apex 6");
  });

  it("puts the page name before the site name of copy.toml", () => {
    expect(pageTitle(NORCAL, "Trade Analyzer")).toBe("Trade Analyzer · NorCal Apex 6");
  });

  it("reads the CPC site name from the generated client values by default", () => {
    expect(pageTitle(undefined, "Week 8")).toBe("Week 8 · Cornerstone Fantasy Football League");
  });
});
