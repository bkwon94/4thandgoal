"""
Tests of the draft grade of each manager, on the saved Sleeper sample of cpc 2025.
"""
import pytest

from league.provider.raw import RawSeason
from wrapped.draft_grade import draft_grades, grade_of, position_line, position_lines
from wrapped.season import Season, season_of

ORDER = ["wsh5022", "tjhong0104", "jkwak03", "justinjjoo", "markim93", "bkwon", "DumpsterFiresRUs", "TeamJu",
         "bjpicard96", "heyyitsjk", "dkim475", "steveekimm"]


@pytest.fixture(scope="module")
def grades(season: Season):
    return draft_grades(season)


def test_the_fit_is_one_least_squares_line_per_position_on_the_price(season: Season):
    lines = {line.position: (round(line.intercept, 2), round(line.slope, 3), line.picks)
             for line in position_lines(season)}
    assert lines == {"DEF": (-20.70, 53.261, 11), "QB": (57.08, 4.813, 19), "RB": (18.92, 2.554, 55),
                     "TE": (32.33, 4.226, 18), "WR": (40.42, 0.800, 65)}


def test_a_position_with_one_pick_or_one_price_takes_the_mean_of_its_picks():
    one = position_line("K", [(3, 90.0)])
    assert (one.intercept, one.slope) == (90.0, 0.0)
    same = position_line("K", [(1, 80.0), (1, 100.0)])
    assert (same.intercept, same.slope, same.picks) == (90.0, 0.0, 2)


def test_the_draft_ranks_and_the_grades_of_cpc_2025(season: Season, grades):
    ranked = sorted(grades.values(), key=lambda g: g.rank)
    assert [g.team.manager for g in ranked] == ORDER
    assert "".join(g.grade for g in ranked) == "AABBBCCCDDFF"
    assert (ranked[0].surplus, ranked[-1].surplus) == (527.03, -308.34)


@pytest.mark.parametrize(("rank", "grade"), [(1, "A"), (2, "A"), (3, "B"), (5, "B"), (6, "C"), (8, "C"), (9, "D"),
                                             (10, "D"), (11, "F"), (12, "F")])
def test_the_grade_of_each_draft_rank(rank: int, grade: str):
    assert grade_of(rank) == grade


def test_the_draft_of_dkim475_has_its_2_best_and_its_2_worst_picks(season: Season, grades):
    mine = next(g for g in grades.values() if g.team.manager == "dkim475")
    assert (mine.rank, mine.grade, mine.surplus, mine.teams) == (11, "F", -266.31, 12)
    assert [(p.player.name, p.price, p.starter_points) for p in mine.best] == [
        ("Christian McCaffrey", 64, 356.9), ("Rhamondre Stevenson", 1, 79.3)]
    assert [(p.player.name, p.price, p.starter_points) for p in mine.worst] == [
        ("Joe Burrow", 24, 15.86), ("Derrick Henry", 63, 48.0)]
    burrow = mine.worst[0]
    assert round(burrow.surplus, 1) == -156.7
    assert abs(burrow.starter_points - burrow.expected - burrow.surplus) <= 0.01


def test_a_snake_draft_fits_on_the_pick_number(sample: RawSeason):
    snake = sample.draft.model_copy(update={"type": "snake", "picks": [
        p.model_copy(update={"metadata": p.metadata.model_copy(update={"amount": None})}) for p in sample.draft.picks]})
    season = season_of(sample.model_copy(update={"draft": snake}))
    grades = draft_grades(season)
    assert sorted(g.rank for g in grades.values()) == list(range(1, 13))
    picks = [p for g in grades.values() for p in [*g.best, *g.worst]]
    assert picks and all(p.price is None and 1 <= p.pick <= 12 for p in picks)
    rb = next(line for line in position_lines(season) if line.position == "RB")
    rbs = [(p.pick_no, p.player_id) for p in snake.picks if p.metadata.position == "RB"]
    assert rb.picks == len(rbs) and rb.slope < 0
