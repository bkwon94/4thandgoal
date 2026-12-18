"""
Tests of the bad breaks on the saved Sleeper sample of cpc 2025 with the saved nflverse kickoffs of 2025: the win chance
of a collapse, the early exit, and its knock-on.
"""
from datetime import datetime

import pytest

from wrapped.breaks import (
    COLLAPSE_CHANCE,
    WinChance,
    bad_breaks_by_team,
    is_collapse,
    is_early_exit,
    lost_starters,
    score_spread,
    win_chance,
)
from wrapped.season import Season

SPREAD = 2.04


def _roster(season: Season, manager: str) -> int:
    return next(rid for rid, team in season.teams.items() if team.manager == manager)


def _chance(chance: float) -> WinChance:
    return WinChance(chance=chance, kickoff=datetime(2025, 9, 28, 16, 25), lead=0.0, left=[], opponent_left=[],
                     left_projection=0.0, opponent_left_projection=0.0)


def test_the_spread_fits_the_season_at_2_04_per_square_root_of_the_projection(season: Season):
    assert score_spread(season) == pytest.approx(SPREAD, abs=0.005)


def test_a_win_chance_of_exactly_90_percent_is_a_collapse():
    assert COLLAPSE_CHANCE == 0.9
    assert is_collapse(_chance(0.9))
    assert not is_collapse(_chance(0.8999))
    assert not is_collapse(None)


def test_a_lead_with_no_player_left_to_play_is_a_sure_win():
    assert win_chance(0.5, 0.0, 0.0, SPREAD) == 1.0
    assert win_chance(-0.5, 0.0, 0.0, SPREAD) == 0.0


def test_a_big_lead_against_strong_players_left_to_play_is_no_collapse():
    assert win_chance(30.0, 0.0, 80.0, SPREAD) < COLLAPSE_CHANCE
    assert win_chance(30.0, 40.0, 40.0, SPREAD) >= COLLAPSE_CHANCE


def test_an_early_exit_needs_less_than_25_percent_of_the_snaps():
    assert not is_early_exit(12.0, 0.25, 0.0)
    assert is_early_exit(12.0, 0.2499, 0.0)
    assert not is_early_exit(9.99, 0.1, 0.0)
    assert not is_early_exit(12.0, 0.1, 5.0)
    assert not is_early_exit(12.0, None, 0.0)


def test_a_knock_on_counts_for_a_starter_of_another_roster(season: Season):
    week = 7
    lost = lost_starters(season, week)
    knock_on = next(s for s in lost[_roster(season, "dkim475")] if s.player.name == "Rachaad White")
    assert knock_on.cause.name == "Mike Evans"
    assert (knock_on.projection, knock_on.points, knock_on.snap_share) == (14.99, 6.4, None)
    assert knock_on.cause.player_id in season.history.weeks[week].starters[_roster(season, "wsh5022")]
    exit_ = next(s for s in lost[_roster(season, "wsh5022")] if s.player.name == "Mike Evans")
    assert exit_.cause.name == "Mike Evans" and exit_.snap_share is not None and exit_.snap_share < 0.25


def test_the_collapse_of_week_4_peaks_at_95_8_percent_at_the_4_25_kickoff(season: Season):
    breaks = bad_breaks_by_team(season)[_roster(season, "dkim475")]
    collapse = next(b for b in breaks if b.week == 4)
    assert collapse.kinds == ["collapse"]
    assert (collapse.opponent.manager, collapse.score, collapse.opponent_score) == ("tjhong0104", 101.86, 119.52)
    assert collapse.collapse is not None
    assert round(collapse.collapse.chance * 100, 1) == 95.8
    assert collapse.collapse.lead == 44.04
    assert collapse.collapse.kickoff.strftime("%H:%M") == "16:25"


def test_the_collapse_of_week_4_gives_the_win_chance_at_each_kickoff_of_the_game(season: Season):
    breaks = bad_breaks_by_team(season)[_roster(season, "dkim475")]
    collapse = next(b for b in breaks if b.week == 4)
    assert collapse.collapse is not None
    kickoffs = [point.kickoff for point in collapse.chances]
    assert kickoffs == sorted(set(kickoffs)) and len(kickoffs) >= 3
    assert all(0.0 <= point.chance <= 1.0 for point in collapse.chances)
    peak = max(collapse.chances[1:], key=lambda point: point.chance)
    assert (peak.kickoff, peak.chance) == (collapse.collapse.kickoff, collapse.collapse.chance)


def test_a_bad_break_with_no_collapse_has_no_win_chance_points(season: Season):
    breaks = bad_breaks_by_team(season)[_roster(season, "dkim475")]
    win = next(b for b in breaks if b.week == 7)
    assert win.chances == []


def test_an_early_exit_is_a_bad_break_in_a_win(season: Season):
    breaks = bad_breaks_by_team(season)[_roster(season, "dkim475")]
    win = next(b for b in breaks if b.week == 7)
    assert win.won and win.kinds == ["early_exit"]
    assert win.points_lost == 8.59


def test_the_season_has_three_collapses_in_the_regular_season(season: Season):
    collapses = sorted((b.week, b.team.manager) for breaks in bad_breaks_by_team(season).values() for b in breaks
                       if "collapse" in b.kinds)
    assert collapses == [(4, "dkim475"), (8, "bkwon"), (12, "tjhong0104")]
