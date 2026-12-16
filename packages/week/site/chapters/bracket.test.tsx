/**
 * Tests for the bracket chapter. They render the golden playoff weeks of the cpc 2025 fixture and read what a reader
 * sees: the tree, the games of the week with the recap in place, the byes, the outcome of each side, and the fees.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { playoff15, playoff16, playoff17 } from "../fixtures/week-page";
import type { BracketRound, Fees, WeekPage } from "../schema/week-types";
import { BracketChapter } from "./bracket";

const TEAMS = 12;

function renderBracket(
  page: WeekPage,
  kind: "winners" | "losers",
  rounds?: BracketRound[],
  { fees }: { fees?: Fees } = { fees: page.fees },
) {
  render(
    <BracketChapter
      kind={kind}
      rounds={rounds ?? page.bracket![kind]}
      week={page.week}
      teams={TEAMS}
      avatars={page.avatars}
      matchups={page.matchups}
      fees={kind === "losers" ? fees : undefined}
    />,
  );
  return screen.getByRole("region", {
    name: kind === "winners" ? "Winners bracket" : "Toilet bowl",
  });
}

const tree = (chapter: HTMLElement) => within(chapter).getByRole("list", { name: "The tree" });
const cards = (chapter: HTMLElement, week: number) =>
  within(chapter).getByRole("list", { name: `Week ${week} games` });
const cardOf = (chapter: HTMLElement, week: number, name: string) =>
  within(cards(chapter, week))
    .getAllByRole("listitem")
    .find((item) => within(item).queryByText(name, { exact: true }) !== null)!;

describe("BracketChapter, winners bracket", () => {
  it("draws the tree of round 1, the semifinals, and the final, and the place games under it", () => {
    const chapter = renderBracket(playoff15, "winners");
    expect(chapter.id).toBe("winners-bracket");
    expect(
      within(tree(chapter))
        .getAllByRole("heading")
        .map((h) => h.firstElementChild!.textContent),
    ).toEqual(["Round 1 · Wk 15", "Semifinals · Wk 16", "Final · Wk 17"]);
    const places = within(chapter).getByRole("list", { name: "Place games" });
    expect(within(places).getByText("5th place · Wk 16")).toBeTruthy();
    expect(within(places).getByText("3rd place · Wk 17")).toBeTruthy();
  });

  it("shows the game of Tet2 Holiday as a card with both scores, and opens its recap in place once", () => {
    const chapter = renderBracket(playoff15, "winners");
    const card = cardOf(chapter, 15, "Tet2 Holiday");
    expect(within(card).getByText("115.80")).toBeTruthy();
    expect(within(card).getByText("80.80")).toBeTruthy();
    expect(within(card).getByText("Goes on")).toBeTruthy();
    expect(within(card).getByText("Out of the title race")).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "Show the details" }));
    const recap = playoff15.matchups.find((matchup) => matchup.id === 2)!.recap!;
    expect(within(chapter).getAllByText(recap)).toHaveLength(1);
    expect(within(card).getByRole("button", { name: "Hide the details" })).toBeTruthy();
  });

  it("shows the two teams with a bye in round 1 as Bye, with no score", () => {
    const chapter = renderBracket(playoff15, "winners");
    for (const name of ["Pukachu", "To Infinity and Bijan"]) {
      const card = cardOf(chapter, 15, name);
      expect(within(card).getAllByText("Bye").length).toBeGreaterThan(0);
      expect(within(card).queryByText(/\d+\.\d\d/)).toBeNull();
    }
  });

  it("names the team that a game of a later week waits for", () => {
    const chapter = renderBracket(playoff15, "winners");
    expect(within(tree(chapter)).getAllByText("Winner of a semifinal")).toHaveLength(2);
    expect(within(chapter).getAllByText("Loser of a semifinal")).toHaveLength(2);
  });

  it("marks the final of next week in week 16, Pukachu against Tet2 Holiday", () => {
    const chapter = renderBracket(playoff16, "winners");
    const final = within(tree(chapter))
      .getByRole("heading", { name: /^Final · Wk 17/ })
      .closest("li")!;
    expect(within(final).getByText("Next")).toBeTruthy();
    expect(within(final).getByText("Pukachu")).toBeTruthy();
    expect(within(final).getByText("Tet2 Holiday")).toBeTruthy();
  });

  it("names the week once: in the title of each round, and in the header of each place game", () => {
    const chapter = renderBracket(playoff16, "winners");
    expect(within(tree(chapter)).queryByText(/· \d+$/)).toBeNull();
    for (const header of chapter.querySelectorAll("[data-bracket-header]"))
      expect(header.firstElementChild!.textContent).toMatch(/ · Wk \d+$/);
  });

  it("gives the champion and the 2nd place in the final of week 17", () => {
    const chapter = renderBracket(playoff17, "winners");
    const card = cardOf(chapter, 17, "Tet2 Holiday");
    expect(within(card).getByText("Champion")).toBeTruthy();
    expect(within(card).getByText("Finishes 2nd")).toBeTruthy();
    expect(within(card).getByText("143.92")).toBeTruthy();
  });
});

describe("BracketChapter, toilet bowl", () => {
  it("reads Woody's World and Super Lamario Bros as safe, and the two low scores as one step closer to last", () => {
    const chapter = renderBracket(playoff15, "losers");
    expect(chapter.id).toBe("toilet-bowl");
    for (const [name, mark] of [
      ["Woody's World", "Safe"],
      ["Super Lamario Bros", "Safe"],
      ["Lieutenant Dan's Legs", "One step closer to last"],
      ["Worst Chase Scenario", "One step closer to last"],
    ])
      expect(within(cardOf(chapter, 15, name)).getAllByText(mark).length).toBeGreaterThan(0);
  });

  it("names the $50 and the $25 fee of cpc", () => {
    const chapter = renderBracket(playoff15, "losers");
    expect(
      within(chapter).getByText(/Last place pays \$50, and 11th place pays \$25\./),
    ).toBeTruthy();
  });

  it("says in week 16 that toot toot and Hooked on BoNix owe at least $25", () => {
    const chapter = renderBracket(playoff16, "losers");
    expect(
      within(chapter).getByText(/toot toot and Hooked on BoNix owe at least \$25\./),
    ).toBeTruthy();
    expect(within(cardOf(chapter, 16, "toot toot")).getByText("Owes at least $25")).toBeTruthy();
    expect(
      within(cardOf(chapter, 16, "Hooked on BoNix")).getByText("Owes at least $25"),
    ).toBeTruthy();
  });

  it("says in week 17 who pays the fee of last place and of 11th place", () => {
    const chapter = renderBracket(playoff17, "losers");
    expect(
      within(chapter).getByText(/toot toot pays \$50, and Hooked on BoNix pays \$25\./),
    ).toBeTruthy();
    expect(within(cardOf(chapter, 17, "toot toot")).getByText("Last place")).toBeTruthy();
  });

  it("shows no amount in the tree before the last place game has a result", () => {
    const chapter = renderBracket(playoff16, "losers");
    expect(tree(chapter).textContent).not.toContain("$");
  });

  it("shows the fee of each team in the tree once the last place game has its result", () => {
    const chapter = renderBracket(playoff17, "losers");
    const last = within(tree(chapter))
      .getByRole("heading", { name: /^Last place · Wk 17/ })
      .closest("li")!;
    expect(within(last).getByText("$50")).toBeTruthy();
    expect(within(last).getByText("$25")).toBeTruthy();
  });

  it("names no fee for a client with no fees", () => {
    const chapter = renderBracket(playoff16, "losers", undefined, {});
    expect(within(chapter).getByText(/The low score moves on, toward last place\./)).toBeTruthy();
    expect(chapter.textContent).not.toContain("$");
  });

  it("says that a tie of the toilet bowl waits for Sleeper", () => {
    const rounds = playoff16.bracket!.losers.map((round) => ({
      ...round,
      games: round.games.map((game) =>
        game.id === 103 ? { ...game, goes_on: null, source: "waits" as const } : game,
      ),
    }));
    const chapter = renderBracket(playoff16, "losers", rounds);
    expect(
      within(cardOf(chapter, 16, "Hooked on BoNix")).getAllByText("Waits for Sleeper"),
    ).toHaveLength(2);
  });
});

describe("a long team name", () => {
  const LONG = "Unsolicited Dak Picks Delivered Daily Since Two Thousand and Nineteen";
  const rename = (rounds: BracketRound[]) =>
    rounds.map((round) => ({
      ...round,
      games: round.games.map((game) => ({
        ...game,
        a:
          game.a && game.a.team.roster_id === 8
            ? { ...game.a, team: { ...game.a.team, name: LONG } }
            : game.a,
        b:
          game.b && game.b.team.roster_id === 8
            ? { ...game.b, team: { ...game.b.team, name: LONG } }
            : game.b,
      })),
    }));

  it("clamps the name in the tree to two lines and shows the full name on its card", () => {
    const chapter = renderBracket(playoff15, "winners", rename(playoff15.bracket!.winners));
    const inTree = within(tree(chapter)).getAllByText(LONG);
    expect(inTree.length).toBeGreaterThan(0);
    for (const name of inTree) expect(name.className).toContain("line-clamp-2");
    const onCard = within(cards(chapter, 15)).getByText(LONG);
    expect(onCard.className).toContain("break-words");
    expect(onCard.className).not.toContain("line-clamp");
    expect(onCard.className).not.toContain("truncate");
  });
});
