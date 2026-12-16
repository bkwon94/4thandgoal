/**
 * Tests for the sections of a week edition. The page and the chapter rail read one list, so a move in the list moves both.
 */
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "bun:test";
import { readFixtureSite } from "@/fixtures/sites";
import { seasonManagersHref } from "@/lib/data/manager-data";
import { loadWeek } from "@/lib/data/week-data";
import { weekPageSchema } from "@cpc/week/schema/week";
import week15 from "../../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-15/page.json";
import week17 from "../../../../../pipeline/tests/fixtures/golden/playoffs-2025/week-17/page.json";
import { EDITIONS, EditionColumn, type SectionContext } from "./sections";

beforeEach(() => readFixtureSite("cpc"));

function week7(): SectionContext {
  return {
    page: loadWeek("2026", "week-07"),
    managersHref: seasonManagersHref("2026"),
    trends: null,
  };
}

function railIds(): string[] {
  return within(screen.getByRole("navigation", { name: "Chapters" }))
    .getAllByRole("link")
    .map((link) => link.getAttribute("href")!.slice(1));
}

function pageIds(ids: string[]): string[] {
  return Array.from(document.querySelectorAll(ids.map((id) => `#${id}`).join(","))).map(
    (element) => element.id,
  );
}

describe("EditionColumn", () => {
  it("puts a moved section in the same place on the page and in the rail", () => {
    const sections = EDITIONS.regular([]);
    const standings = sections.find(({ id }) => id === "standings")!;
    render(
      <EditionColumn
        sections={[standings, ...sections.filter((section) => section !== standings)]}
        context={week7()}
        footer={null}
      />,
    );
    const rail = railIds();
    expect(rail[0]).toBe("standings");
    expect(pageIds(rail)).toEqual(rail);
  });

  it("lists the regular sections of week 7 in the rail in the order of the page", () => {
    render(<EditionColumn sections={EDITIONS.regular([])} context={week7()} footer={null} />);
    expect(railIds()).toEqual([
      "motw",
      "matchups",
      "game-changer",
      "awards",
      "leaders",
      "trades",
      "median",
      "standings",
      "next-week",
    ]);
    expect(pageIds(railIds())).toEqual(railIds());
  });
});

/* A playoff week as the pipeline writes it: the golden page of the 2025 fixture, with no pick and no motw text. */
function playoff(json: unknown): SectionContext {
  return { page: weekPageSchema.parse(json), managersHref: null, trends: null };
}

describe("the playoff edition", () => {
  it("renders the sections that hold for a playoff week in the order of the plan, with no pick and no standings", () => {
    const context = playoff(week15);
    expect(context.page.pick).toBeNull();
    render(<EditionColumn sections={EDITIONS.playoff([])} context={context} footer={null} />);
    expect(railIds()).toEqual([
      "winners-bracket",
      "toilet-bowl",
      "game-changer",
      "awards",
      "leaders",
      "next-week",
    ]);
    expect(pageIds(railIds())).toEqual(railIds());
  });

  it("opens the last playoff week with the champion, ends it with the final places, and has no Next week", () => {
    render(
      <EditionColumn sections={EDITIONS.playoff([])} context={playoff(week17)} footer={null} />,
    );
    expect(railIds()).toEqual([
      "champion",
      "winners-bracket",
      "toilet-bowl",
      "game-changer",
      "awards",
      "leaders",
      "places",
    ]);
    expect(pageIds(railIds())).toEqual(railIds());
  });

  it("holds the ids that the answers of the front door link to: #winners-bracket and #toilet-bowl", () => {
    render(
      <EditionColumn sections={EDITIONS.playoff([])} context={playoff(week15)} footer={null} />,
    );
    const hrefs = within(screen.getByRole("navigation", { name: "Chapters" }))
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("#winners-bracket");
    expect(hrefs).toContain("#toilet-bowl");
    expect(document.getElementById("winners-bracket")?.getAttribute("aria-labelledby")).toBe(
      "winners-bracket-heading",
    );
    expect(document.getElementById("toilet-bowl")?.getAttribute("aria-labelledby")).toBe(
      "toilet-bowl-heading",
    );
  });

  it("shows no Matchup of the Week, no numbers, no median, and no standings in a playoff week", () => {
    render(
      <EditionColumn sections={EDITIONS.playoff([])} context={playoff(week15)} footer={null} />,
    );
    for (const name of [
      "Matchup of the Week",
      "The median game",
      "Standings",
      "Every game",
      "Trades",
    ])
      expect(screen.queryByRole("heading", { name })).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Round 1" })).toBeTruthy();
  });

  it("shows no Matchup of the Week and no standings for a page with a null pick and no table", () => {
    const { page } = playoff(week15);
    const context = {
      ...week7(),
      page: { ...page, edition: "regular" as const, table: undefined },
    };
    render(<EditionColumn sections={EDITIONS.regular([])} context={context} footer={null} />);
    expect(railIds()).not.toContain("motw");
    expect(screen.getByRole("heading", { name: "Standings" })).toBeTruthy();
  });
});
