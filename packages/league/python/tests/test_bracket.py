"""
Tests of both playoff brackets on the saved brackets and scores of 7 finished Sleeper leagues that make new pairs after
round 1. Each fixture holds roster ids only. The seeds come from the records of the regular season.
"""
import json
import logging
from pathlib import Path

import pytest

from league.bracket import Brackets, Kind, bracket_rounds
from league.models import BracketMatch

FIXTURES = Path(__file__).parent / "fixtures" / "brackets"
LEAGUES = sorted(FIXTURES.glob("league-*.json"))
TEAMS = 12


def _slots(raw: list[dict], *, results: bool) -> list[BracketMatch]:
    """The slots of a bracket. Without `results`, each slot is as Sleeper shows it before round 1: no result, and in a
    later round only the bye team of round 2."""
    first_round = {t for g in raw if g["r"] == 1 for t in (g["t1"], g["t2"])}
    out = []
    for g in raw:
        keep = results or g["r"] == 1
        bye = g["r"] == 2 and "p" not in g
        out.append(BracketMatch(
            round=g["r"], match=g["m"], place=g.get("p"),
            t1=g.get("t1") if keep or (bye and "t1_from" not in g and g.get("t1") not in first_round) else None,
            t2=g.get("t2") if keep or (bye and "t2_from" not in g and g.get("t2") not in first_round) else None,
            goes_on=g.get("w") if results else None,
            t1_from=next(iter(g["t1_from"].items())) if "t1_from" in g else None,
            t2_from=next(iter(g["t2_from"].items())) if "t2_from" in g else None,
        ))
    return out


def _brackets(league: dict, *, results: bool, reseed: bool = True) -> Brackets:
    seeds = {int(k): v for k, v in league["seeds"].items()}
    scores = {int(w): {int(k): v for k, v in rows.items()} for w, rows in league["scores"].items()}
    return Brackets(**{
        kind: bracket_rounds(_slots(league[kind], results=results), kind, seeds=seeds, scores=scores,
                             first_week=league["first_week"], reseed=reseed)
        for kind in ("winners", "losers")
    })


def _sleeper_places(league: dict) -> dict[int, int]:
    """The final places from the results that Sleeper set on each place game."""
    out = {}
    for g in league["winners"]:
        if "p" in g:
            out[g["w"]], out[g["l"]] = g["p"], g["p"] + 1
    for g in league["losers"]:
        if "p" in g:
            out[g["w"]], out[g["l"]] = TEAMS + 1 - g["p"], TEAMS - g["p"]
    return out


def test_seven_leagues_with_new_pairs_are_saved():
    assert len(LEAGUES) == 7


@pytest.mark.parametrize("path", LEAGUES, ids=lambda p: p.stem)
def test_the_scores_alone_give_each_game_and_each_team_that_goes_on_as_sleeper_does(path):
    league = json.loads(path.read_text())
    brackets = _brackets(league, results=False)
    for kind in ("winners", "losers"):
        sleeper = {g["m"]: g for g in league[kind]}
        for game in (g for r in getattr(brackets, kind) for g in r.games):
            truth = sleeper[game.match]
            assert {game.t1, game.t2} == {truth["t1"], truth["t2"]}, (kind, game.match)
            assert (game.goes_on, game.source) == (truth["w"], "scores"), (kind, game.match)


@pytest.mark.parametrize("path", LEAGUES, ids=lambda p: p.stem)
def test_the_scores_alone_give_the_final_places_of_sleeper(path):
    league = json.loads(path.read_text())
    places = _brackets(league, results=False).places(TEAMS)
    assert places == _sleeper_places(league)
    assert sorted(places.values()) == list(range(1, TEAMS + 1))


def test_round_1_has_the_byes_and_no_result_before_its_week_is_played():
    league = json.loads(LEAGUES[0].read_text())
    league["scores"] = {}
    brackets = _brackets(league, results=False)
    seeds = {int(k): v for k, v in league["seeds"].items()}
    assert sorted(seeds[t] for t in brackets.winners[0].byes) == [1, 2]
    assert sorted(seeds[t] for t in brackets.losers[0].byes) == [11, 12]
    assert all(g.source == "open" and g.goes_on is None for g in brackets.games(15))
    round_2 = [(g.t1, g.t2) for g in brackets.games(16) if g.place is None]
    assert sorted(t for pair in round_2 for t in pair if t is not None) == sorted(
        brackets.winners[0].byes + brackets.losers[0].byes)
    assert sum(t is None for pair in round_2 for t in pair) == 4


def _two_team_round(kind: Kind, scores: dict[int, float], *, goes_on: int | None = None):
    slot = BracketMatch(round=1, match=1, t1=1, t2=2, goes_on=goes_on)
    return bracket_rounds([slot], kind, seeds={1: 3, 2: 6}, scores={15: scores}, first_week=15,
                          reseed=False)[0].games[0]


def test_a_tie_in_the_winners_bracket_goes_to_the_higher_seed():
    game = _two_team_round("winners", {1: 100.0, 2: 100.0})
    assert (game.goes_on, game.source) == (1, "scores")


def test_a_tie_in_the_toilet_bowl_waits_for_sleeper():
    game = _two_team_round("losers", {1: 100.0, 2: 100.0})
    assert (game.goes_on, game.other, game.source) == (None, None, "waits")


def test_the_lower_score_goes_on_in_the_toilet_bowl():
    game = _two_team_round("losers", {1: 90.0, 2: 120.0})
    assert (game.goes_on, game.other) == (1, 2)


def test_a_result_that_sleeper_set_wins_over_the_scores_and_the_difference_is_logged(caplog):
    with caplog.at_level(logging.WARNING, logger="league.bracket"):
        game = _two_team_round("winners", {1: 90.0, 2: 120.0}, goes_on=1)
    assert (game.goes_on, game.source) == (1, "provider")
    assert "the scores send 2 on, and Sleeper sends 1 on" in caplog.text


def test_a_result_that_sleeper_set_and_the_scores_agree_logs_nothing(caplog):
    with caplog.at_level(logging.WARNING, logger="league.bracket"):
        game = _two_team_round("winners", {1: 120.0, 2: 90.0}, goes_on=1)
    assert (game.goes_on, game.source) == (1, "provider")
    assert caplog.text == ""
