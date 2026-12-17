import { ordinal } from "@cpc/design/format/format";
import type { BracketGame, BracketRound, Fees, Team, WeekPage } from "../schema/week-types";

export type BracketKind = "winners" | "losers";

export type BracketSide = NonNullable<BracketGame["a"]>;

export type Outcome =
  | { kind: "on" }
  | { kind: "out" }
  | { kind: "safe" }
  | { kind: "closer" }
  | { kind: "place"; place: number }
  | { kind: "waits" };

export type Owed = Fees["owed"][number];

export const score = (value: number) => value.toFixed(2);

const lastRound = (rounds: BracketRound[]) => rounds.at(-1)?.round ?? 0;

const isSemifinal = (kind: BracketKind, round: number, rounds: BracketRound[]) =>
  kind === "winners" && round === lastRound(rounds) - 1 && round > 1;

export function roundName(kind: BracketKind, round: number, rounds: BracketRound[]): string {
  if (round === lastRound(rounds)) return kind === "winners" ? "Final" : "Last place";
  if (isSemifinal(kind, round, rounds)) return "Semifinals";
  return `Round ${round}`;
}

function placesOf(kind: BracketKind, place: number, teams: number): [number, number] {
  return kind === "winners" ? [place, place + 1] : [teams - place, teams + 1 - place];
}

export function gameName(
  kind: BracketKind,
  game: BracketGame,
  rounds: BracketRound[],
  teams: number,
): string {
  if (game.place === null)
    return isSemifinal(kind, game.round, rounds) ? "Semifinal" : `Round ${game.round}`;
  if (game.place === 1) return kind === "winners" ? "Final" : "Last place game";
  return `${ordinal(placesOf(kind, game.place, teams)[0])} place`;
}

export const inTree = (game: BracketGame) => game.place === null || game.place === 1;

export function treeRounds(rounds: BracketRound[]): BracketRound[] {
  return rounds.map((round) => ({ ...round, games: round.games.filter(inTree) }));
}

export function placeGames(rounds: BracketRound[]): BracketGame[] {
  return rounds.flatMap((round) => round.games.filter((game) => !inTree(game)));
}

export function weekGames(rounds: BracketRound[], week: number): BracketGame[] {
  const games = rounds.flatMap((round) => round.games).filter((game) => game.week === week);
  return [...games.filter(inTree), ...games.filter((game) => !inTree(game))];
}

export function weekByes(rounds: BracketRound[], week: number): { team: Team; seed: number }[] {
  return rounds.filter((round) => round.week === week).flatMap((round) => round.byes);
}

export function pendingName(kind: BracketKind, game: BracketGame, rounds: BracketRound[]): string {
  const before = game.round - 1;
  const from = isSemifinal(kind, before, rounds) ? "a semifinal" : `round ${before}`;
  const main = game.place === null || game.place === 1;
  if (kind === "winners") return `${main ? "Winner" : "Loser"} of ${from}`;
  return `${main ? "Low" : "High"} score of ${from}`;
}

export function outcomeOf(
  kind: BracketKind,
  game: BracketGame,
  side: BracketSide,
  teams: number,
): Outcome | null {
  if (game.source === "waits") return { kind: "waits" };
  if (game.goes_on === null) return null;
  const goesOn = side.team.roster_id === game.goes_on;
  if (game.place !== null) {
    const [better, worse] = placesOf(kind, game.place, teams);
    const high = kind === "winners" ? goesOn : !goesOn;
    return { kind: "place", place: high ? better : worse };
  }
  if (kind === "winners") return { kind: goesOn ? "on" : "out" };
  return { kind: goesOn ? "closer" : "safe" };
}

export function outcomeText(outcome: Outcome | null, teams: number): string | null {
  if (outcome === null) return null;
  switch (outcome.kind) {
    case "on":
      return "Goes on";
    case "out":
      return "Out of the title race";
    case "safe":
      return "Safe";
    case "closer":
      return "One step closer to last";
    case "waits":
      return "Waits for Sleeper";
    case "place":
      if (outcome.place === 1) return "Champion";
      if (outcome.place === teams) return "Last place";
      return `Finishes ${ordinal(outcome.place)}`;
  }
}

export function feeOf(fees: Fees | undefined, rosterId: number): Owed | null {
  return fees?.owed.find((owed) => owed.team.roster_id === rosterId) ?? null;
}

export const feeText = (owed: Owed) =>
  owed.final ? `Pays $${owed.amount}` : `Owes at least $${owed.amount}`;

export function weekGameNames(
  bracket: { winners: BracketRound[]; losers: BracketRound[] },
  week: number,
  teams: number,
): Record<string, string> {
  const names: Record<string, string> = {};
  for (const kind of ["winners", "losers"] as const)
    for (const game of weekGames(bracket[kind], week)) {
      if (game.a === null || game.b === null) continue;
      const name = gameName(kind, game, bracket[kind], teams);
      const label =
        kind === "losers" && game.place === null ? `Toilet bowl, ${name.toLowerCase()}` : name;
      names[pairKey(game.a.team.roster_id, game.b.team.roster_id)] = label;
    }
  return names;
}

export const pairKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

export function playoffRound(page: Pick<WeekPage, "week" | "bracket">): string | null {
  const winners = page.bracket?.winners ?? [];
  const round = winners.find((each) => each.week === page.week);
  return round === undefined ? null : roundName("winners", round.round, winners);
}
