/**
 * Tests for the list of the Weekly Reports. A playoff week names its round in place of the Matchup of the Week.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { WeekList } from "./week-list";

describe("WeekList", () => {
  it("names the round of a playoff week and the Matchup of a regular week", () => {
    render(
      <WeekList
        weeks={[
          {
            number: 16,
            dates: "Dec 19 – Dec 23, 2025",
            href: "/2025/week-16/",
            pickTeams: null,
            round: "Semifinals",
          },
          {
            number: 14,
            dates: "Dec 5 – Dec 9, 2025",
            href: "/2025/week-14/",
            pickTeams: ["Pukachu", "toot toot"],
            round: null,
          },
        ]}
      />,
    );
    const [playoff, regular] = screen.getAllByRole("link");
    expect(playoff.textContent).toContain("Playoffs · Semifinals");
    expect(playoff.textContent).not.toContain(" vs ");
    expect(regular.textContent).toContain("Pukachu vs toot toot");
    expect(regular.textContent).not.toContain("Playoffs");
  });
});
