/**
 * Tests for the top and the end of a playoff week: the head of weeks 15 and 16, the champion of week 17, and the final
 * places with the fees. They render the golden playoff weeks of the cpc 2025 fixture.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { playoff15, playoff16, playoff17 } from "../fixtures/week-page";
import { Champion } from "./champion";
import { FinalPlaces } from "./final-places";
import { PlayoffHead } from "./playoff-head";

describe("PlayoffHead", () => {
  it("names the week and the round of the playoffs as the title of the page", () => {
    render(<PlayoffHead week={playoff15.week} dates={playoff15.dates} round="Round 1" />);
    expect(screen.getByText("Week 15 // Playoffs")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Round 1" })).toBeTruthy();
    expect(screen.getByText(playoff15.dates)).toBeTruthy();
  });

  it("names the semifinals in week 16", () => {
    render(<PlayoffHead week={playoff16.week} dates={playoff16.dates} round="Semifinals" />);
    expect(screen.getByRole("heading", { level: 1, name: "Semifinals" })).toBeTruthy();
  });
});

describe("Champion", () => {
  it("opens with the champion, the final score, and three games in the road to the title", () => {
    render(
      <Champion
        season={playoff17.season}
        week={playoff17.week}
        champion={playoff17.champion!}
        avatars={playoff17.avatars}
      />,
    );
    const hero = screen.getByRole("region", { name: "Champion" });
    expect(within(hero).getByRole("heading", { level: 1, name: "Tet2 Holiday" })).toBeTruthy();
    expect(within(hero).getByText("Week 17 // 2025 Champion")).toBeTruthy();
    expect(within(hero).getByText("Beat Pukachu 143.92 to 80.04 in the final.")).toBeTruthy();
    const road = within(hero).getByRole("list", { name: "Road to the title" });
    const games = within(road).getAllByRole("listitem");
    expect(games).toHaveLength(3);
    expect(games.map((game) => game.textContent)).toEqual([
      "Week 15 · Round 1Beat Lil Fridge115.8080.80",
      "Week 16 · SemifinalBeat To Infinity and Bijan124.50106.96",
      "Week 17 · FinalBeat Pukachu143.9280.04",
    ]);
  });
});

describe("FinalPlaces", () => {
  const rows = () =>
    within(screen.getByRole("list", { name: "Final places" })).getAllByRole("listitem");

  it("lists the 12 teams in place order, with the $25 of 11th place and the $50 of last place", () => {
    render(
      <FinalPlaces
        season={playoff17.season}
        places={playoff17.places!}
        avatars={playoff17.avatars}
        fees={playoff17.fees}
      />,
    );
    const all = rows();
    expect(all).toHaveLength(12);
    expect(within(all[0]).getByText("Tet2 Holiday")).toBeTruthy();
    expect(within(all[0]).getByText("Champion")).toBeTruthy();
    expect(within(all[10]).getByText("Hooked on BoNix")).toBeTruthy();
    expect(within(all[10]).getByText("11th")).toBeTruthy();
    expect(within(all[10]).getByText("$25")).toBeTruthy();
    expect(within(all[11]).getByText("toot toot")).toBeTruthy();
    expect(within(all[11]).getByText("12th · Last place")).toBeTruthy();
    expect(within(all[11]).getByText("$50")).toBeTruthy();
    expect(
      screen.getByText("The last two places pay: last place $50, and 11th place $25."),
    ).toBeTruthy();
  });

  it("names no fee for a client with no fees", () => {
    const places = playoff17.places!.map((place) => ({ ...place, fee: null }));
    render(
      <FinalPlaces
        season={playoff17.season}
        places={places}
        avatars={playoff17.avatars}
        fees={undefined}
      />,
    );
    expect(rows()).toHaveLength(12);
    expect(screen.getByRole("region", { name: "Final places" }).textContent).not.toContain("$");
  });

  it("shows a long team name in full", () => {
    const LONG = "ImmaculateConcepcionWithNoSpacesAnywhereAtAllWhatsoever";
    const places = playoff17.places!.map((place) =>
      place.place === 9 ? { ...place, team: { ...place.team, name: LONG } } : place,
    );
    render(
      <FinalPlaces
        season={playoff17.season}
        places={places}
        avatars={playoff17.avatars}
        fees={playoff17.fees}
      />,
    );
    const name = within(rows()[8]).getByText(LONG);
    expect(name.className).toContain("break-words");
    expect(name.className).not.toContain("truncate");
  });
});
