"""
Tests of the kickoffs of the saved nflverse schedule of 2025: each Sleeper team has a kickoff each week it plays.
"""
from pathlib import Path

from wrapped.kickoff import season_kickoffs
from wrapped.season import Season

SCHEDULE = Path(__file__).resolve().parent / "fixtures" / "games-2025.csv"


def test_the_kickoffs_use_the_sleeper_team_codes_in_eastern_time():
    kickoffs = season_kickoffs(SCHEDULE, 2025)
    assert sorted(kickoffs) == list(range(1, 19))
    assert "LAR" in kickoffs[1] and "LA" not in kickoffs[1]
    assert kickoffs[4]["SEA"].isoformat() == "2025-09-25T20:15:00-04:00"


def test_each_starter_of_each_week_has_a_kickoff(season: Season):
    missing = [(n, pid) for n in season.weeks() for starters in season.history.weeks[n].starters.values()
               for pid in starters if season.kickoff(n, pid) is None]
    assert missing == []


def test_a_season_with_no_schedule_has_no_kickoff():
    assert season_kickoffs(SCHEDULE, 2024) == {}
