"""
Tests of a toilet bowl tie in week 15 of the fixture playoffs-2025: Worst Chase Scenario (11) ties Super Lamario Bros (6)
in game 102, and Sleeper has set no result. The game of round 2 that each of them goes on to then has one set side or
none. The tied teams, toot toot (3), which meets the team that goes on, and Woody's World (9), which meets the other one,
get a next game that waits for Sleeper. Hooked on BoNix (7) and Lieutenant Dan's Legs (5) meet as before.
"""
import json
import shutil
from datetime import datetime

import playoffs
import pytest
from cpc import ROOT
from fakes import TEST_SIM_RUNS, FakeJev, no_claims, no_news

from cornerstone.pipeline import run_build
from league.client import Client
from league.paths import build_dir, raw_dir, week_dir
from league.provider.sleeper import FETCHED_FILE

SEASON = 2025
WAITS = {3, 6, 9, 11}
SET = {5: "Lieutenant Dan's Legs", 7: "Hooked on BoNix"}
WAIT_SENTENCE = "Its next game waits for a result from Sleeper."


def _tie(client: Client) -> None:
    raw = raw_dir(client.folder, SEASON, 15)
    rows = json.loads((raw / "matchups.json").read_text(encoding="utf-8"))
    (raw / "matchups.json").write_text(json.dumps(
        [{**row, "points": 142.8} if row["roster_id"] == 11 else row for row in rows]), encoding="utf-8")
    slots = json.loads((raw / "losers_bracket.json").read_text(encoding="utf-8"))
    (raw / "losers_bracket.json").write_text(json.dumps(
        [{k: v for k, v in s.items() if k not in ("w", "l")} if s["m"] == 2 else s for s in slots]), encoding="utf-8")


@pytest.fixture(scope="module", params=[False, True], ids=["fixed bracket", "new pairs"])
def tied(request, tmp_path_factory) -> Client:
    folder = tmp_path_factory.mktemp("tie")
    client = playoffs.fixture_client(folder, folder / "nfl", ROOT / "clients" / "cpc")
    client = client.model_copy(update={"settings": client.settings.model_copy(update={"reseed": request.param})})
    shutil.copytree(playoffs.FIXTURE, folder / "data" / str(SEASON))
    _tie(client)
    for week in (14, 15):
        fetched = json.loads((raw_dir(client.folder, SEASON, week) / FETCHED_FILE).read_text(encoding="utf-8"))
        run_build(client.folder, SEASON, week, playoffs._no_claude, fetch=False, news=no_news,
                  fetch_bytes=lambda url: None, nflverse=playoffs._no_nflverse, research=no_claims,
                  started=datetime.fromisoformat(fetched["transactions"]), client=client, jev=FakeJev(),
                  sim_runs=TEST_SIM_RUNS)
    return client


def _answer(client: Client, rid: int, topic: str) -> dict:
    topics = json.loads((build_dir(client.folder) / str(SEASON) / "week-15" / "topics.json").read_text())
    return next(answer for answer in topics["teams"][str(rid)] if answer["topic"] == topic)


def _facts(client: Client) -> dict[str, str]:
    bundle = json.loads((week_dir(client.folder, SEASON, 15) / "facts.json").read_text())
    return {fid: f["text"] for fid, f in bundle["sheet"]["facts"].items()}


def test_the_tie_waits_for_sleeper(tied):
    page = json.loads((build_dir(tied.folder) / str(SEASON) / "week-15" / "page.json").read_text())
    game = next(g for r in page["bracket"]["losers"] for g in r["games"] if g["id"] == 102)
    assert (game["goes_on"], game["source"]) == (None, "waits")


@pytest.mark.parametrize("rid", sorted(WAITS))
def test_a_team_whose_next_game_is_not_set_waits_for_sleeper_and_has_no_no_game_line(tied, rid):
    playoffs_text = " ".join(_answer(tied, rid, "playoff_race")["text"])
    assert WAIT_SENTENCE in playoffs_text
    assert "no game" not in playoffs_text
    nxt = _answer(tied, rid, "next_matchup")
    assert nxt["fact"] == "Next game waits for Sleeper"
    assert "no game" not in " ".join(nxt["text"])
    facts = _facts(tied)
    assert f"NX.none.{rid}" not in facts
    assert "waits for a result from Sleeper" in facts[f"NX.wait.{rid}"]


@pytest.mark.parametrize("rid", sorted(SET))
def test_a_team_out_of_the_tie_keeps_its_set_game(tied, rid):
    other = SET[7 if rid == 5 else 5]
    assert f"It plays {other} in round 2 of the toilet bowl of week 16." in " ".join(
        _answer(tied, rid, "playoff_race")["text"])
    assert not [fid for fid in _facts(tied) if fid in (f"NX.none.{rid}", f"NX.wait.{rid}")]
