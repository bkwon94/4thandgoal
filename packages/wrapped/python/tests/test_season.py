"""
Tests of the live read of one season: the back step of previous_league_id, the fetch of each scored week, and the
season of the saved Sleeper sample of cpc 2025. The fetch tests answer each Sleeper call from the sample.
"""
import json

import httpx
import pytest

from league.provider.raw import RawSeason
from league.provider.sleeper import fetch_season, season_league_id
from wrapped.season import Season, season_of

CPC_2026 = "1386167364424318976"
CPC_2025 = "1221493709036584960"


def _league(sample: RawSeason, **update) -> dict:
    return {**json.loads(sample.league.model_dump_json()), **update}


def _leagues(sample: RawSeason) -> httpx.MockTransport:
    leagues = {CPC_2026: _league(sample, league_id=CPC_2026, season="2026", previous_league_id=CPC_2025),
               CPC_2025: _league(sample, previous_league_id="0")}

    def answer(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=leagues[request.url.path.rsplit("/", 1)[-1]])

    return httpx.MockTransport(answer)


def test_the_league_id_of_a_past_season_steps_back_through_previous_league_id(sample):
    assert season_league_id(CPC_2026, 2025, _leagues(sample)) == CPC_2025
    assert season_league_id(CPC_2026, 2026, _leagues(sample)) == CPC_2026


def test_a_season_before_the_chain_names_the_season(sample):
    with pytest.raises(ValueError, match="No league of season 2024"):
        season_league_id(CPC_2026, 2024, _leagues(sample))


def _sleeper(sample: RawSeason, last_scored: int, asked: list[str]) -> httpx.MockTransport:
    league = _league(sample)
    league["settings"]["last_scored_leg"] = last_scored
    draft = json.loads(sample.draft.model_dump_json())
    picks = draft.pop("picks")
    draft_id = league["draft_id"]
    answers = {
        f"/v1/league/{CPC_2025}": league,
        f"/v1/league/{CPC_2025}/users": json.loads(json.dumps([u.model_dump(mode="json") for u in sample.users])),
        f"/v1/league/{CPC_2025}/rosters": [r.model_dump(mode="json") for r in sample.rosters],
        f"/v1/draft/{draft_id}": draft,
        f"/v1/draft/{draft_id}/picks": picks,
        f"/v1/league/{CPC_2025}/winners_bracket": [m.model_dump(mode="json") for m in sample.winners_bracket],
        f"/v1/league/{CPC_2025}/losers_bracket": [m.model_dump(mode="json") for m in sample.losers_bracket],
        "/v1/players/nfl": sample.players,
    }
    for number, week in sample.weeks.items():
        answers[f"/v1/league/{CPC_2025}/matchups/{number}"] = week.file_json("matchups")
        answers[f"/v1/league/{CPC_2025}/transactions/{number}"] = week.file_json("transactions")
        answers[f"/stats/nfl/2025/{number}"] = week.file_json("stats")
        answers[f"/projections/nfl/2025/{number}"] = week.file_json("projections")

    def answer(request: httpx.Request) -> httpx.Response:
        asked.append(request.url.path)
        return httpx.Response(200, json=answers[request.url.path])

    return httpx.MockTransport(answer)


def test_the_fetch_of_a_finished_season_reads_each_week_of_the_fantasy_season(sample, tmp_path):
    asked: list[str] = []
    raw = fetch_season(CPC_2025, tmp_path / "players.json", _sleeper(sample, 17, asked))
    assert sorted(raw.weeks) == list(range(1, 18))
    assert raw.model_dump(mode="json") == sample.model_dump(mode="json")


def test_the_fetch_of_a_season_in_progress_stops_at_the_last_scored_week(sample, tmp_path):
    asked: list[str] = []
    raw = fetch_season(CPC_2025, tmp_path / "players.json", _sleeper(sample, 14, asked))
    assert sorted(raw.weeks) == list(range(1, 15))
    assert not [path for path in asked if path.endswith("/15")]


def test_the_sample_season_is_complete_with_17_weeks_and_12_teams(season: Season):
    assert (season.year, season.complete, season.last_week, season.last_regular_week) == (2025, True, 17, 14)
    assert len(season.teams) == 12
    assert season.teams[8].team == "Tet2 Holiday"
    assert season.teams[8].manager == "jkwak03"


def test_a_playoff_week_pairs_each_team_by_the_game_of_its_bracket(season: Season):
    assert season.history.weeks[17].pairs == [(1, 8), (2, 4), (3, 7), (5, 11)]
    assert season.history.weeks[15].pairs == [(4, 10), (5, 9), (6, 11), (8, 12)]


def test_the_seeds_follow_the_standings_of_the_regular_season(season: Season):
    assert [rid for rid, _ in sorted(season.seeds.items(), key=lambda kv: kv[1])][:6] == [1, 2, 8, 4, 10, 12]


def test_a_season_in_progress_has_no_playoff_result(sample):
    season = season_of(sample.model_copy(update={"weeks": {n: w for n, w in sample.weeks.items() if n <= 14}}))
    assert season.last_week == 14
    assert season.brackets.places(12) == {}
