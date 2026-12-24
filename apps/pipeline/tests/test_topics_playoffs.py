"""
Tests of the league Answers of the front door in the playoff weeks, on the weeks 14 to 17 of the finished CPC season
2025 of the fixture playoffs-2025. The teams of the tests: Pukachu (1) has a bye in week 15, toot toot (3) and Hooked
on BoNix (7) meet in the last place game, Tet2 Holiday (8) wins the title, and TOP HEAVY (10) loses in round 1.
"""
import json

import playoffs
import pytest
from cpc import ROOT
from test_topics import LEAGUE_TOPICS

from cornerstone.topics import team_answers
from league.client import Client
from league.numbers import ordinal
from league.paths import build_dir

SEASON = 2025
PUKACHU, TOOT_TOOT, MR_STEINFELD, HOOKED_ON_BONIX, TET2_HOLIDAY, TOP_HEAVY = 1, 3, 4, 7, 8, 10


@pytest.fixture(scope="module")
def built(tmp_path_factory) -> Client:
    folder = tmp_path_factory.mktemp("topics-playoffs")
    client = playoffs.fixture_client(folder, folder / "nfl", ROOT / "clients" / "cpc")
    playoffs.build_weeks(client, 17)
    return client


def _week_file(client: Client, week: int, name: str) -> dict:
    return json.loads((build_dir(client.folder) / str(SEASON) / f"week-{week:02d}" / name).read_text())


def _answer(client: Client, week: int, rid: int, topic: str) -> dict | None:
    answers = _week_file(client, week, "topics.json")["teams"][str(rid)]
    return next((answer for answer in answers if answer["topic"] == topic), None)


def _words(answer: dict) -> str:
    return " ".join([answer["fact"], *answer["text"], *(f"{s['label']} {s['value']}" for s in answer["stats"])])


@pytest.mark.parametrize("week", playoffs.PLAYOFF_WEEKS)
def test_only_a_team_with_no_game_lacks_a_league_topic_and_only_the_two_of_its_game(built, week):
    page = _week_file(built, week, "page.json")
    played = {str(side["team"]["roster_id"]) for game in page["matchups"] for side in game["sides"]}
    missing = {rid: LEAGUE_TOPICS - {answer["topic"] for answer in answers}
               for rid, answers in _week_file(built, week, "topics.json")["teams"].items()}
    assert missing == {rid: set() if rid in played else {"week_recap", "last_matchup"} for rid in page["teams"]}


@pytest.mark.parametrize("week", playoffs.PLAYOFF_WEEKS)
def test_each_team_has_a_playoffs_answer_with_no_odds_in_each_playoff_week(built, week):
    for rid in range(1, 13):
        answer = _answer(built, week, rid, "playoff_race")
        assert answer is not None
        assert answer["block"] is None
        assert "odds" not in _words(answer).lower()


def test_a_bye_team_has_its_seed_and_its_semifinal_of_next_week(built):
    text = _words(_answer(built, 15, PUKACHU, "playoff_race"))
    assert "Pukachu has the 1 seed in the winners bracket." in text
    assert "It had a bye in week 15." in text
    assert "It plays Mr. Steinfeld & Sons in the semifinal of week 16." in text


def test_a_winner_plays_its_next_game_and_a_loser_of_round_1_plays_for_5th_place(built):
    assert "It plays Pukachu in the semifinal of week 16." in _words(_answer(built, 15, MR_STEINFELD, "playoff_race"))
    assert "It plays Lil Fridge in the game for 5th place of week 16." in _words(
        _answer(built, 15, TOP_HEAVY, "playoff_race"))


def test_a_toilet_bowl_team_plays_the_last_place_game_and_owes_at_least_the_smaller_fee(built):
    text = _words(_answer(built, 16, TOOT_TOOT, "playoff_race"))
    assert "toot toot has the 11 seed in the toilet bowl." in text
    assert "It plays Hooked on BoNix in the last place game of week 17." in text
    assert "It owes at least $25." in text


def test_week_17_gives_the_final_place_and_the_fee_paid(built):
    assert "It won the title." in _words(_answer(built, 17, TET2_HOLIDAY, "playoff_race"))
    last = _words(_answer(built, 17, TOOT_TOOT, "playoff_race"))
    assert "It finished 12th." in last and "It pays $50." in last
    assert "It finished 11th." in _words(_answer(built, 17, HOOKED_ON_BONIX, "playoff_race"))


def test_a_team_with_a_set_place_after_week_16_has_its_place_and_no_next_game(built):
    playoffs_text = _words(_answer(built, 16, TOP_HEAVY, "playoff_race"))
    assert "It finished 5th." in playoffs_text
    nxt = _answer(built, 16, TOP_HEAVY, "next_matchup")
    assert nxt["fact"] == "No game in week 17"
    assert nxt["text"] == ["TOP HEAVY has no game in week 17."]


def test_the_next_matchup_after_the_final_says_the_season_is_over(built):
    nxt = _answer(built, 17, PUKACHU, "next_matchup")
    assert nxt["fact"] == "The season is over"
    assert nxt["text"] == ["The season is over, so Pukachu has no next game."]


def test_the_week_recap_compares_only_the_teams_that_played_with_no_median(built):
    recap = _answer(built, 15, TOP_HEAVY, "week_recap")
    assert recap["fact"] == "You scored 69.26, 8th of 8"
    assert [s["label"] for s in recap["stats"]] == ["Your score", "Place"]
    assert recap["block"]["median"] is None
    assert len(recap["block"]["strip"]) == 8
    assert _answer(built, 15, PUKACHU, "week_recap") is None


@pytest.mark.parametrize("week", [14, *playoffs.PLAYOFF_WEEKS])
def test_no_team_has_a_schedule_strip_after_the_last_regular_week(built, week):
    for rid in range(1, 13):
        season = _answer(built, week, rid, "your_season")
        assert season is None or season["block"] is None


@pytest.mark.parametrize("week", playoffs.PLAYOFF_WEEKS)
def test_a_client_with_no_fees_names_no_fee_in_any_answer(built, week):
    page = _week_file(built, week, "page.json")
    page.pop("fees")
    for rid in range(1, 13):
        for answer in team_answers(rid, page, None, None):
            assert "$" not in _words(answer.model_dump()) and "fee" not in _words(answer.model_dump()).lower()


@pytest.mark.parametrize("week", playoffs.PLAYOFF_WEEKS)
def test_power_rankings_gives_the_last_regular_week_at_the_end_of_the_regular_season(built, week):
    rankings = json.loads((build_dir(built.folder) / str(SEASON) / "rankings.json").read_text())
    assert max(w["week"] for w in rankings["weeks"]) == playoffs.FIRST_WEEK
    page = _week_file(built, week, "page.json")
    answers = {answer.topic: answer for answer in team_answers(PUKACHU, page, rankings, None)}
    ranked = next(w for w in rankings["weeks"] if w["week"] == playoffs.FIRST_WEEK)
    row = next(r for r in ranked["rows"] if r["roster_id"] == PUKACHU)
    answer = answers["power_rankings"]
    assert answer.fact == f"{ordinal(row['rank'])} at the end of the regular season"
    assert [s.label for s in answer.stats] == ["Rank", "Record"]
    assert answer.text[0] == "The ranking ends with the regular season."
    assert "this week" not in _words(answer.model_dump())
