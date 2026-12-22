"""
Tests of the luck rank of each team, on the saved Sleeper sample of cpc 2025.
"""
import pytest

from wrapped.luck import luck_table
from wrapped.season import Season

ORDER = ["bkwon", "DumpsterFiresRUs", "TeamJu", "jkwak03", "steveekimm", "bjpicard96", "tjhong0104", "wsh5022",
         "justinjjoo", "heyyitsjk", "markim93", "dkim475"]


@pytest.fixture(scope="module")
def table(season: Season):
    return luck_table(season)


def _of(season: Season, table, manager: str):
    return next(row for rid, row in table.items() if season.teams[rid].manager == manager)


def test_the_luck_ranks_1_to_12_follow_the_mean_of_the_4_factor_ranks(season: Season, table):
    ranked = sorted(table.items(), key=lambda item: item[1].rank)
    assert [season.teams[rid].manager for rid, _ in ranked] == ORDER
    assert [row.score for _, row in ranked] == [2.5, 3.5, 4.0, 4.0, 5.75, 7.0, 7.75, 7.75, 8.25, 8.25, 8.5, 9.25]


def test_the_luck_of_dkim475_has_each_factor_and_its_rank(season: Season, table):
    luck = _of(season, table, "dkim475")
    assert (luck.points_against, luck.points_against_rank) == (1486.5, 10)
    assert (luck.opponents_over_projection, luck.opponents_rank) == (-57.46, 9)
    assert (luck.starts_under, luck.starts, luck.starts_rank) == (74, 126, 6)
    assert (luck.wins, luck.all_play_wins, luck.schedule_rank) == (6, 7.91, 12)
    assert (luck.rank, luck.teams) == (12, 12)


def test_two_teams_with_the_same_value_share_the_better_factor_rank(season: Season, table):
    shared = [_of(season, table, m) for m in ("bkwon", "DumpsterFiresRUs", "markim93")]
    assert {(row.starts_under, row.starts_rank) for row in shared} == {(72, 2)}
    assert _of(season, table, "wsh5022").starts_rank == 1
    assert _of(season, table, "jkwak03").starts_rank == 5


def test_a_tie_of_the_luck_score_goes_to_the_team_with_fewer_points_against(season: Season, table):
    fridge, tet2 = _of(season, table, "TeamJu"), _of(season, table, "jkwak03")
    assert fridge.score == tet2.score == 4.0
    assert fridge.points_against < tet2.points_against
    assert (fridge.rank, tet2.rank) == (3, 4)


def test_the_schedule_luck_of_two_equal_teams_is_exactly_equal(season: Season, table):
    dan, pukachu = _of(season, table, "DumpsterFiresRUs"), _of(season, table, "tjhong0104")
    assert (dan.wins, dan.all_play_wins, pukachu.wins, pukachu.all_play_wins) == (7, 7.27, 9, 9.27)
    assert dan.schedule_rank == pukachu.schedule_rank == 6
    assert _of(season, table, "heyyitsjk").schedule_rank == _of(season, table, "wsh5022").schedule_rank == 8
