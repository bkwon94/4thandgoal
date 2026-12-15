/**
 * Tests for the sections of a week edition. The page and the chapter rail read one list, so a move in the list moves both.
 */
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "bun:test";
import { readFixtureSite } from "@/fixtures/sites";
import { seasonManagersHref } from "@/lib/data/manager-data";
import { loadWeek } from "@/lib/data/week-data";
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
