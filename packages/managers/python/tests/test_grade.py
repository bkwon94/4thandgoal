"""
Tests of the roster grade on the real week 6 of cpc: the letter, the slot ranks, the part ranks, the read, the places,
the starters, and the totals that each part reads. Each value comes from the fixture rosters, projections, and history.
"""
import pytest
from cpc import cpc_client

from league.history import load_history
from league.provider.sleeper import load_raw
from league.season_inputs import SeasonInputs
from league.snapshot import week_snapshot
from managers.grade import (
    SLOT_POSITIONS,
    SlotRank,
    Starter,
    _league_reads,
    depth_word,
    grade_letter,
    grade_read,
    grade_score,
    projected_values,
    roster_grades,
    roster_parts,
    roster_places,
    roster_starters,
    season_points_per_game,
)
from managers.tunables import GRADE_BANDS, GRADE_BELOW_BANDS

CLIENT = cpc_client()


@pytest.fixture(scope="module")
def week_6(fixture_raw_dir, fixture_history_root) -> SeasonInputs:
    raw = load_raw(fixture_raw_dir)
    return SeasonInputs(history=load_history(fixture_history_root, raw, week=6),
                        snapshot=week_snapshot(raw, fixture_history_root, 6, client=CLIENT),
                        projections_ahead={entry.week: entry.projections for entry in raw.projections_ahead or []})


def test_each_roster_of_week_6_gets_the_letter_of_its_score(week_6):
    letters = {rid: grade.letter for rid, grade in roster_grades(week_6).items()}
    assert letters == {1: "A", 2: "C", 3: "B", 4: "D", 5: "A", 6: "A", 7: "D", 8: "C", 9: "A", 10: "D", 11: "D",
                       12: "B"}


def test_each_roster_of_week_6_gets_the_read_of_its_slot_ranks(week_6):
    reads = {rid: grade.read for rid, grade in roster_grades(week_6).items()}
    assert reads == {
        1: "Strong at QB and TE.",
        2: "Thin at WR.",
        3: "Deep at QB. Thin at WR.",
        4: "Strong at WR. Soft at QB. Thin at RB.",
        5: "Strong at RB and TE. Deep at RB. Soft at QB and WR.",
        6: "Strong at QB and WR.",
        7: "Strong at TE. Thin at WR.",
        8: "Soft at TE.",
        9: "Thin at RB.",
        10: "Strong at QB. Soft at RB and TE. Thin at WR.",
        11: "Strong at RB. Soft at QB and TE. Thin at WR.",
        12: "Strong at WR. Soft at RB.",
    }


def test_the_slot_ranks_of_week_6_place_the_starters_of_each_position_against_the_league(week_6):
    grades = roster_grades(week_6)
    assert [(slot.position, slot.rank, slot.depth) for slot in grades[5].slots] == [
        ("QB", 10, "fine"), ("RB", 1, "deep"), ("WR", 10, "fine"), ("TE", 3, "fine")]
    assert [(slot.position, slot.rank, slot.depth) for slot in grades[4].slots] == [
        ("QB", 12, "fine"), ("RB", 12, "thin"), ("WR", 2, "fine"), ("TE", 8, "fine")]
    assert [(slot.position, slot.rank, slot.depth) for slot in grades[3].slots] == [
        ("QB", 9, "deep"), ("RB", 4, "fine"), ("WR", 7, "thin"), ("TE", 5, "fine")]


def test_the_part_ranks_of_week_6_place_each_roster_on_each_part(week_6):
    grades = roster_grades(week_6)
    assert [(part.key, part.rank) for part in grades[9].parts] == [("projection", 3), ("production", 4), ("depth", 10)]
    assert [(part.key, part.rank) for part in grades[6].parts] == [("projection", 1), ("production", 1), ("depth", 2)]
    assert [(part.key, part.rank) for part in grades[7].parts] == [("projection", 12), ("production", 12),
                                                                  ("depth", 12)]


def test_the_places_of_week_6_order_the_rosters_by_the_score_of_the_grade(week_6):
    assert roster_places(week_6) == {6: 1, 5: 2, 1: 3, 9: 4, 3: 5, 12: 6, 8: 7, 2: 8, 11: 9, 4: 10, 10: 11, 7: 12}


def test_the_roster_lowest_on_each_read_scores_0_and_the_highest_on_each_read_leads_two_parts(week_6):
    parts = roster_parts(week_6)
    assert tuple(parts[7]) == (0.0, 0.0, 0.0)
    assert grade_score(parts[7]) == 0.0
    assert parts[6].projection == 1.0
    assert parts[6].production == 1.0
    assert parts[6].depth == pytest.approx(0.9489361702127659)
    assert parts[5].depth == 1.0


def test_the_parts_of_a_roster_mix_its_places_and_its_lineup_and_read_its_production_and_depth(week_6):
    parts = roster_parts(week_6)[1]
    assert parts.projection == pytest.approx((0.9247311827956985 + 0.5238984771573606) / 2)
    assert parts.production == pytest.approx(0.6825884659674459)
    assert parts.depth == pytest.approx(0.7234042553191488)
    assert grade_score(parts) == pytest.approx(71.039, abs=0.001)


def test_the_starters_of_roster_1_fill_the_slots_by_the_projected_value(week_6):
    assert roster_starters(week_6)[1] == [
        Starter(slot="QB", player_id="8183", position="QB", rank=3, hole=False),
        Starter(slot="RB", player_id="11584", position="RB", rank=12, hole=False),
        Starter(slot="RB", player_id="12489", position="RB", rank=30, hole=False),
        Starter(slot="WR", player_id="8167", position="WR", rank=10, hole=False),
        Starter(slot="WR", player_id="10229", position="WR", rank=14, hole=False),
        Starter(slot="TE", player_id="11604", position="TE", rank=1, hole=False),
        Starter(slot="FLEX", player_id="2216", position="WR", rank=16, hole=False),
        Starter(slot="FLEX", player_id="5022", position="TE", rank=8, hole=False),
    ]


def test_the_holes_of_week_6_are_the_starter_slots_with_no_player_above_the_line(week_6):
    holes = {rid: [starter.slot for starter in starters if starter.hole]
             for rid, starters in roster_starters(week_6).items()}
    assert holes == {1: [], 2: ["FLEX"], 3: ["FLEX"], 4: ["RB"], 5: [], 6: [], 7: ["WR", "FLEX"], 8: [], 9: ["FLEX"],
                     10: ["FLEX", "FLEX"], 11: ["FLEX"], 12: []}


def test_each_roster_of_week_6_has_its_totals_before_the_league_read(week_6):
    per_game = season_points_per_game(week_6.history)
    totals = {rid: (read.places_total(), read.depth_total(), read.lineup_total, read.best_lineup_total(per_game))
              for rid, read, _ in _league_reads(week_6)}
    assert totals == {
        1: pytest.approx((0.6857638888888888, 0.8645833333333333, 95.415, 114.83833333333334)),
        2: pytest.approx((0.546875, 0.75, 91.005, 104.40466666666667)),
        3: pytest.approx((0.5711805555555556, 0.71875, 101.67375, 121.262)),
        4: pytest.approx((0.4496527777777778, 0.7291666666666666, 82.87249999999999, 96.86666666666667)),
        5: pytest.approx((0.6545138888888888, 1.0, 101.4775, 123.30166666666668)),
        6: pytest.approx((0.7100694444444445, 0.975, 110.07, 128.43666666666667)),
        7: pytest.approx((0.3871527777777778, 0.5104166666666666, 79.28875000000001, 85.59533333333333)),
        8: pytest.approx((0.5711805555555556, 0.875, 94.03750000000001, 105.15333333333335)),
        9: pytest.approx((0.625, 0.65625, 103.9475, 120.49499999999999)),
        10: pytest.approx((0.4045138888888889, 0.6125, 82.23375, 103.04)),
        11: pytest.approx((0.48263888888888884, 0.6875, 89.33000000000001, 90.20333333333333)),
        12: pytest.approx((0.6510416666666666, 0.9375, 98.44875, 106.08666666666667)),
    }


def test_the_depth_of_roster_5_counts_the_players_above_the_line_and_the_spares_inside_the_starter_count(week_6):
    read = next(read for rid, read, _ in _league_reads(week_6) if rid == 5)
    assert {position: (read.above(position), read.spares(position)) for position in SLOT_POSITIONS} == {
        "QB": (2, 0), "RB": (5, 1), "WR": (4, 0), "TE": (2, 0)}
    assert {position: read.position_total(position) for position in SLOT_POSITIONS} == pytest.approx({
        "QB": 15.928749999999997, "RB": 43.43125, "WR": 30.689999999999998, "TE": 11.427499999999998})
    assert read.depth_word("RB") == "deep"


def test_the_value_of_a_quarterback_counts_his_bye_week_as_0(week_6):
    assert projected_values(week_6.projections_ahead, CLIENT)["8183"] == pytest.approx(154.86 / 8)


def test_the_value_of_a_quarterback_reads_no_week_past_the_last_regular_week(week_6):
    ahead = {**week_6.projections_ahead, CLIENT.settings.last_regular_week + 1: {"8183": 500.0}}
    assert projected_values(ahead, CLIENT)["8183"] == pytest.approx(154.86 / 8)


def test_the_points_per_game_of_a_quarterback_are_the_mean_of_his_six_weeks(week_6):
    per_game = season_points_per_game(week_6.history)
    assert per_game["8183"] == pytest.approx((22.1 + 28.48 + 31.28 + 19.62 + 17.16 + 17.36) / 6)
    assert len(per_game) == 710


def test_the_grade_needs_a_snapshot_and_the_projections_ahead(week_6):
    with pytest.raises(ValueError, match="^the roster grade needs a snapshot and the projections ahead$"):
        roster_grades(SeasonInputs(history=week_6.history, snapshot=week_6.snapshot))
    with pytest.raises(ValueError, match="^the roster grade needs a snapshot and the projections ahead$"):
        roster_grades(SeasonInputs(history=week_6.history, projections_ahead=week_6.projections_ahead))


def test_the_read_lists_three_or_more_positions_with_commas_and_a_last_and():
    slots = [SlotRank(position=position, rank=12, depth="fine") for position in SLOT_POSITIONS]
    assert grade_read(slots, client=CLIENT) == "Soft at QB, RB, WR, and TE."
    slots[0] = SlotRank(position="QB", rank=1, depth="stacked")
    assert grade_read(slots, client=CLIENT) == "Strong at QB. Deep at QB. Soft at RB, WR, and TE."


def test_a_roster_with_no_running_back_has_two_empty_rb_slots_that_are_holes(week_6):
    snapshot = week_6.snapshot
    assert snapshot is not None
    roster = [pid for pid in snapshot.rosters[4] if snapshot.players[pid].position != "RB"]
    inputs = SeasonInputs(history=week_6.history, projections_ahead=week_6.projections_ahead,
                          snapshot=snapshot.model_copy(update={"rosters": {**snapshot.rosters, 4: roster}}))
    starters = roster_starters(inputs)[4]
    assert [starter for starter in starters if starter.slot == "RB"] == [
        Starter(slot="RB", player_id=None, position="RB", rank=None, hole=True),
        Starter(slot="RB", player_id=None, position="RB", rank=None, hole=True),
    ]
    read = next(read for rid, read, _ in _league_reads(inputs) if rid == 4)
    assert read.places_total() == pytest.approx(0.4184027777777778)
    assert read.depth_word("RB") == "thin"


def test_with_no_regular_week_left_the_value_reads_the_weeks_through_the_last_season_week(week_6):
    ahead = week_6.projections_ahead
    assert ahead is not None
    end = CLIENT.settings.last_season_week
    weeks = {end - 2: ahead[7], end: ahead[9], end + 1: {"8183": 500.0}}
    assert projected_values(weeks, CLIENT)["8183"] == pytest.approx((20.42 + 23.36) / 2)


@pytest.mark.parametrize("spares, hole, word", [
    (0, False, "fine"), (1, False, "deep"), (2, False, "stacked"), (3, False, "stacked"), (2, True, "thin"),
])
def test_the_depth_word_reads_the_spares_unless_the_position_has_a_hole(spares, hole, word):
    assert depth_word(spares, hole) == word


def test_a_score_at_the_lowest_score_of_a_band_gets_that_letter():
    for letter, lowest in GRADE_BANDS:
        assert grade_letter(float(lowest)) == letter
    assert grade_letter(0.0) == GRADE_BELOW_BANDS


def test_a_roster_with_no_strong_deep_soft_or_thin_position_reads_middle_of_the_league():
    slots = [SlotRank(position=position, rank=6, depth="fine") for position in SLOT_POSITIONS]
    assert grade_read(slots, client=CLIENT) == "Middle of the league at every position."
