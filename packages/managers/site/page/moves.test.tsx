import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { sleeperHeadshot } from "@cpc/league/images";
import type { Manager, ManagerEntry } from "../schema/manager-types";
import { managers as fixture } from "../fixtures/managers";
import { Moves } from "./moves";

afterEach(() => {
  cleanup();
});

const managers = fixture.managers as unknown as ManagerEntry[];
const MANAGERS_HREF = "/2026/managers/";

function managerOf(rosterId: number, moves?: Partial<Manager["moves"]>): Manager {
  const entry = managers.find((manager) => manager.roster_id === rosterId)!;
  return {
    ...entry,
    moves: { ...entry.moves, ...moves },
    standing: 1,
    rank: null,
    movement: null,
    odds: null,
    odds_change: null,
  };
}

function totalsIn() {
  const group = screen.getByRole("group", { name: "Move Totals" });
  return [...group.children].map((tile) =>
    [...tile.children].slice(0, 2).map((line) => line.textContent),
  );
}

function week(label: string) {
  return screen.getByRole("group", { name: label });
}

describe("Moves", () => {
  it("shows the heading and a tile for each of the three season totals", () => {
    render(<Moves manager={managerOf(1)} managers={managers} managersHref={MANAGERS_HREF} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Moves");
    expect(totalsIn()).toEqual([
      ["Adds", "18"],
      ["Drops", "17"],
      ["Trades", "2"],
    ]);
  });

  it("shows a zero total as a count", () => {
    render(
      <Moves
        manager={managerOf(1, { trades: 0 })}
        managers={managers}
        managersHref={MANAGERS_HREF}
      />,
    );
    expect(totalsIn()[2]).toEqual(["Trades", "0"]);
  });

  it("names the one week with a trade in the text of the Trades trend", () => {
    const weeks = managerOf(1).moves.weeks.filter((item) => item.week >= 4);
    render(
      <Moves manager={managerOf(1, { weeks })} managers={managers} managersHref={MANAGERS_HREF} />,
    );
    const totals = screen.getByRole("group", { name: "Move Totals" });
    expect(within(totals).getByRole("img", { name: "A trade in week 4." })).toBeTruthy();
  });

  it("shows no trend on the totals of a file with no weeks", () => {
    render(
      <Moves
        manager={managerOf(1, { weeks: [] })}
        managers={managers}
        managersHref={MANAGERS_HREF}
      />,
    );
    expect(
      within(screen.getByRole("group", { name: "Move Totals" })).queryByRole("img"),
    ).toBeNull();
  });

  it("lists the weeks newest first, in the order of the file", () => {
    render(<Moves manager={managerOf(1)} managers={managers} managersHref={MANAGERS_HREF} />);
    const labels = screen
      .getAllByRole("group", { name: /^Week / })
      .map((group) => group.getAttribute("aria-label"));
    expect(labels).toEqual(["Week 6", "Week 5", "Week 4", "Week 3", "Week 2", "Week 1"]);
  });

  it("shows one quiet line for a week with no moves", () => {
    render(<Moves manager={managerOf(5)} managers={managers} managersHref={MANAGERS_HREF} />);
    expect(within(week("Week 6")).getByText("No moves.")).toBeTruthy();
    expect(screen.getAllByText("No moves.")).toHaveLength(4);
    expect(within(week("Week 4")).queryByText("No moves.")).toBeNull();
  });

  it("shows a free agent add before a drop, each with its position line and headshot", () => {
    render(<Moves manager={managerOf(1)} managers={managers} managersHref={MANAGERS_HREF} />);
    const rows = within(week("Week 6")).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Tampa Bay BuccaneersDEF · Free agent",
      "Cleveland BrownsDEF · Dropped",
    ]);
    expect(rows[0].querySelector("img")?.getAttribute("src")).toBe(sleeperHeadshot("TB"));
  });

  it("shows the bid of a waiver add", () => {
    render(<Moves manager={managerOf(1)} managers={managers} managersHref={MANAGERS_HREF} />);
    const row = within(week("Week 3")).getByText("Kalif Raymond").closest("li")!;
    expect(row.textContent).toBe("Kalif RaymondWR · $5 bid");
  });

  it("shows both sides of a trade with headshots", () => {
    render(<Moves manager={managerOf(1)} managers={managers} managersHref={MANAGERS_HREF} />);
    const trade = within(week("Week 4")).getByRole("group", { name: "Trade With Lil Fridge" });
    const gave = within(trade).getByRole("list", { name: "Gave" });
    const got = within(trade).getByRole("list", { name: "Got" });
    expect(within(gave).getByText("Stefon Diggs")).toBeTruthy();
    expect(within(gave).getByText("Derrick Henry")).toBeTruthy();
    expect(within(got).getByText("Rashee Rice")).toBeTruthy();
    expect(within(got).getByText("Bucky Irving")).toBeTruthy();
    expect(gave.querySelector("img")?.getAttribute("src")).toBe(sleeperHeadshot("2449"));
    expect(within(gave).getAllByText("WR")).toHaveLength(1);
  });

  it("names the other team of a trade and links the name to its manager page", () => {
    render(<Moves manager={managerOf(1)} managers={managers} managersHref={MANAGERS_HREF} />);
    const trade = within(week("Week 4")).getByRole("group", { name: "Trade With Lil Fridge" });
    expect(within(trade).getByRole("link", { name: "Lil Fridge" }).getAttribute("href")).toBe(
      "/2026/managers/3/",
    );
  });

  it("names a trade with two other rosters by both team names", () => {
    const [first] = managerOf(1).moves.weeks[2].trades;
    const weeks = [{ week: 7, adds: [], drops: [], trades: [{ ...first, with: [3, 4] }] }];
    render(
      <Moves manager={managerOf(1, { weeks })} managers={managers} managersHref={MANAGERS_HREF} />,
    );
    expect(
      within(week("Week 7")).getByRole("group", {
        name: "Trade With Lil Fridge And Pukancun on 3",
      }),
    ).toBeTruthy();
  });
});
