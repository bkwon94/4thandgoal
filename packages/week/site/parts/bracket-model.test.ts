/**
 * Tests for the view of a bracket. They read the golden playoff weeks of the cpc 2025 fixture, so each label and each
 * state comes from a real bracket.
 */
import { describe, expect, it } from "bun:test";
import { playoff15, playoff16, playoff17 } from "../fixtures/week-page";
import type { BracketGame, WeekPage } from "../schema/week-types";
import {
  feeOf,
  feeText,
  gameName,
  inTree,
  outcomeOf,
  outcomeText,
  pendingName,
  placeGames,
  pairKey,
  playoffRound,
  roundName,
  score,
  treeRounds,
  weekByes,
  weekGameNames,
  weekGames,
} from "./bracket-model";

const bracket = (page: WeekPage) => page.bracket!;
const game = (page: WeekPage, id: number): BracketGame =>
  [...bracket(page).winners, ...bracket(page).losers]
    .flatMap((round) => round.games)
    .find((each) => each.id === id)!;
const sideOf = (each: BracketGame, name: string) =>
  [each.a, each.b].find((side) => side?.team.name === name)!;
const TEAMS = 12;

describe("the names of the rounds and the games", () => {
  it("names the rounds of each bracket from the end", () => {
    const { winners, losers } = bracket(playoff15);
    expect(winners.map(({ round }) => roundName("winners", round, winners))).toEqual([
      "Round 1",
      "Semifinals",
      "Final",
    ]);
    expect(losers.map(({ round }) => roundName("losers", round, losers))).toEqual([
      "Round 1",
      "Round 2",
      "Last place",
    ]);
  });

  it("names each game by its round or by the places it decides", () => {
    const { winners, losers } = bracket(playoff17);
    const names = (kind: "winners" | "losers", rounds = kind === "winners" ? winners : losers) =>
      rounds.flatMap((round) => round.games).map((each) => gameName(kind, each, rounds, TEAMS));
    expect(names("winners")).toEqual([
      "Round 1",
      "Round 1",
      "Semifinal",
      "Semifinal",
      "5th place",
      "Final",
      "3rd place",
    ]);
    expect(names("losers")).toEqual([
      "Round 1",
      "Round 1",
      "Round 2",
      "Round 2",
      "7th place",
      "Last place game",
      "9th place",
    ]);
  });

  it("names the round of the week for the week list", () => {
    expect([playoff15, playoff16, playoff17].map(playoffRound)).toEqual([
      "Round 1",
      "Semifinals",
      "Final",
    ]);
  });

  it("names no round for a regular week", () => {
    expect(playoffRound({ ...playoff15, bracket: undefined })).toBeNull();
  });
});

describe("the names of the games of next week", () => {
  it("names each game of week 16 by its bracket, so the semifinal and the toilet bowl differ", () => {
    const names = weekGameNames(bracket(playoff15), 16, TEAMS);
    expect(names).toEqual({
      [pairKey(1, 4)]: "Semifinal",
      [pairKey(2, 8)]: "Semifinal",
      [pairKey(10, 12)]: "5th place",
      [pairKey(7, 5)]: "Toilet bowl, round 2",
      [pairKey(3, 11)]: "Toilet bowl, round 2",
      [pairKey(9, 6)]: "7th place",
    });
  });

  it("names the final, the 3rd place game, and the last place game of week 17", () => {
    const names = weekGameNames(bracket(playoff16), 17, TEAMS);
    expect(names[pairKey(1, 8)]).toBe("Final");
    expect(names[pairKey(2, 4)]).toBe("3rd place");
    expect(names[pairKey(3, 7)]).toBe("Last place game");
    expect(names[pairKey(5, 11)]).toBe("9th place");
  });
});

describe("the tree and the place games", () => {
  it("keeps the main path in the tree and the other place games under it", () => {
    const { winners } = bracket(playoff17);
    expect(treeRounds(winners).map((round) => round.games.map((each) => each.id))).toEqual([
      [1, 2],
      [3, 4],
      [6],
    ]);
    expect(placeGames(winners).map((each) => each.id)).toEqual([5, 7]);
    expect(inTree(game(playoff17, 6))).toBe(true);
    expect(inTree(game(playoff17, 7))).toBe(false);
  });

  it("gives the games and the byes of the page week", () => {
    const { winners, losers } = bracket(playoff15);
    expect(weekGames(winners, 15).map((each) => each.id)).toEqual([1, 2]);
    expect(weekGames(losers, 16).map((each) => each.id)).toEqual([103, 104, 105]);
    expect(weekByes(winners, 15).map(({ team }) => team.name)).toEqual([
      "Pukachu",
      "To Infinity and Bijan",
    ]);
    expect(weekByes(winners, 16)).toEqual([]);
  });

  it("names the team that a later game waits for", () => {
    const { winners, losers } = bracket(playoff15);
    expect(pendingName("winners", game(playoff15, 6), winners)).toBe("Winner of a semifinal");
    expect(pendingName("winners", game(playoff15, 7), winners)).toBe("Loser of a semifinal");
    expect(pendingName("losers", game(playoff15, 106), losers)).toBe("Low score of round 2");
    expect(pendingName("losers", game(playoff15, 107), losers)).toBe("High score of round 2");
  });
});

describe("the outcome of a side", () => {
  it("marks the low score of a toilet bowl game as one step closer to last, and the high score as safe", () => {
    const each = game(playoff15, 101);
    const woody = outcomeOf("losers", each, sideOf(each, "Woody's World"), TEAMS);
    const dan = outcomeOf("losers", each, sideOf(each, "Lieutenant Dan's Legs"), TEAMS);
    expect(outcomeText(woody, TEAMS)).toBe("Safe");
    expect(outcomeText(dan, TEAMS)).toBe("One step closer to last");
  });

  it("sends the high score of a winners game on", () => {
    const each = game(playoff15, 2);
    expect(
      outcomeText(outcomeOf("winners", each, sideOf(each, "Tet2 Holiday"), TEAMS), TEAMS),
    ).toBe("Goes on");
    expect(outcomeText(outcomeOf("winners", each, sideOf(each, "Lil Fridge"), TEAMS), TEAMS)).toBe(
      "Out of the title race",
    );
  });

  it("gives the place that a place game decides", () => {
    const final = game(playoff17, 6);
    const last = game(playoff17, 106);
    const seventh = game(playoff17, 105);
    const text = (kind: "winners" | "losers", each: BracketGame, name: string) =>
      outcomeText(outcomeOf(kind, each, sideOf(each, name), TEAMS), TEAMS);
    expect(text("winners", final, "Tet2 Holiday")).toBe("Champion");
    expect(text("winners", final, "Pukachu")).toBe("Finishes 2nd");
    expect(text("losers", last, "toot toot")).toBe("Last place");
    expect(text("losers", last, "Hooked on BoNix")).toBe("Finishes 11th");
    expect(text("losers", seventh, "Woody's World")).toBe("Finishes 7th");
    expect(text("losers", seventh, "Super Lamario Bros")).toBe("Finishes 8th");
  });

  it("gives no outcome to a game with no result yet", () => {
    const each = game(playoff15, 103);
    expect(outcomeOf("losers", each, each.a!, TEAMS)).toBeNull();
  });

  it("says that a tie of the toilet bowl waits for Sleeper", () => {
    const each: BracketGame = { ...game(playoff16, 103), goes_on: null, source: "waits" };
    expect(outcomeText(outcomeOf("losers", each, each.a!, TEAMS), TEAMS)).toBe("Waits for Sleeper");
  });
});

describe("the fees", () => {
  it("says that a team of the last place game owes at least the smaller fee", () => {
    const owed = feeOf(playoff16.fees, 3)!;
    expect(feeText(owed)).toBe("Owes at least $25");
    expect(feeOf(playoff16.fees, 9)).toBeNull();
  });

  it("says the fee that each of the last two places pays at the end", () => {
    expect(feeText(feeOf(playoff17.fees, 3)!)).toBe("Pays $50");
    expect(feeText(feeOf(playoff17.fees, 7)!)).toBe("Pays $25");
  });

  it("gives no fee to a client with no fees", () => {
    expect(feeOf(undefined, 3)).toBeNull();
  });
});

describe("score", () => {
  it("writes two decimals, as a scoreboard does", () => {
    expect(score(115.8)).toBe("115.80");
    expect(score(70)).toBe("70.00");
  });
});
