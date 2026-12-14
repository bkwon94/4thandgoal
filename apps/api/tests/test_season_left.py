"""
Tests for the API after Sleeper leaves the current season, as in February: each route that reads a snapshot answers from
the last saved week of the current season, and the start-up refresh and the warm step do nothing. The Sleeper fetch gives
the recorded week 6 data with the state of the next season.
"""
import dataclasses
import shutil

import pytest
import test_api
from fakes import FakeJev
from test_api import FETCHED, HEADERS, _here
from test_ask import _choice, _noul
from test_personal_topics import Writer, _api
from test_suggestions import Lifts, _publish_topics, _suggest

from cornerstone_api.fair_warm import WARM_SLUGS, FairWarmer
from league.paths import raw_dir
from league.provider.sleeper import load_raw

repo = test_api.repo
settings = test_api.settings
sources = test_api.sources

SEASON = 2026
NEXT_SEASON = "2027"
LIL_FRIDGE = 3


class NextSeason:
    """The Sleeper fetch after Sleeper moves to the next season. It records the league id of each fetch."""

    def __init__(self, recorded):
        self.recorded = recorded
        self.league_ids: list[str] = []

    def fetch(self, league_id: str):
        self.league_ids.append(league_id)
        raw = load_raw(self.recorded)
        state = raw.state.model_copy(update={"season": NEXT_SEASON, "display_week": 1})
        return raw.model_copy(update={"state": state}), FETCHED


@pytest.fixture
def sleeper(fixture_raw_dir):
    return NextSeason(fixture_raw_dir)


@pytest.fixture
def left(settings, sources, sleeper, fixture_raw_dir):
    """The sources of a client whose last saved week of the current season is week 6, with Sleeper in the next season."""
    shutil.copytree(fixture_raw_dir, raw_dir(settings.repo, SEASON, 6))
    return dataclasses.replace(_here(sources, settings), fetch_sleeper=sleeper.fetch)


def _only_the_current_league(sleeper: NextSeason, sources) -> bool:
    return set(sleeper.league_ids) <= {sources.client.league_id(SEASON)}


def test_the_teams_route_lists_the_teams_of_the_last_saved_week(settings, left, sleeper, fixture_raw_dir):
    api = _api(settings, left, FakeJev(), Writer())
    response = api.get("/clients/cpc/teams", params={"season": SEASON}, headers=HEADERS)
    assert response.status_code == 200
    saved = load_raw(fixture_raw_dir)
    assert len(response.json()["teams"]) == len(saved.rosters) == 12
    assert _only_the_current_league(sleeper, left)


def test_the_ask_route_answers(settings, left, sleeper):
    api = _api(settings, left, FakeJev(answer=_noul, choose=_choice), Writer())
    response = api.post("/clients/cpc/ask", json={"question": "highest scoring team this season",
                                                  "roster_id": LIL_FRIDGE, "week": 6}, headers=HEADERS)
    assert response.status_code == 200
    assert response.json()["route"] != "miss"
    assert _only_the_current_league(sleeper, left)


def test_the_suggestions_route_answers_from_the_last_saved_week(settings, left, sleeper):
    _publish_topics(settings)
    api = _api(settings, left, FakeJev(answer=Lifts().answer), Writer())
    response = _suggest(api)
    assert response.status_code == 200
    assert response.json()["picks"]
    assert _only_the_current_league(sleeper, left)


def test_the_snapshot_holds_the_last_saved_week_and_says_that_sleeper_left(left):
    snapshot = left.snapshot(SEASON)
    assert (snapshot.season, snapshot.week, snapshot.sleeper_left) == (SEASON, 6, True)


def test_the_start_up_refresh_does_nothing(left):
    # The nflverse and history fetches of the test sources raise, so a refresh that fetched would fail here.
    assert left.refresh_current_season() is None


def test_the_warm_step_asks_no_fair_question(settings, left):
    jev = FakeJev()
    api = _api(settings, left, jev, Writer())
    served = api.app.state.served[WARM_SLUGS[0]]
    FairWarmer(api.app.state.served, api.app.state.fair_cache, jev).warm(served)
    assert jev.requests == []
