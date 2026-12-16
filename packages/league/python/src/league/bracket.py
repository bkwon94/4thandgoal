"""
The playoff brackets of a league: each round with its byes and its games, the team that goes on from each game, and the
final places. GLOSSARY.md, "Winners bracket", "Toilet bowl", "Place game", "Final places".

The scores of each week decide each game, so a build needs no result from the provider. The provider pairs every
roster in a playoff week and corrects those pairs at an unknown time, so the games come from the brackets only.
The losers bracket is a toilet bowl: the lower score goes on, toward last place.
"""
import logging

from league.league_settings import LeagueSettings
from league.models import (
    LOSERS_GAME_OFFSET,
    BracketGame,
    BracketMatch,
    BracketRound,
    Brackets,
    FeeOwed,
    History,
    Kind,
    Matchup,
    Week,
)
from league.numbers import ordinal

log = logging.getLogger(__name__)


def bracket_rounds(
    slots: list[BracketMatch], kind: Kind, *, seeds: dict[int, int], scores: dict[int, dict[int, float]],
    first_week: int, reseed: bool,
) -> list[BracketRound]:
    """The rounds of one bracket. `seeds` is the seed of each roster, and `scores` the score of each roster by week.
    A week with no scores has no result yet. With `reseed`, round 2 pairs the best seed left with the worst seed left."""
    first_round = {t for s in slots if s.round == 1 for t in (s.t1, s.t2) if t is not None}
    byes = sorted(
        {t for s in slots if s.round == 2 and s.place is None
         for t, source in ((s.t1, s.t1_from), (s.t2, s.t2_from)) if t is not None and source is None} - first_round,
        key=seeds.__getitem__)
    found: dict[int, BracketGame] = {}
    rounds = []
    for number in sorted({s.round for s in slots}):
        week = first_week + number - 1
        this = sorted((s for s in slots if s.round == number), key=lambda s: s.match)
        pairs = _new_pairs(this, found, byes, seeds) if reseed and number == 2 else {}
        games = []
        for s in this:
            t1, t2 = pairs.get(s.match) or (_team(s.t1, s.t1_from, found), _team(s.t2, s.t2_from, found))
            game = _result(BracketGame(kind=kind, round=number, week=week, match=s.match, place=s.place, t1=t1, t2=t2),
                           s.goes_on, seeds, scores.get(week))
            found[s.match] = game
            games.append(game)
        rounds.append(BracketRound(kind=kind, round=number, week=week, byes=byes if number == 1 else [], games=games))
    return rounds


def _team(given: int | None, source: tuple[str, int] | None, found: dict[int, BracketGame]) -> int | None:
    """The team of a slot: the one its earlier game sends, or None before that game has a result. A finished season
    of the provider names each team of each round, so a build of an earlier week must not read them."""
    if source is None:
        return given
    outcome, match = source
    game = found.get(match)
    if game is None or game.goes_on is None:
        return None
    return game.goes_on if outcome == "w" else game.other


def _new_pairs(
    slots: list[BracketMatch], found: dict[int, BracketGame], byes: list[int], seeds: dict[int, int],
) -> dict[int, tuple[int, int]]:
    """The pairs of round 2, once each game of round 1 has a result. The teams that go on and the byes make the games
    that send a team on, and the other teams of round 1 make the place games. A slot with a team that the provider set
    keeps the pair of that team."""
    first = [g for g in found.values() if g.round == 1]
    if not first or any(g.goes_on is None for g in first):
        return {}
    out = {}
    for place_game, teams in ((False, [*byes, *(g.goes_on for g in first)]), (True, [g.other for g in first])):
        remaining = _extremes(teams, seeds)
        chosen = [s for s in slots if (s.place is not None) == place_game]
        for s in sorted(chosen, key=lambda s: (s.t1 is None and s.t2 is None, s.match)):
            pair = next((p for p in remaining if s.t1 in p or s.t2 in p), remaining[0])
            remaining.remove(pair)
            out[s.match] = pair
    return out


def _extremes(teams: list, seeds: dict[int, int]) -> list[tuple[int, int]]:
    """The best seed with the worst seed, then the next two, and so on."""
    ordered = sorted(teams, key=seeds.__getitem__)
    return [(ordered[i], ordered[-1 - i]) for i in range(len(ordered) // 2)]


def _result(game: BracketGame, given: int | None, seeds: dict[int, int],
            scores: dict[int, float] | None) -> BracketGame:
    """The game with its scores and the team that goes on. A result that the provider set wins over the scores."""
    t1, t2 = game.t1, game.t2
    if t1 is None or t2 is None or scores is None or t1 not in scores or t2 not in scores:
        return game
    score1, score2 = scores[t1], scores[t2]
    by_scores = _goes_on(game.kind, t1, t2, score1, score2, seeds)
    if given in (t1, t2):
        if by_scores is not None and by_scores != given:
            log.warning("%s bracket game %d of week %d: the scores send %d on, and Sleeper sends %d on",
                        game.kind, game.match, game.week, by_scores, given)
        return game.model_copy(update={"score1": score1, "score2": score2, "goes_on": given, "source": "provider"})
    return game.model_copy(update={"score1": score1, "score2": score2, "goes_on": by_scores,
                                   "source": "scores" if by_scores is not None else "waits"})


def _goes_on(kind: Kind, t1: int, t2: int, score1: float, score2: float, seeds: dict[int, int]) -> int | None:
    """The higher score goes on in the winners bracket, and a tie goes to the higher seed. The lower score goes on in
    the toilet bowl, and a tie waits for the provider."""
    if score1 == score2:
        return None if kind == "losers" else min((t1, t2), key=seeds.__getitem__)
    high, low = (t1, t2) if score1 > score2 else (t2, t1)
    return low if kind == "losers" else high


def playoff_week(
    week: Week, history: History | None, seeds: dict[int, int], settings: LeagueSettings,
) -> tuple[Week, History | None, Brackets]:
    """Both brackets through `week`, the week with the games of its round, and the history with the games and the
    results of each bracket week through `week`. A roster with a bye has no game."""
    first = settings.last_regular_week + 1
    scores = {n: history.weeks[n].scores for n in range(first, week.week)
              if history is not None and n in history.weeks}
    scores[week.week] = {rid: side.points for rid, side in week.sides.items()}
    brackets = Brackets(**{
        kind: bracket_rounds(slots, kind, seeds=seeds, scores=scores, first_week=first, reseed=settings.reseed)
        for kind, slots in (("winners", week.winners_bracket), ("losers", week.losers_bracket))
    })
    games = [
        Matchup(matchup_id=g.id, a=week.sides[min(g.t1, g.t2)], b=week.sides[max(g.t1, g.t2)])
        for g in sorted(brackets.games(week.week), key=lambda g: g.id) if g.t1 is not None and g.t2 is not None
    ]
    played = week.model_copy(update={"matchups": games})
    if history is None:
        return played, None, brackets
    weeks = dict(history.weeks)
    for n in range(first, week.week + 1):
        if n in weeks:
            pairs = sorted((min(g.t1, g.t2), max(g.t1, g.t2)) for g in brackets.games(n)
                           if g.t1 is not None and g.t2 is not None)
            weeks[n] = weeks[n].model_copy(update={"pairs": pairs})
    results = {n: brackets.results(n) for n in range(first, week.week + 1)}
    return played, history.model_copy(update={"weeks": weeks, "bracket_results": results}), brackets


def fees_owed(brackets: Brackets, week: int, team_count: int, last_place: int, second_last_place: int) -> list[FeeOwed]:
    """The fees owed after `week`. Both teams of the toilet bowl final owe at least the smaller fee once the final is
    set, and its result gives the larger fee to the team that goes on toward last place."""
    final = next((g for r in brackets.losers for g in r.games if g.place == 1), None)
    if final is None or final.t1 is None or final.t2 is None or final.week > week + 1:
        return []
    if final.week <= week and final.goes_on is not None and final.other is not None:
        return [FeeOwed(roster_id=final.goes_on, amount=last_place, final=True),
                FeeOwed(roster_id=final.other, amount=second_last_place, final=True)]
    return [FeeOwed(roster_id=rid, amount=second_last_place, final=False) for rid in sorted((final.t1, final.t2))]


# The name of each bracket for a reader.
BRACKET_NAMES: dict[Kind, str] = {"winners": "winners bracket", "losers": "toilet bowl"}


def game_name(kind: Kind, round_: int, place: int | None, final_round: int, teams: int) -> str:
    """The name of a bracket game for a reader, such as "the semifinal" or "the last place game". `final_round` is the
    round of the final of the winners bracket. The final of the toilet bowl decides last place."""
    if kind == "losers":
        if place == 1:
            return "the last place game"
        if place is not None:
            return f"the game for {ordinal(teams - place)} place"
        return f"round {round_} of the toilet bowl"
    if place == 1:
        return "the final"
    if place is not None:
        return f"the game for {ordinal(place)} place"
    if round_ == final_round - 1:
        return "the semifinal"
    return f"round {round_} of the winners bracket"


def next_game_waits(brackets: Brackets, week: int, rid: int) -> bool:
    """True when the team has a game after `week` that is not set yet: its game of next week lacks a side, or its game
    of `week` waits for a result and sends both teams on. A place game sends no team on."""
    later = brackets.games(week + 1)
    if any(rid in (g.t1, g.t2) and None in (g.t1, g.t2) for g in later):
        return True
    return bool(later) and any(rid in (g.t1, g.t2) and g.place is None and g.source == "waits"
                               for g in brackets.games(week))


def page_brackets(bracket: dict) -> Brackets:
    """The brackets of the `bracket` key of a page.json of a playoff week."""
    def side(game: dict, key: str) -> int | None:
        return game[key]["team"]["roster_id"] if game[key] is not None else None

    def game(kind: Kind, g: dict) -> BracketGame:
        return BracketGame(kind=kind, round=g["round"], week=g["week"],
                           match=g["id"] - (LOSERS_GAME_OFFSET if kind == "losers" else 0), place=g["place"],
                           t1=side(g, "a"), t2=side(g, "b"), goes_on=g["goes_on"], source=g["source"])

    return Brackets(**{kind: [BracketRound(kind=kind, round=r["round"], week=r["week"],
                                           byes=[b["team"]["roster_id"] for b in r["byes"]],
                                           games=[game(kind, g) for g in r["games"]]) for r in bracket[kind]]
                       for kind in ("winners", "losers")})
