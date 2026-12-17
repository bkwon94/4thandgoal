"""
The Perf test of the live read: one whole season of cpc 2025 from Sleeper, then the league facts, in under 60 seconds.
It calls the real Sleeper API, so it is marked live and runs only on purpose: make live.
"""
import time

import pytest

from league.provider.sleeper import fetch_season, season_league_id
from wrapped.league_facts import league_facts
from wrapped.season import season_of

CPC_2026 = "1386167364424318976"
LIMIT_SECONDS = 60


@pytest.mark.live
def test_the_live_read_and_the_league_facts_of_cpc_2025_take_under_60_seconds(tmp_path):
    start = time.monotonic()
    facts = league_facts(season_of(fetch_season(season_league_id(CPC_2026, 2025), tmp_path / "players.json")))
    elapsed = time.monotonic() - start
    print(f"wall time: {elapsed:.2f} s")
    assert facts.champion is not None and facts.champion.final.winner_score == 143.92
    assert elapsed < LIMIT_SECONDS
