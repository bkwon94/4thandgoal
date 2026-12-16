"""
Tests for the Measures of a proposed trade: the read of each Measure for each side, and the facts they write.
They feed a proposed trade and the week 6 snapshot to the Measures and to the trade fact sheet.
"""
import re
import shutil
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from conftest import save_chart_read, strip_trend_numbers, with_carries, with_free_agents
from cpc import cpc_client, four_week
from fakes import no_news

from analyzer.finder_pick import offer_sheet
from analyzer.finder_search import ShortlistOffer
from analyzer.measures import (
    CONSOLIDATION,
    EXPECTED,
    HANDCUFF,
    INJURY,
    ROSTER_FIT,
    SCHEDULE,
    STANDING,
    SUPERSTAR,
    TREND,
    UPSIDE,
    _return_bet,
    _wopr,
    measures,
    team_race,
    trade_handcuffs,
)
from analyzer.sell_facts import sell_sheet
from analyzer.team_facts import team_facts
from analyzer.trade import (
    ProposedTrade,
    TradeInputError,
    TradeSide,
    _highest_value_player,
    build_sides,
    check_trade,
)
from analyzer.trade_facts import trade_fact_sheet
from analyzer.trade_news import NewsFeed
from analyzer.tunables import EXPECTED_MEASURE_ON, SUPERSTAR_RANK
from league.chart import STAND_IN_WEEKS, chart_values_before, match_chart
from league.history import carry_share, points_per_game, red_zone, snap_share, target_share
from league.lineup import best_lineup, bye_covers, cannot_play_now
from league.models import ChartRead, ExpectedGame, ExpectedPoints, week_lines
from league.parse import parse_week
from league.paths import returns_path
from league.provider.sleeper import load_raw
from league.ranks import due_back_week, lineup_value, recent_points_per_game
from league.slow_sources import SlowSources, load_slow_sources
from league.snapshot import build_snapshot, load_out_for_season, load_returns, load_snapshot

CLIENT = cpc_client()

COLLINS, CROSKEY, MCCAFFREY = "7569", "12533", "4034"

KINCAID, WILSON = "10236", "8146"

HARRISON, B_ROBINSON, BIJAN = "11628", "8154", "9509"


@pytest.fixture
def snap(fixture_raw_dir, fixture_history_root, chart_week6):
    return four_week(load_snapshot(fixture_raw_dir, fixture_history_root, chart_week6, client=CLIENT))


def _known_games_snap(raw_dir, history_root, chart, edit=None, slow=None, now=None):
    """The week 6 snapshot of a game day in week 6, so the week 6 stat lines are the known games.

    `edit` changes the raw data first, as a test needs. `slow` and `now` give the kickoffs and the clock.
    """
    raw = load_raw(raw_dir)
    if edit is not None:
        edit(raw)
    return four_week(build_snapshot(raw, history_root, chart, slow, trade_week=6,
                          returns=load_returns(history_root.parent / "returns.json"), now=now, client=CLIENT))


@pytest.fixture
def known_snap(fixture_raw_dir, fixture_history_root, chart_week6):
    return _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6)


@pytest.fixture
def slow_snap(fixture_raw_dir, fixture_history_root, chart_week6, fixture_nflverse_dir, tmp_path):
    """The week 6 snapshot with the slow sources from the nflverse fixture: the depth chart, the id map,
    and the injuries."""
    cache = tmp_path / "nflverse"
    shutil.copytree(fixture_nflverse_dir, cache)
    slow = load_slow_sources(cache, 2026, 6, fixture_history_root)
    return four_week(load_snapshot(fixture_raw_dir, fixture_history_root, chart_week6, slow, client=CLIENT))


def _trade(*sides, asker: int | None = None) -> ProposedTrade:
    """A trade from roster and gives pairs in order, as in _trade(4, [COLLINS], 12, [KINCAID]).

    A gives entry is a player id or a (player id, to) pair. A bare player id goes to the next side in order, and the
    last side's go to the first, so in a two-side trade each given player goes to the other side.
    """
    rosters = sides[::2]
    built = []
    for index, (roster, gives) in enumerate(zip(rosters, sides[1::2])):
        after = rosters[(index + 1) % len(rosters)]
        built.append(TradeSide(roster_id=roster, gives=[
            {"player_id": entry, "to": after} if isinstance(entry, str) else {"player_id": entry[0], "to": entry[1]}
            for entry in gives]))
    return ProposedTrade(season=2026, sides=built, asker=rosters[0] if asker is None else asker)


def _shape_error(a_gives: list[tuple[str, int]], b_gives: list[tuple[str, int]]) -> str:
    """The message of the input error for a trade of roster 4 and roster 12, each give a (player, to) pair."""
    sides = [{"roster_id": rid, "gives": [{"player_id": pid, "to": to} for pid, to in gives]}
             for rid, gives in ((4, a_gives), (12, b_gives))]
    with pytest.raises(ValueError) as error:
        ProposedTrade.model_validate({"season": 2026, "asker": 4, "sides": sides})
    return str(error.value)


def _reads(trade, snapshot, expected_on: bool = False):
    """The read of each Measure for each side, in the order of the trade's sides, by Measure name."""
    check_trade(trade, snapshot)
    sides = build_sides(trade, snapshot, trade_handcuffs(trade, snapshot))
    return [{read.name: read for read in (measure(snapshot, side) for measure in measures(expected_on))}
            for side in sides]


def _with_values(snap, values: dict[str, float]):
    chart = snap.chart.model_copy(update={"values": {**snap.chart.values, **values}})
    return snap.model_copy(update={"chart": chart})


def _with_status(snap, player: str, status: str | None):
    """The snapshot with the player's injury status set to `status`."""
    players = {**snap.players, player: snap.players[player].model_copy(update={"injury_status": status})}
    return snap.model_copy(update={"players": players})


WEEK_9_READ = Path(__file__).parent / "fixtures" / "charts" / "read-week-09.json"


WALKER, WASHINGTON, HIGGINS = "8151", "9487", "6801"

TRADE_W = (6, [WASHINGTON, WALKER], 12, [HIGGINS, "12490", "5967"])


def _week_9(snap, raw_dir):
    """The snapshot with the trade values of the week 9 chart read, matched to the league players as the CLI does.

    Walker takes his live Sleeper name, which the week 6 fixture lacks. The trade week is 9, the week of the chart.
    """
    read = ChartRead.model_validate_json(WEEK_9_READ.read_text(encoding="utf-8"))
    chart = match_chart(read, week_lines(parse_week(load_raw(raw_dir))))
    players = {**snap.players, WALKER: snap.players[WALKER].model_copy(update={"name": "Kenneth Walker III"})}
    return snap.model_copy(update={"week": 9, "chart": chart, "players": players})


NO_SUPERSTAR = "No player it gets is a superstar."


def test_trade_w_reads_a_superstar_for_the_side_that_gets_him_and_not_the_side_that_gives_him(snap, fixture_raw_dir):
    bo_girds, teehee = _reads(_trade(*TRADE_W), _week_9(snap, fixture_raw_dir))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player this week."
    assert bo_girds["superstar"].reason == NO_SUPERSTAR


def test_a_one_for_two_trade_reads_the_superstar_it_gets_like_any_other(snap, fixture_raw_dir):
    bo_girds, teehee = _reads(_trade(6, [WALKER], 12, [HIGGINS, "12490"]), _week_9(snap, fixture_raw_dir))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player this week."
    assert not teehee["superstar"].silent
    assert bo_girds["superstar"].reason == NO_SUPERSTAR


def test_two_superstars_to_one_side_read_as_one_sentence_that_names_both(snap, fixture_raw_dir):
    _, twelfth = _reads(_trade(3, [MCCAFFREY, "9488"], 12, [HIGGINS, "12490"]), _week_9(snap, fixture_raw_dir))
    assert twelfth["superstar"].reason == (
        "Christian McCaffrey and Jaxon Smith-Njigba are superstars, each a top 8 player this week.")


def test_a_superstar_to_each_side_reads_for_both_sides(snap, fixture_raw_dir):
    fourth, seventh = _reads(_trade(4, ["9493"], 7, ["9509"]), _week_9(snap, fixture_raw_dir))
    assert fourth["superstar"].reason == "Bijan Robinson is a superstar, a top 8 player this week."
    assert seventh["superstar"].reason == "Puka Nacua is a superstar, a top 8 player this week."


def test_a_tie_at_rank_8_makes_every_tied_player_a_superstar(snap, fixture_raw_dir):
    third, twelfth = _reads(_trade(3, [MCCAFFREY], 12, ["7547"]), _week_9(snap, fixture_raw_dir))
    assert not third["superstar"].silent
    assert not twelfth["superstar"].silent
    _, sixth = _reads(_trade(5, ["8138"], 6, [WASHINGTON]), _week_9(snap, fixture_raw_dir))
    assert sixth["superstar"].reason == NO_SUPERSTAR
    assert sixth["superstar"].silent


def test_a_superstar_out_for_the_season_is_no_superstar(snap, fixture_raw_dir):
    week_9 = _week_9(snap, fixture_raw_dir)
    week_9 = week_9.model_copy(update={"out_for_season": {*week_9.out_for_season, WALKER}})
    _, teehee = _reads(_trade(*TRADE_W), week_9)
    assert teehee["superstar"].reason == NO_SUPERSTAR


WEEK_8_READ = Path(__file__).parent / "fixtures" / "charts" / "read-week-08.json"


def _no_chart_week_9(snap, raw_dir, nfl):
    """The snapshot of week 9 with no week 9 chart, and the trade values of the newest saved read before week 9 in `nfl`.

    The week 9 chart exists, so the test leaves it out. Walker takes his live Sleeper name, as in _week_9.
    """
    before = chart_values_before(nfl, 9, week_lines(parse_week(load_raw(raw_dir))), chart=CLIENT.chart, season=2026)
    players = {**snap.players, WALKER: snap.players[WALKER].model_copy(update={"name": "Kenneth Walker III"})}
    return snap.model_copy(update={"week": 9, "chart": None, "chart_before": before, "players": players})


def test_with_no_chart_this_week_the_superstar_reads_the_saved_read_of_last_week(snap, fixture_raw_dir, tmp_path):
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    bo_girds, teehee = _reads(_trade(*TRADE_W), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player last week."
    assert bo_girds["superstar"].reason == NO_SUPERSTAR


def test_a_stand_in_chart_of_an_earlier_week_gives_the_superstar_reason_last_week(snap, fixture_raw_dir):
    week_10 = _week_9(snap, fixture_raw_dir).model_copy(update={"week": 10})
    assert week_10.chart.week == 9
    _, teehee = _reads(_trade(*TRADE_W), week_10)
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player last week."


def test_a_one_for_two_with_no_chart_this_week_reads_the_superstar_from_last_week(snap, fixture_raw_dir, tmp_path):
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    _, teehee = _reads(_trade(6, [WALKER], 12, [HIGGINS, "12490"]), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player last week."


def test_with_no_chart_and_no_saved_read_of_the_weeks_before_no_player_is_a_superstar(snap, fixture_raw_dir,
                                                                                         tmp_path):
    _, teehee = _reads(_trade(*TRADE_W), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == NO_SUPERSTAR
    save_chart_read(tmp_path, 9 - STAND_IN_WEEKS - 1, WEEK_8_READ)
    _, teehee = _reads(_trade(*TRADE_W), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == NO_SUPERSTAR


def test_the_newest_saved_read_of_the_weeks_before_stands_in(fixture_raw_dir, tmp_path):
    lines = week_lines(parse_week(load_raw(fixture_raw_dir)))
    save_chart_read(tmp_path, 7, WEEK_8_READ)
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    save_chart_read(tmp_path, 9, WEEK_9_READ)
    assert chart_values_before(tmp_path, 9, lines, chart=CLIENT.chart, season=2026).week == 8
    assert chart_values_before(tmp_path, 10, lines, chart=CLIENT.chart, season=2026).week == 9


def test_a_saved_read_of_last_season_never_stands_in_for_a_week_of_this_season(fixture_raw_dir, tmp_path):
    lines = week_lines(parse_week(load_raw(fixture_raw_dir)))
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    assert chart_values_before(tmp_path, 9, lines, chart=CLIENT.chart, season=2026).week == 8
    assert chart_values_before(tmp_path, 9, lines, chart=CLIENT.chart, season=2027) is None


def test_a_given_player_not_on_the_giving_roster_is_an_input_error(snap):
    with pytest.raises(TradeInputError) as error:
        check_trade(_trade(4, [MCCAFFREY], 12, [KINCAID]), snap)
    assert error.value.player_id == MCCAFFREY
    name = snap.players[MCCAFFREY].name
    assert str(error.value) == f"{name} is no longer on {snap.teams[4].name}."


def test_a_given_player_the_snapshot_does_not_know_is_named_by_id(snap):
    with pytest.raises(TradeInputError) as error:
        check_trade(_trade(4, ["999999"], 12, [KINCAID]), snap)
    assert error.value.player_id == "999999"
    assert str(error.value) == f"999999 is no longer on {snap.teams[4].name}."


def test_a_roster_not_in_the_league_is_an_input_error(snap):
    with pytest.raises(TradeInputError):
        check_trade(_trade(4, [CROSKEY], 99, ["1"]), snap)


def test_a_proposed_trade_needs_two_rosters_players_on_each_side_and_an_asker_in_the_trade():
    with pytest.raises(ValueError):
        _trade(4, [CROSKEY], 4, [KINCAID])
    with pytest.raises(ValueError):
        _trade(4, [], 12, [KINCAID])
    with pytest.raises(ValueError):
        _trade(4, [CROSKEY], 12, [KINCAID], asker=7)


def test_each_side_gets_the_players_the_other_side_sends_to_it():
    trade = _trade(4, [COLLINS], 12, [KINCAID, WILSON])
    assert trade.gets(4) == [KINCAID, WILSON]
    assert trade.gets(12) == [COLLINS]
    assert trade.sides[1].player_ids == [KINCAID, WILSON]


def test_a_destination_that_is_not_a_side_is_an_input_error():
    assert "goes to roster 7, which is not a side of the trade" in _shape_error([(COLLINS, 7)], [(KINCAID, 4)])


def test_a_side_that_gets_nothing_is_an_input_error():
    assert "Roster 4 gets no player in the trade" in _shape_error([(COLLINS, 12)], [(KINCAID, 12)])


def test_a_player_sent_to_his_own_roster_is_an_input_error():
    assert "goes to his own roster 4" in _shape_error([(COLLINS, 12), (CROSKEY, 4)], [(KINCAID, 4)])


def test_a_player_given_twice_is_an_input_error():
    assert "A player can appear only once in a proposed trade" in _shape_error([(COLLINS, 12), (COLLINS, 12)],
                                                                               [(KINCAID, 4)])


def test_a_trade_takes_up_to_four_sides_and_a_fifth_side_is_an_input_error():
    four = _trade(4, [COLLINS], 12, [KINCAID], 7, [HARRISON], 3, [MCCAFFREY])
    assert [side.roster_id for side in four.sides] == [4, 12, 7, 3]
    with pytest.raises(ValueError) as error:
        _trade(4, [COLLINS], 12, [KINCAID], 7, [HARRISON], 3, [MCCAFFREY], 1, ["1"])
    assert "A proposed trade has four sides at most" in str(error.value)


def test_a_trade_with_one_side_is_an_input_error():
    with pytest.raises(ValueError) as error:
        _trade(4, [(COLLINS, 12)])
    assert "A proposed trade needs two to four sides" in str(error.value)


def test_a_side_in_a_three_side_trade_gets_every_player_the_other_sides_send_to_it():
    trade = _trade(4, [(COLLINS, 7)], 12, [(KINCAID, 4), (WILSON, 7)], 7, [(HARRISON, 12)])
    assert trade.gets(4) == [KINCAID]
    assert trade.gets(7) == [COLLINS, WILSON]
    assert trade.gets(12) == [HARRISON]


def test_no_reason_of_a_measure_holds_a_trade_value_sum_ratio_or_chart_name(snap):
    snap = _with_status(snap, CROSKEY, None)
    for trade in (_trade(4, [COLLINS], 12, [KINCAID, WILSON]), _trade(4, [CROSKEY], 12, [KINCAID])):
        for side in _reads(trade, snap):
            for reason in (strip_trend_numbers(read.reason) if name == TREND
                           else _without_counts(read.reason) if name == ROSTER_FIT
                           else read.reason.replace(f"top {SUPERSTAR_RANK} ", "") if name == SUPERSTAR
                           else read.reason
                           for name, read in side.items()):
                assert not re.search(r"\d", reason)
                assert not re.search(r"ratio|sum|peaked|(?<!depth )chart", reason, re.IGNORECASE)


SAQUON, COOK, HUBBARD, MARKS = "4866", "8138", "7594", "12474"


def _without_counts(reason: str) -> str:
    """The roster fit reason with each count of the players in the top N cut out."""
    return re.sub(r"\d+ (?:QB|RB|WR|TE)s? in the top \d+(?: to \d+)?", "", reason)


HOLE_CAUSES = ("has his bye", "due back", "out with no return week", "has no rank")


def _names_a_hole(read) -> bool:
    return any(cause in read.reason for cause in HOLE_CAUSES)


def test_roster_fit_reads_a_lineup_gain_and_a_lineup_loss(snap):
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), snap)
    assert tenth["roster fit"].reason == "You keep 3 RBs in the top 36, and your lineup scores more."
    assert fifth["roster fit"].reason.endswith(", and Barkley is out with no return week on file.")


POLLARD = "5967"


def _saquon_back_in_week_7(snap):
    """The snapshot with Saquon Barkley due back in week 7, inside the return window.

    Out with no return week, he counts as back in week 14, and a slot he takes is a hole. The highest-value tests
    are about another rule, so they give him a return week. A bench back on roster 12 covers him.
    """
    return snap.model_copy(update={"returns": {**snap.returns, SAQUON: 7}})


def test_roster_fit_reads_the_better_player_when_the_side_gets_the_highest_value_player_with_no_lineup_loss(snap):
    snap = _with_values(_saquon_back_in_week_7(snap), {SAQUON: 30.0})
    _, twelfth = _reads(_trade(10, [SAQUON], 12, [POLLARD]), snap)
    assert twelfth["roster fit"].reason == "You keep 4 RBs in the top 36, and you get the better player."


def test_an_unlisted_player_makes_points_per_game_pick_the_highest_value_player_in_the_trade(snap):
    snap = _saquon_back_in_week_7(snap)
    assert _highest_value_player(_trade(10, [SAQUON], 12, [POLLARD]), snap, []) == SAQUON
    _, twelfth = _reads(_trade(10, [SAQUON], 12, [POLLARD]), snap)
    assert twelfth["roster fit"].reason.endswith(", and you get the better player.")


def test_the_side_that_gets_the_depth_reads_that_it_cannot_start_every_player_it_gets(snap):
    snap = _with_status(_with_status(_with_projections(snap, None), SAQUON, None), JUDKINS, None)
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK, MARKS]), snap)
    assert tenth["roster fit"].reason == (
        "You go from 2 RBs in the top 36 to 4, and your lineup scores more, but you get more players than you can "
        "start.")


JONES, JEANTY, CHARBONNET, MILLER = "4199", "12527", "9753", "9757"


def test_a_side_that_gives_two_backs_for_two_receivers_and_opens_an_rb2_hole_reads_the_hole(snap):
    second, _ = _reads(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    fit = second["roster fit"]
    assert fit.reason == ("You go from 3 RBs in the top 36 to 1 and go from 4 WRs in the top 36 to 6, and Charbonnet "
                          "is out with no return week on file.")


FIT_BANNED = re.compile(r"\b(replacements?|tiers?|floors?|gaps?)\b", re.IGNORECASE)


def test_no_roster_fit_reason_uses_replacement_tier_floor_or_gap(snap):
    trades = [_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), _trade(1, [ADAMS], 2, [ADDISON]),
              _trade(2, [JONES, JEANTY, CHARBONNET, LOVE, MILLER], 12, ["6801"]), _trade(10, [SAQUON], 5, [COOK])]
    for trade in trades:
        for side in _reads(trade, snap):
            assert not FIT_BANNED.search(side[ROSTER_FIT].reason)


ADDISON = "9756"


def test_a_side_that_gets_a_back_who_fills_a_hole_at_rb2_reads_a_lineup_gain(snap):
    rosters = {**snap.rosters, 2: [pid for pid in snap.rosters[2] if pid not in (JONES, JEANTY)]}
    second, _ = _reads(_trade(2, [ADDISON], 12, [HAMPTON]), snap.model_copy(update={"rosters": rosters}))
    fit = second["roster fit"]
    assert fit.reason == ("You go from 1 RB in the top 36 to 2 and keep 4 WRs in the top 36, and your lineup scores "
                          "more.")


KEENAN_ALLEN = "1479"


def test_a_side_with_the_same_hole_before_and_after_reads_no_new_hole(snap):
    tenth, _ = _reads(_trade(10, [KEENAN_ALLEN], 12, [TUTEN]), snap)
    fit = tenth["roster fit"]
    assert fit.reason == ("You go from 3 RBs in the top 36 to 4 and keep 1 WR in the top 36, and your lineup scores "
                          "more.")


def test_a_side_that_gets_the_highest_value_player_and_opens_a_new_hole_reads_both(snap):
    snap = _with_values(snap, {ST_BROWN: 90.0, JONES: 10.0, JEANTY: 10.0})
    second, _ = _reads(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    fit = second["roster fit"]
    assert fit.reason == ("You go from 3 RBs in the top 36 to 1 and go from 4 WRs in the top 36 to 6, and you get the "
                          "better player, but Charbonnet is out with no return week on file.")


def test_a_lineup_gain_that_opens_a_new_hole_reads_the_gain_and_the_hole(slow_snap):
    snap = _before_real_trade(slow_snap, 3)
    snap = snap.model_copy(update={"returns": {**snap.returns, "11635": 6}})
    fourth, _ = _reads(_trade(4, ["11635", "7611"], 7, ["12481", COLLINS], asker=7), snap)
    fit = fourth["roster fit"]
    assert fit.reason == ("You go from 3 RBs in the top 36 to 2 and keep 3 WRs in the top 36, and your lineup scores "
                          "more.")


def test_a_side_that_gives_its_starter_for_his_handcuff_and_opens_a_hole_reads_the_loss(slow_snap):
    twelfth, _ = _reads(_trade(12, [TUTEN, E_WILSON, POLLARD], 11, [MITCHELL]), _lac_snap(slow_snap))
    assert twelfth["handcuff"].reason == "Mitchell backs up your RB, Hampton, on the Chargers depth chart."
    fit = twelfth["roster fit"]
    assert fit.reason == "You go from 4 RBs in the top 36 to 1."


E_WILSON, ADAMS, FREIERMUTH, CORUM, HUNTER_HENRY = "11435", "2133", "7600", "11586", "3214"

RICE, JUDKINS = "10229", "12512"


def test_a_flex_slot_with_a_wr_below_36_is_a_hole(snap):
    snap = snap.model_copy(update={"returns": {**snap.returns, ADAMS: 6, RICE: 6}})
    first, _ = _reads(_trade(1, [ADAMS], 2, [ADDISON]), snap)
    fit = first["roster fit"]
    assert fit.reason == "You go from 4 WRs in the top 36 to 3."


def test_a_flex_slot_with_a_te_at_20_is_not_a_hole(snap):
    sixth, _ = _reads(_trade(6, [FREIERMUTH, M_WASHINGTON, CORUM], 4, [HUNTER_HENRY]), snap)
    fit = sixth["roster fit"]
    assert fit.reason == "You keep 2 RBs in the top 36, keep 3 WRs in the top 36 and keep 2 TEs in the top 24."


def test_a_def_slot_never_makes_a_hole(snap):
    first, _ = _reads(_trade(1, ["TB"], 2, [ADDISON]), snap)
    assert first["roster fit"].reason == "You keep 4 WRs in the top 36, and your lineup scores less."


def test_a_starting_slot_with_no_player_is_a_hole_and_each_new_hole_is_named(snap):
    second, _ = _reads(_trade(2, [JONES, JEANTY, CHARBONNET, LOVE, MILLER], 12, ["6801"]), snap)
    fit = second["roster fit"]
    assert fit.reason == "You go from 3 RBs in the top 36 to 0 and go from 4 WRs in the top 36 to 5."


P_WASHINGTON, BOSTON, MICHAEL_WILSON, DEVONTA_SMITH, GESICKI = "9487", "13346", "10232", "7525", "4993"


def _without(snap, roster_id: int, player: str):
    return snap.model_copy(update={"rosters": {**snap.rosters, roster_id: [
        pid for pid in snap.rosters[roster_id] if pid != player]}})


def _with_bye(snap, team: str, week: int):
    schedules = {**snap.schedules, team: snap.schedules[team].model_copy(update={"bye_week": week})}
    return snap.model_copy(update={"schedules": schedules})


def _washington_for_boston(snap):
    fifth, _ = _reads(_trade(5, [BOSTON], 6, [P_WASHINGTON]), _with_values(snap, {BOSTON: 30.0, P_WASHINGTON: 20.0}))
    return fifth["roster fit"]


def test_a_starter_with_his_bye_in_week_n_plus_1_and_a_bench_cover_above_the_line_is_no_hole(slow_snap):
    fit = _washington_for_boston(slow_snap)
    assert "hole" not in fit.reason


def test_a_starter_with_his_bye_in_week_n_plus_1_and_no_bench_cover_is_no_hole(slow_snap):
    fit = _washington_for_boston(_without(slow_snap, 5, MICHAEL_WILSON))
    assert "hole" not in fit.reason


def test_a_starter_with_his_bye_in_week_n_plus_3_is_no_hole(slow_snap):
    fit = _washington_for_boston(_with_bye(_without(slow_snap, 5, MICHAEL_WILSON), "JAX", 9))
    assert "hole" not in fit.reason


def test_two_starters_with_byes_in_the_window_and_one_bench_cover_give_no_hole(slow_snap):
    fit = _washington_for_boston(_with_bye(slow_snap, "PHI", 7))
    assert "hole" not in fit.reason


def test_a_starter_due_back_in_week_n_plus_2_needs_cover(slow_snap):
    bare = _without(_without(_without(slow_snap, 5, MICHAEL_WILSON), 5, MARKS), 5, GESICKI)
    fit = _washington_for_boston(bare.model_copy(update={"returns": {**bare.returns, P_WASHINGTON: 8}}))
    assert fit.reason == ("You keep 3 WRs in the top 36, and Washington is due back in week 8, and no other player "
                          "covers him.")
    covered = _washington_for_boston(slow_snap.model_copy(
        update={"returns": {**slow_snap.returns, P_WASHINGTON: 8}}))
    assert not _names_a_hole(covered)


def test_a_starter_due_back_in_week_n_plus_6_is_a_hole(slow_snap):
    snap = slow_snap.model_copy(update={"returns": {**slow_snap.returns, P_WASHINGTON: 12}})
    fit = _washington_for_boston(snap)
    assert fit.reason == "You keep 4 WRs in the top 36, and Washington is due back in week 12."


FLOWERS, WALKER, KINCAID, SKATTEBO = "9997", "8151", "10236", "12481"

MALIK_WASHINGTON, TUTEN, CORUM = "11610", "12490", "11586"


def _roster_fit_for(snap, roster_id: int, gives: str, gets: str, bye: int = 6):
    """The roster fit read of the side that gives one player for a player of roster 6, whose team has its bye in
    week bye.
    """
    reads, _ = _reads(_trade(roster_id, [gives], 6, [gets]),
                      _with_values(_with_bye(snap, snap.players[gets].nfl_team, bye), {gives: 30.0, gets: 20.0}))
    return reads["roster fit"]


def test_a_team_in_the_race_that_gets_a_starter_with_his_bye_in_week_n_has_a_new_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 12, KINCAID, FLOWERS)
    assert fit.reason == ("You go from 5 WRs in the top 36 to 6 and go from 2 TEs in the top 24 to 1, and Flowers has "
                          "his bye in week 6, and you need the win.")


def test_a_team_in_a_playoff_spot_that_gets_a_starter_with_his_bye_in_week_n_has_no_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 5, GESICKI, FLOWERS)
    assert "hole" not in fit.reason


def test_a_team_out_of_the_race_that_gets_a_starter_with_his_bye_in_week_n_has_no_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 4, SKATTEBO, WALKER)
    assert "hole" not in fit.reason


def test_a_team_in_the_race_that_gets_a_starter_with_his_bye_in_week_n_plus_1_has_no_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 12, KINCAID, FLOWERS, bye=7)
    assert "hole" not in fit.reason


def test_a_team_in_the_race_that_gets_a_bench_player_with_his_bye_in_week_n_has_no_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 12, KINCAID, MALIK_WASHINGTON)
    assert "hole" not in fit.reason


def test_a_team_in_the_race_whose_lineup_gains_with_a_starter_on_bye_in_week_n_reads_the_gain_and_the_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 12, KINCAID, WALKER)
    assert fit.reason == ("You go from 4 RBs in the top 36 to 5 and go from 2 TEs in the top 24 to 1, and your lineup "
                          "scores more, but Walker has his bye in week 6, and you need the win.")


def test_a_team_in_the_race_that_gives_a_starter_with_his_bye_in_week_n_reads_no_hole_for_him(slow_snap):
    reads, _ = _reads(_trade(12, [TUTEN], 6, [CORUM]),
                      _with_values(_with_bye(slow_snap, "JAX", 6), {TUTEN: 30.0, CORUM: 20.0}))
    reason = reads["roster fit"].reason
    assert "Bhayshul Tuten" not in reason
    assert "bye" not in reason


def test_with_no_schedule_map_a_team_in_the_race_reads_no_bye_hole_and_the_schedule_read_names_the_sources(slow_snap):
    reads, _ = _reads(_trade(12, [KINCAID], 6, [FLOWERS]),
                      _with_values(slow_snap.model_copy(update={"schedules": None}), {KINCAID: 30.0, FLOWERS: 20.0}))
    fit = reads["roster fit"]
    assert not _names_a_hole(fit)
    assert reads["schedule"].reason == "The schedule sources are not available."


DOWNS = "9500"


def test_a_trade_that_gives_away_the_only_bench_cover_for_a_bye_opens_no_hole(slow_snap):
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [DOWNS]), slow_snap)
    fit = twelfth["roster fit"]
    assert "hole" not in fit.reason


def test_with_no_schedule_map_no_bye_hole_reads_and_the_schedule_read_names_the_missing_sources(slow_snap):
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [DOWNS]), slow_snap.model_copy(update={"schedules": None}))
    fit = twelfth["roster fit"]
    assert fit.reason == "You go from 4 RBs in the top 36 to 3 and keep 5 WRs in the top 36."
    assert twelfth["schedule"].reason == "The schedule sources are not available."


def test_the_fact_sheet_names_no_slot_that_a_player_takes(snap):
    for trade in (_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), _trade(2, [LOVE], 12, ["NE"])):
        sheet = trade_fact_sheet(trade, snap)
        assert not [fid for fid in sheet if fid.endswith(".slot")]
        assert not [f.text for f in sheet.values() if "sits on the bench" in f.text or " takes " in f.text]


def test_a_trade_that_drops_a_sides_rb_depth_from_three_to_one_gives_a_depth_fact_with_both_counts(snap):
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    assert sheet["2.depth.rb"].text == "For All You Need Is Love, the RBs in the top 36 go from 3 to 1."
    assert sheet["2.depth.rb"].numbers == ["36", "3", "1"]
    assert sheet["2.depth.wr"].text == "For All You Need Is Love, the WRs in the top 36 go from 4 to 6."
    assert sheet["12.depth.rb"].text == "For Amon-Ra Dawg Your Team, the RBs in the top 36 go from 4 to 6."
    assert sheet["12.depth.wr"].text == "For Amon-Ra Dawg Your Team, the WRs in the top 36 go from 5 to 3."


LAMAR, MALIK_WASHINGTON, GOFF = "4881", "11610", "3163"


def test_the_depth_fact_counts_the_players_who_can_play_now_when_a_player_above_the_line_cannot(snap):
    assert cannot_play_now(snap, LAMAR)
    facts = team_facts(_trade(6, [MALIK_WASHINGTON], 8, [GOFF]), snap)
    assert facts["6.depth.qb"].text == ("For Bo Girds, the QBs in the top 24 go from 2 to 3. Of them, the QBs who can "
                                        "play now go from 1 to 2.")
    assert facts["6.depth.qb"].numbers == ["24", "2", "3", "1", "2"]
    assert facts["8.depth.qb"].text == "For Return of T Mac, the QBs in the top 24 go from 2 to 1."


def test_the_pick_sheet_holds_the_weak_slots_now_of_the_asker_and_each_starter_who_cannot_play_now(snap):
    offer = ShortlistOffer(offer_id="o1", trade=_trade(6, [MALIK_WASHINGTON], 8, [GOFF]), fair=0.8,
                           needs={6: 0.9, 8: 0.8}, score=0.576)
    sheet = offer_sheet(offer, snap, NewsFeed(fetch=no_news))
    assert sheet["6.now"].text == (
        "For Bo Girds, the weak starting slots in week 6, of the players who can play: QB: Tyler Shough (QB17). "
        "Lamar Jackson is a starter who cannot play now. He is out with no return week on file, so he counts as back "
        "in week 14.")
    assert sheet["6.now"].players == ["Tyler Shough", "Lamar Jackson"]
    assert "8.now" not in sheet


def test_a_position_whose_depth_count_does_not_change_gets_no_depth_fact(snap):
    sheet = trade_fact_sheet(_trade(2, [JEANTY], 12, [HAMPTON]), snap)
    assert not [fid for fid in sheet if ".depth." in fid]
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    assert sorted(fid for fid in sheet if ".depth." in fid) == [
        "12.depth.rb", "12.depth.wr", "2.depth.rb", "2.depth.wr"]


def test_a_trade_that_drops_the_top_24_starter_count_from_four_to_three_gives_a_strength_fact_with_both_counts(snap):
    sheet = trade_fact_sheet(_trade(2, [JEANTY], 12, [HAMPTON]), snap)
    assert sheet["2.strength"].text == ("For All You Need Is Love, the starters at RB1, RB2, WR1, and WR2 with a "
                                        "position rank of 24 or better go from 4 to 3.")
    assert {"24", "4", "3"} <= set(sheet["2.strength"].numbers)
    assert "12.strength" not in sheet
    assert CLIENT.settings.strength_rank == 24


@pytest.fixture
def fa_snap(fixture_raw_dir, fixture_history_root, chart_week6):
    """The week 6 snapshot with the hand-set free agents of conftest. Bigsby RB51 is the best free agent at RB and
    Darren Waller TE9 the best at TE. No free agent at QB or WR has a position rank."""
    return four_week(build_snapshot(with_free_agents(load_raw(fixture_raw_dir)), fixture_history_root, chart_week6,
                          returns=load_returns(fixture_history_root.parent / "returns.json"), client=CLIENT))


def test_the_hole_fact_names_the_cause_and_the_best_free_agent_at_rb_with_his_rank(fa_snap):
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), fa_snap)
    assert sheet["2.hole.rb2"].text == ("For All You Need Is Love, the trade leaves RB2 short: Kendre Miller is "
                                        "RB55. Ashton Jeanty held RB2 before the trade. The best free agent at RB is "
                                        "Tank Bigsby, RB51.")
    assert sheet["2.hole.rb1"].text == ("For All You Need Is Love, the trade leaves RB1 short: Zach Charbonnet is "
                                        "out with no return week on file. Aaron Jones held RB1 before the trade. The "
                                        "best free agent at RB is Tank Bigsby, RB51.")
    assert {"2", "55", "51"} <= set(sheet["2.hole.rb2"].numbers)
    assert sheet["2.hole.rb2"].players == ["Kendre Miller", "Ashton Jeanty", "Tank Bigsby"]
    assert sheet["12.hole.wr2"].text == ("For Amon-Ra Dawg Your Team, the trade leaves WR2 short: DJ Moore is out "
                                         "with no return week on file. Garrett Wilson held WR2 before the trade. No "
                                         "free agent at WR has a position rank.")


def test_a_hole_with_no_free_agent_with_a_rank_gets_a_fact_that_says_so(snap):
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    assert sheet["2.hole.rb2"].text == ("For All You Need Is Love, the trade leaves RB2 short: Kendre Miller is "
                                        "RB55. Ashton Jeanty held RB2 before the trade. No free agent at RB has a "
                                        "position rank.")


def test_a_flex_hole_reads_the_position_of_the_player_who_holds_it(fa_snap):
    snap = fa_snap.model_copy(update={"returns": {**fa_snap.returns, ADAMS: 6, RICE: 6}})
    sheet = trade_fact_sheet(_trade(1, [ADAMS], 2, [ADDISON]), snap)
    assert sheet["1.hole.flex2"].text == ("For Brock ‘N’ Roll, the trade leaves FLEX2 short: Jordyn Tyson is WR44. "
                                          "Davante Adams held FLEX2 before the trade. No free agent at WR has a "
                                          "position rank.")


def test_an_empty_flex_hole_reads_the_best_free_agent_at_every_position_the_slot_allows(fa_snap):
    gives = [JONES, JEANTY, CHARBONNET, LOVE, MILLER, "10213", "8126", ADDISON, "12517"]
    sheet = trade_fact_sheet(_trade(2, gives, 12, ["NE"]), fa_snap)
    assert sheet["2.hole.flex1"].text == ("For All You Need Is Love, the trade leaves FLEX1 short: no player fills "
                                          "it. Tre Tucker held FLEX1 before the trade. The best free agent at RB, WR, "
                                          "or TE is Darren Waller, TE9.")
    assert "2.hole.flex2" not in sheet


def test_an_empty_flex_hole_picks_the_free_agent_with_the_most_lineup_value_not_the_best_rank_number(fa_snap):
    waller = "2505"
    weeks = dict(fa_snap.stats.weeks)
    for week, past in weeks.items():
        if waller in past.stats:
            weeks[week] = past.model_copy(update={
                "stats": {**past.stats, waller: {**past.stats[waller], "pts_half_ppr": 4.0}},
                "points": {**past.points, waller: 4.0} if waller in past.points else past.points})
    snap = fa_snap.model_copy(update={"stats": fa_snap.stats.model_copy(update={"weeks": weeks})})
    assert snap.position_rank(waller) == 27
    gives = [JONES, JEANTY, CHARBONNET, LOVE, MILLER, "10213", "8126", ADDISON, "12517"]
    sheet = trade_fact_sheet(_trade(2, gives, 12, ["NE"]), snap)
    assert sheet["2.hole.flex1"].text.endswith("The best free agent at RB, WR, or TE is Tank Bigsby, RB51.")


def test_the_hole_fact_never_says_replacement_floor_or_tier(fa_snap):
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), fa_snap)
    holes = [f.text for fid, f in sheet.items() if ".hole." in fid]
    assert holes and not any(FIT_BANNED.search(text) for text in holes)


WICKS, JACOBS, SMITH_NJIGBA = "9486", "5850", "9488"


def test_a_team_in_the_race_reads_the_need_for_points_now(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), snap)
    standing = tenth["standing"]
    assert standing.reason == ("Outside a playoff spot but still in the race, so you need points now, and this trade "
                               "adds some.")


def _two_wins_out(snap, roster_id: int, *, median_game: bool):
    """The snapshot with the roster two wins under the cut, for a client with or without the median game."""
    standings = [s.model_copy(update={"games_from_cut": -2}) if s.roster_id == roster_id else s
                 for s in snap.standings]
    return snap.model_copy(update={"standings": standings, "client": cpc_client(median_game=median_game)})


def test_with_the_median_game_two_wins_out_is_one_week_out_so_the_team_is_in_the_race(snap):
    assert team_race(_two_wins_out(snap, 10, median_game=True), 10) == "in_race"


def test_with_the_median_game_off_two_wins_out_is_two_weeks_out_so_the_team_is_out_of_the_race(snap):
    assert team_race(_two_wins_out(snap, 10, median_game=False), 10) == "out_of_race"


def test_a_team_in_a_playoff_spot_reads_a_lineup_gain_now(snap):
    third, _ = _reads(_trade(3, [WICKS], 5, [COOK]), snap)
    standing = third["standing"]
    assert standing.reason == "In a playoff spot, so you need points now, and this trade adds some."


def test_a_team_in_a_playoff_spot_reads_a_player_due_back_by_the_last_regular_season_week(snap):
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap.model_copy(update={"projections_ahead": None}))
    standing = third["standing"]
    assert standing.reason == ("In a playoff spot, so you need points by the playoffs, and Jacobs is due back before "
                               "them.")


def _with_bounds(snap, **bounds):
    return snap.model_copy(update={"as_of": snap.as_of.model_copy(update=bounds)})


def test_the_return_bet_reads_the_completed_week_bound_and_not_the_player_stat_bound(snap):
    snap = _with_bounds(snap.model_copy(update={"projections_ahead": None}), stats_through=7)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    standing = third["standing"]
    assert standing.reason == ("In a playoff spot, so you need points by the playoffs, and Jacobs is due back before "
                               "them.")


def test_the_lineup_value_of_a_player_due_back_reads_the_completed_week_bound_and_not_the_player_stat_bound(snap):
    snap = _with_bounds(snap.model_copy(update={"projections_ahead": {JACOBS: {7: 18.0}}}), stats_through=7)
    assert due_back_week(snap, JACOBS) == 7
    assert lineup_value(snap, JACOBS) == 18


def test_the_return_bet_of_a_known_games_week_reads_the_completed_week_bound(known_snap):
    snap = known_snap.model_copy(update={"projections_ahead": None, "returns": {JACOBS: 6}})
    assert (snap.as_of.stats_through, snap.as_of.completed_through) == (6, 5)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    standing = third["standing"]
    assert standing.reason == ("In a playoff spot, so you need points by the playoffs, and Jacobs is due back before "
                               "them.")


def _with_known_game(snap, player: str, **fields):
    """The snapshot with `fields` set on the player's stat line of the known-games week.

    The roster points come first in the points reader, so a points field sets his roster points too.
    """
    week_n = snap.stats.weeks[snap.as_of.stats_through]
    stats = {**week_n.stats, player: {**(week_n.stats.get(player) or {}), **fields}}
    points = {**week_n.points, player: fields["pts_half_ppr"]} if "pts_half_ppr" in fields else week_n.points
    weeks = {**snap.stats.weeks, week_n.week: week_n.model_copy(update={"stats": stats, "points": points})}
    return snap.model_copy(update={"stats": snap.stats.model_copy(update={"weeks": weeks})})


def _jacobs_back_in_week_6(known_snap, **fields):
    """The known-games snapshot with Jacobs due back in week 6, the trade week, and `fields` on his week 6 line."""
    snap = known_snap.model_copy(update={"returns": {JACOBS: 6}, "projections_ahead": {JACOBS: {6: 24.0, 7: 12.0}}})
    return _with_known_game(snap, JACOBS, **fields)


def test_a_player_due_back_in_the_trade_week_who_played_counts_for_his_recent_points_with_no_return_note(known_snap):
    snap = _jacobs_back_in_week_6(known_snap, gp=1.0, pts_half_ppr=21.0)
    assert due_back_week(snap, JACOBS) is None
    assert lineup_value(snap, JACOBS) == recent_points_per_game(snap, JACOBS) == 21
    third, eleventh = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    for side in (third, eleventh):
        assert "Jacobs" not in side["roster fit"].reason


def test_a_player_due_back_in_the_trade_week_with_no_game_yet_counts_for_his_projection_ahead(known_snap):
    snap = _jacobs_back_in_week_6(known_snap)
    assert due_back_week(snap, JACOBS) == 6
    assert lineup_value(snap, JACOBS) == 18


def test_a_known_game_keeps_a_later_return_week_and_the_rule_for_an_out_player_with_no_row(known_snap):
    played = _with_known_game(known_snap, JACOBS, gp=1.0, pts_half_ppr=21.0)
    assert due_back_week(played.model_copy(update={"returns": {JACOBS: 7}}), JACOBS) == 7
    assert played.players[JACOBS].injury_status == "NA"
    assert due_back_week(played.model_copy(update={"returns": {}}), JACOBS) == 14


def test_a_known_game_ends_the_trend_exemption_of_a_player_due_back_in_the_trade_week(known_snap):
    before = _jacobs_back_in_week_6(known_snap)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), before)
    assert "Josh Jacobs is due back, so his use does not count." in third[TREND].reason
    played = _jacobs_back_in_week_6(known_snap, gp=1.0, pts_half_ppr=21.0, off_snp=50.0, rec_tgt=4.0)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), played)
    assert "due back" not in third[TREND].reason
    assert snap_share(played.stats, JACOBS, 6).weeks_used == [6]


def test_a_known_game_ends_the_return_bet_of_a_player_due_back_in_the_trade_week(known_snap):
    played = _jacobs_back_in_week_6(known_snap, gp=1.0, pts_half_ppr=0.0).model_copy(
        update={"projections_ahead": None})
    assert not _return_bet(played, JACOBS)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), played)
    assert "Jacobs" not in third["standing"].reason


def test_the_player_stat_readers_read_the_player_stat_bound_and_not_the_completed_week_bound(snap):
    moved = _with_bounds(snap, completed_through=0)
    for pid in (COLLINS, CROSKEY, MCCAFFREY):
        assert recent_points_per_game(moved, pid) == recent_points_per_game(snap, pid)
    trade = _trade(4, [COLLINS, CROSKEY], 3, [MCCAFFREY])
    for before, after in zip(_reads(trade, snap), _reads(trade, moved)):
        fit_after, fit_before = after["roster fit"], before["roster fit"]
        assert _without_numbers(fit_after.reason) == _without_numbers(fit_before.reason)
        assert after[TREND] == before[TREND]


def _without_numbers(reason: str) -> str:
    """The reason with each number cut out, such as a count of the players in the top N, and each plural with it."""
    return re.sub(r"\b(QB|RB|WR|TE)s\b", r"\1", re.sub(r"\d+", "", reason))


def test_the_player_stat_readers_of_a_known_games_week_read_its_games(known_snap):
    at_week_5 = _with_bounds(known_snap, stats_through=5)
    assert recent_points_per_game(known_snap, MCCAFFREY) == Decimal("19.025")
    assert recent_points_per_game(at_week_5, MCCAFFREY) == Decimal("17.625")
    trade = _trade(4, [COLLINS, CROSKEY], 3, [MCCAFFREY])
    assert _reads(trade, known_snap) != _reads(trade, at_week_5)
    assert snap_share(known_snap.stats, ODUNZE, 6).weeks_used == [5, 6]
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), known_snap)
    assert f"Odunze plays {snap_share(known_snap.stats, ODUNZE, 6).percent}% of the snaps" in first[TREND].reason
    sheet = trade_fact_sheet(_trade(1, [WATSON], 4, [ODUNZE]), known_snap)
    assert ("Player stats run through the known games of week 6. The record runs through week 5."
            in sheet["trade.week"].text)
    assert "Every stat" not in sheet["trade.week"].text
    equal = trade_fact_sheet(_trade(1, [WATSON], 4, [ODUNZE]), at_week_5)
    assert "Every stat runs through week 5." in equal["trade.week"].text


def _collins_week_6(points: float | None):
    """An edit of the raw data that gives Collins `points` in week 6, or no week 6 line at all for None."""
    def edit(raw):
        if points is None:
            raw.stats = [row for row in raw.stats if row.player_id != COLLINS]
        for row in raw.stats:
            if row.player_id == COLLINS:
                row.stats["pts_half_ppr"] = points
        for entry in raw.matchups:
            players_points = entry.players_points or {}
            if COLLINS in players_points:
                if points is None:
                    del players_points[COLLINS]
                else:
                    players_points[COLLINS] = points
    return edit


def _lineup_points(snap, roster_id: int) -> Decimal:
    roster = snap.rosters[roster_id]
    return sum((lineup_value(snap, pid) for pid in best_lineup(roster, snap.roster_positions, snap)), Decimal(0))


def test_a_30_point_known_game_counts_in_the_recent_points_per_game_and_moves_the_best_lineup(
        fixture_raw_dir, fixture_history_root, chart_week6):
    big = _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, _collins_week_6(30.0))
    none = _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, _collins_week_6(None))
    assert recent_points_per_game(big, COLLINS) == Decimal("21.8")
    assert recent_points_per_game(none, COLLINS) == Decimal("17.7")
    assert COLLINS in best_lineup(big.rosters[4], big.roster_positions, big)
    assert _lineup_points(big, 4) - _lineup_points(none, 4) == Decimal("4.1")


def _no_week_6_line(player_id: str):
    """An edit of the raw data that takes out the week 6 stat line and the week 6 points of the player."""
    def edit(raw):
        raw.stats = [row for row in raw.stats if row.player_id != player_id]
        for entry in raw.matchups:
            (entry.players_points or {}).pop(player_id, None)
    return edit


def test_a_player_with_no_known_game_keeps_his_points_per_game_and_no_zero_game(
        snap, fixture_raw_dir, fixture_history_root, chart_week6):
    known = _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, _no_week_6_line(MCCAFFREY))
    assert known.as_of.stats_through == 6
    assert recent_points_per_game(known, MCCAFFREY) == recent_points_per_game(snap, MCCAFFREY) == Decimal("17.625")
    assert points_per_game(known.stats, MCCAFFREY, 6) == points_per_game(snap.stats, MCCAFFREY, 5)


def test_trend_reads_the_known_game_shares_and_names_no_week(known_snap, snap):
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), known_snap)
    trend = first[TREND]
    assert "Odunze plays 97% of the snaps (up)" in trend.reason
    assert "week" not in trend.reason


NABERS = "11632"


def _no_snaps_in_the_game_of(player_id: str):
    """An edit of the raw data that takes the snap counts off every week 6 line of the game of the player.

    Sleeper posts a Sunday game so on Sunday night: targets, points, and red zone touches, but no snaps.
    """
    def edit(raw):
        game = next(row.game_id for row in raw.stats if row.player_id == player_id)
        for row in raw.stats:
            if row.game_id == game:
                for key in ("off_snp", "tm_off_snp"):
                    row.stats.pop(key, None)
    return edit


def test_a_known_game_with_no_snap_count_leaves_the_snap_share_at_the_games_before(
        snap, known_snap, fixture_raw_dir, fixture_history_root, chart_week6):
    pending = _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, _no_snaps_in_the_game_of(NABERS))
    assert pending.as_of.known_games.pending == {"snaps": 1}
    assert snap_share(pending.stats, NABERS, 6) == snap_share(snap.stats, NABERS, 5)
    assert snap_share(pending.stats, NABERS, 6).weeks_used == [4, 5]
    assert target_share(pending.stats, NABERS, 6) == target_share(known_snap.stats, NABERS, 6)
    assert target_share(pending.stats, NABERS, 6).weeks_used == [5, 6]
    assert recent_points_per_game(pending, NABERS) == recent_points_per_game(known_snap, NABERS)
    assert recent_points_per_game(pending, NABERS) != recent_points_per_game(snap, NABERS)
    assert red_zone(pending.stats, NABERS, 6) == red_zone(known_snap.stats, NABERS, 6)


def test_the_trend_reason_gives_each_share_of_its_own_weeks_when_the_snaps_are_pending(
        fixture_raw_dir, fixture_history_root, chart_week6):
    pending = _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, _no_snaps_in_the_game_of(NABERS))
    eighth, _ = _reads(_trade(8, [NABERS], 1, [WATSON]), pending)
    snap, target = snap_share(pending.stats, NABERS, 6), target_share(pending.stats, NABERS, 6)
    assert (snap.weeks_used, target.weeks_used) == ([4, 5], [5, 6])
    assert (f"Nabers plays {snap.percent}% of the snaps (up), sees {target.percent}% of the targets (up)"
            in eighth[TREND].reason)


def test_a_known_game_with_snap_counts_moves_the_snap_share(snap, known_snap):
    assert known_snap.as_of.known_games.pending == {}
    assert snap_share(known_snap.stats, NABERS, 6).weeks_used == [5, 6]
    assert snap_share(known_snap.stats, NABERS, 6) != snap_share(snap.stats, NABERS, 5)


def test_the_wopr_window_of_a_known_games_week_reads_the_trade_week_row_when_the_file_has_it(known_snap):
    with_week_6 = known_snap.model_copy(update={"wopr": {NABERS: {3: 40, 4: 40, 5: 50, 6: 60}}})
    assert _wopr(with_week_6, NABERS).weeks_used == [5, 6]
    assert _wopr(with_week_6, NABERS).value == 55


def test_the_wopr_window_of_a_known_games_week_ends_at_the_week_before_when_the_file_lacks_the_trade_week(known_snap):
    without_week_6 = known_snap.model_copy(update={"wopr": {NABERS: {2: 40, 3: 40, 4: 50, 5: 60}}})
    assert _wopr(without_week_6, NABERS).weeks_used == [4, 5]
    assert _wopr(without_week_6, NABERS).direction == "up"


EVANS, W_ROBINSON = "2216", "8126"


def test_the_trend_reads_a_week_n_wopr_row_when_the_file_has_it_and_ends_a_week_before_without_it(known_snap):
    with_row = known_snap.model_copy(update={"wopr": {EVANS: {3: 40, 4: 40, 5: 55, 6: 55},
                                                      W_ROBINSON: {week: 50 for week in range(1, 7)}}})
    without_row = known_snap.model_copy(update={"wopr": {EVANS: {2: 40, 3: 40, 4: 55, 5: 55},
                                                         W_ROBINSON: {week: 50 for week in range(1, 6)}}})
    trade = _trade(1, [EVANS], 2, [W_ROBINSON])
    _, second_with = _reads(trade, with_row)
    _, second_without = _reads(trade, without_row)
    assert second_without[TREND].reason.endswith("the receivers you get gain WOPR, a mix of target share and "
                                                 "air yards share.")
    assert (_wopr(with_row, EVANS).weeks_used, _wopr(with_row, EVANS).value) == ([5, 6], 55)
    assert (_wopr(without_row, EVANS).weeks_used, _wopr(without_row, EVANS).value) == ([4, 5], 55)
    assert second_with[TREND].reason.endswith("the receivers you get gain WOPR, a mix of target share and "
                                                         "air yards share.")


def test_a_team_in_a_playoff_spot_reads_a_lineup_loss_now_for_a_player_with_no_return_week(snap):
    third, _ = _reads(_trade(3, [MCCAFFREY], 10, [SAQUON]), snap)
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade gives some up for Barkley, "
        "who has no return week on file.")


def test_a_team_in_a_playoff_spot_reads_a_lineup_loss_now_for_a_player_due_back_after_the_playoffs_start(snap):
    snap = snap.model_copy(update={"returns": {SAQUON: 16}})
    third, _ = _reads(_trade(3, [MCCAFFREY], 10, [SAQUON]), snap)
    standing = third["standing"]
    assert "is not due back before the playoffs" in standing.reason


def test_a_team_out_of_the_race_reads_that_it_gets_the_highest_value_player_in_the_trade(snap):
    fourth, _ = _reads(_trade(4, [COLLINS], 3, [MCCAFFREY]), snap)
    standing = fourth["standing"]
    assert standing.reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, and you get him.")


def test_a_team_out_of_the_race_reads_that_it_gives_the_highest_value_player_for_a_lineup_gain_now(snap):
    snap = _with_values(snap, {SMITH_NJIGBA: 20.0})
    fourth, _ = _reads(_trade(4, [COLLINS], 3, [SMITH_NJIGBA]), snap)
    standing = fourth["standing"]
    assert standing.reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, but you give him up for "
        "points now.")


def test_the_measures_read_in_order(snap):
    for side in _reads(_trade(10, [SAQUON], 5, [COOK]), snap):
        assert list(side) == [
            ROSTER_FIT, STANDING, TREND, INJURY, UPSIDE, SUPERSTAR, HANDCUFF, SCHEDULE, CONSOLIDATION]
        assert list(side) == ["roster fit", "standing", "trend and usage", "injury", "upside", "superstar",
                              "handcuff", "schedule", "consolidation"]


def test_the_consolidation_measure_reads_a_side_that_gets_fewer_players_and_one_that_gets_more(snap):
    more, fewer = _reads(_trade(4, [COLLINS], 12, [KINCAID, WILSON]), snap)
    assert fewer[CONSOLIDATION].reason == (
        "It gets fewer players than it gives, so its points sit in fewer players and it frees roster room. "
        "It gets the top player in the trade.")
    assert more[CONSOLIDATION].reason == (
        "It gets more players than it gives, so its points spread over more players and it needs roster room. "
        "It gives the top player in the trade.")
    assert not fewer[CONSOLIDATION].silent and not more[CONSOLIDATION].silent


def test_the_consolidation_measure_is_silent_when_each_side_gets_as_many_players_as_it_gives(snap):
    for side in _reads(_trade(4, [COLLINS], 12, [KINCAID]), snap):
        assert side[CONSOLIDATION].silent
        assert side[CONSOLIDATION].reason == "It gets as many players as it gives."


def test_the_consolidation_measure_writes_a_fact_and_moves_nothing(snap):
    trade = _trade(4, [COLLINS], 12, [KINCAID, WILSON])
    facts = team_facts(trade, snap)
    assert facts["12.measure.consolidation"].text.startswith("The consolidation measure for ")
    assert "4.measure.consolidation" in facts
    assert "12.measure.consolidation" not in team_facts(_trade(4, [COLLINS], 12, [KINCAID]), snap)


VELE, TUTEN = "11834", "12490"


def _before_the_jacobs_trade(snap):
    """The snapshot with rosters 11 and 12 set back to before the trade. The saved rosters show the league after it."""
    rosters = dict(snap.rosters)
    rosters[11] = [pid for pid in rosters[11] if pid not in (JACOBS, VELE)] + [TUTEN, WILSON]
    rosters[12] = [pid for pid in rosters[12] if pid not in (TUTEN, WILSON)] + [JACOBS, VELE]
    return snap.model_copy(update={"rosters": rosters})


def _in_a_playoff_spot(snap, roster_id: int):
    """The snapshot with the roster moved to the sixth playoff spot, at the record of the team it moves past.

    Each standing gets its rank, its playoff spot, and its games from the cut again, as the standings builder sets them.
    """
    ranked = sorted(snap.standings, key=lambda s: s.rank)
    team = next(s for s in ranked if s.roster_id == roster_id)
    sixth = ranked[5]
    others = [s for s in ranked if s.roster_id != roster_id]
    moved = team.model_copy(update={"wins": sixth.wins, "losses": sixth.losses, "points_for": sixth.points_for + 1})
    order = others[:5] + [moved] + others[5:]
    cut_wins = order[5].wins
    standings = [s.model_copy(update={"rank": i + 1, "in_playoffs": i < 6, "games_from_cut": s.wins - cut_wins})
                 for i, s in enumerate(order)]
    return snap.model_copy(update={"standings": standings})


def test_the_jacobs_trade_in_a_playoff_spot_reads_a_bet_on_jacobs_back_in_week_7(snap):
    snap = _in_a_playoff_spot(_before_the_jacobs_trade(snap), 11)
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), snap)
    standing = eleventh["standing"]
    assert "Jacobs is due back before them" in standing.reason


def test_the_jacobs_trade_reads_no_bet_on_jacobs_for_a_team_in_the_race(snap):
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), _before_the_jacobs_trade(snap))
    assert eleventh[STANDING].reason.startswith("Outside a playoff spot but still in the race")
    assert "Jacobs" not in eleventh[STANDING].reason


MAHOMES, LAMAR = "4046", "4881"


def test_a_lineup_change_below_the_fit_threshold_is_no_loss_for_the_highest_value_player(
        fixture_raw_dir, fixture_history_root, chart_week6):
    snap = build_snapshot(load_raw(fixture_raw_dir), fixture_history_root, chart_week6, trade_week=7, client=CLIENT)
    rosters = dict(snap.rosters)
    rosters[7] = [pid for pid in rosters[7] if pid not in (MAHOMES, B_ROBINSON)] + [LAMAR]
    rosters[6] = [pid for pid in rosters[6] if pid != LAMAR] + [MAHOMES, B_ROBINSON]
    snap = _with_status(snap.model_copy(update={"rosters": rosters}), LAMAR, None)
    _, seventh = _reads(_trade(6, [MAHOMES, B_ROBINSON], 7, [LAMAR]), snap)
    fit = seventh["roster fit"]
    assert fit.reason == ("You keep 1 QB in the top 24 and go from 2 RBs in the top 36 to 3, and you get the better "
                          "player.")


ODUNZE, WATSON, RICE = "11620", "8167", "10229"


def test_trend_reads_the_rising_player_and_the_falling_player_with_the_players_it_gets_first(snap):
    first, fourth = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    assert first["trend and usage"].reason == (
        "Odunze plays 93% of the snaps (up), sees 25% of the targets (up), and averages 6.1 air yards per target; "
        "Watson plays 74% of the snaps (down), sees 25% of the targets (down), and averages 14.0 air yards per target.")
    assert fourth["trend and usage"].reason == (
        "Watson plays 74% of the snaps (down), sees 25% of the targets (down), and averages 14.0 air yards per target; "
        "Odunze plays 93% of the snaps (up), sees 25% of the targets (up), and averages 6.1 air yards per target.")


def test_trend_reads_each_share_when_the_shares_point_both_ways(snap):
    _, fourth = _reads(_trade(1, [WATSON, RICE], 4, [ODUNZE]), snap)
    assert fourth["trend and usage"].reason == (
        "Watson plays 74% of the snaps (down), sees 25% of the targets (down), and averages 14.0 air yards per target; "
        "Rice plays 41% of the snaps (down), sees 31% of the targets (up), and averages 3.7 air yards per target; "
        "Odunze plays 93% of the snaps (up), sees 25% of the targets (up), and averages 6.1 air yards per target.")


CHASE, LOVE, M_WASHINGTON = "7564", "13287", "11610"


def test_trend_reason_gives_the_moved_shares_of_each_player_in_the_chase_trade(snap):
    _, sixth = _reads(_trade(2, [CHASE, LOVE], 6, [M_WASHINGTON]), snap)
    trend = sixth["trend and usage"]
    assert trend.reason == (
        "Chase plays 52% of the snaps (down), sees 19% of the targets (down), and averages 5.8 air yards per target; "
        "Love plays 47% of the snaps (down), takes 70% of the carries, and sees 3% of the targets (down); "
        "Washington plays 83% of the snaps, sees 65% of the targets (up), and averages 5.3 air yards per target.")


def test_trend_reason_gives_each_share_of_its_own_weeks_and_names_no_week(snap):
    week5 = snap.stats.weeks[5]
    stats = {**week5.stats, CHASE: {**week5.stats[CHASE], "tm_off_snp": 0.0}}
    weeks = {**snap.stats.weeks, 5: week5.model_copy(update={"stats": stats})}
    snap = snap.model_copy(update={"stats": snap.stats.model_copy(update={"weeks": weeks})})
    _, sixth = _reads(_trade(2, [CHASE], 6, [M_WASHINGTON]), snap)
    assert sixth["trend and usage"].reason == (
        "Chase plays 54% of the snaps (down), sees 19% of the targets (down), and averages 5.8 air yards per target; "
        "Washington plays 83% of the snaps, sees 65% of the targets (up), and averages 5.3 air yards per target.")


def test_trend_reason_gives_a_clause_with_no_mark_to_a_player_with_flat_shares(snap):
    _, fourth = _reads(_trade(1, [WATSON, HARVEY], 4, [ODUNZE]), snap)
    reason = fourth["trend and usage"].reason
    assert "Watson plays 74% of the snaps (down)" in reason
    assert "Odunze plays 93% of the snaps (up)" in reason
    assert "Harvey plays 41% of the snaps, takes 22% of the carries, and sees 31% of the targets;" in reason


HARVEY, KAMARA = "12489", "4035"


def test_the_trend_reads_red_zone_use_when_every_share_is_flat(snap):
    first, _ = _reads(_trade(1, [HARVEY], 9, [KAMARA]), snap)
    assert first["trend and usage"].reason == (
        "Kamara plays 34% of the snaps, takes 36% of the carries, and sees 16% of the targets; "
        "Harvey plays 41% of the snaps, takes 22% of the carries, and sees 31% of the targets; "
        "the shares are flat, and the players you get have more red-zone use.")


J_WILLIAMS, M_WILSON = "8148", "10232"


def _with_wopr(snap, woprs: dict[str, list[int | None]]):
    """The snapshot with hand-set WOPR for weeks 2 to 5. A None leaves that week out, as a missing row of the file."""
    wopr = {pid: {week: value for week, value in zip(range(2, 6), values) if value is not None}
            for pid, values in woprs.items()}
    return snap.model_copy(update={"wopr": wopr})


def test_the_trend_reads_wopr_up_before_red_zone_use_when_every_share_is_flat(snap):
    snap = _with_wopr(snap, {J_WILLIAMS: [40, 40, 55, 55], M_WILSON: [50] * 4})
    fourth, fifth = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert fifth["trend and usage"].reason == (
        "Williams plays 94% of the snaps, sees 18% of the targets, and averages 10.8 air yards per target; "
        "Wilson plays 88% of the snaps, sees 33% of the targets, and averages 4.8 air yards per target; "
        "the shares are flat, and the receivers you get gain WOPR, a mix of target share and air yards share.")
    assert fourth["trend and usage"].reason.endswith(
        "the shares are flat, and the receivers you give gain WOPR, a mix of target share and air yards share.")


def test_a_flat_wopr_reads_red_zone_use(snap):
    snap = _with_wopr(snap, {J_WILLIAMS: [40, 40, 47, 47], M_WILSON: [50] * 4})
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert fourth["trend and usage"].reason.endswith(
        "the shares are flat, and the players you get have more red-zone use.")


def test_a_wopr_that_points_both_ways_reads_red_zone_use(snap):
    snap = _with_wopr(snap, {J_WILLIAMS: [40, 40, 55, 55], M_WILSON: [40, 40, 55, 55]})
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert fourth["trend and usage"].reason.endswith(
        "the shares are flat, and the players you get have more red-zone use.")


@pytest.mark.parametrize("woprs", [[None, 40, 55, 55], [40, None, 55, 55], [40, 40, 55, None]])
def test_a_wopr_with_no_value_at_either_end_of_the_window_reads_red_zone_use(snap, woprs):
    snap = _with_wopr(snap, {J_WILLIAMS: woprs, M_WILSON: [50] * 4})
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert "red-zone use" in fourth["trend and usage"].reason


def test_a_stats_outage_keeps_wopr_out_of_the_trend_read(snap):
    week3 = snap.stats.weeks[3].model_copy(update={"stats": {}})
    stats = snap.stats.model_copy(update={"weeks": {**snap.stats.weeks, 3: week3}})
    snap = _with_wopr(snap.model_copy(update={"stats": stats}), {J_WILLIAMS: [40, 40, 55, 55], M_WILSON: [50] * 4})
    snap.wopr[J_WILLIAMS][1] = 40
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert "WOPR" not in fourth["trend and usage"].reason


def test_a_running_backs_wopr_is_never_read(snap):
    snap = _with_wopr(snap, {HARVEY: [10] * 4, KAMARA: [10, 10, 30, 30]})
    first, _ = _reads(_trade(1, [HARVEY], 9, [KAMARA]), snap)
    assert first["trend and usage"].reason.endswith(
        "the shares are flat, and the players you get have more red-zone use.")


NO_REPORT_NOTE = "The injury report is not available, so no count of report weeks ran."


def test_injury_reads_a_player_out_now_with_no_return_week(snap):
    third, tenth = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third[INJURY].reason == NO_REPORT_NOTE
    assert tenth[INJURY].reason == "The injury report is not available, so no count of report weeks ran."


def test_injury_names_the_return_week_of_a_player_out_now(slow_snap):
    snap = slow_snap.model_copy(update={"returns": {SAQUON: 9}})
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third[INJURY].reason == "Barkley is out until week 9. Saquon Barkley has no injury report count on file."


@pytest.mark.parametrize("week", [7, 8])
def test_injury_names_a_return_week_inside_the_return_window_and_the_missing_report_count(slow_snap, week):
    snap = slow_snap.model_copy(update={"returns": {SAQUON: week}})
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third[INJURY].reason == (
        f"Barkley is out until week {week}. Saquon Barkley has no injury report count on file.")
    assert third[HANDCUFF].reason.endswith("Saquon Barkley has no handcuff check on file.")
    assert [read.reason for read in third.values() if "id map" in read.reason or "chart" in read.reason] == []


OLAVE, OLAVE_GSIS, MEYERS = "8144", "00-0037239", "5947"


def _with_report_weeks(snap, gsis: str, weeks: list[int]):
    injuries = {**snap.injuries, gsis: {**snap.injuries[gsis], **{week: "Questionable" for week in weeks}}}
    return snap.model_copy(update={"injuries": injuries})


def test_injury_never_reads_a_count_of_report_weeks(slow_snap):
    third, _ = _reads(_trade(3, [MEYERS], 2, [OLAVE]), _with_report_weeks(slow_snap, OLAVE_GSIS, [3, 4]))
    assert third[INJURY].silent


def test_the_injury_report_of_a_known_games_week_ends_at_the_completed_week(known_snap):
    assert known_snap.as_of.stats_through == 6
    assert known_snap.as_of.completed_through == 5
    weeks = {3: "Questionable", 4: "Questionable", 6: "Questionable"}
    snap = known_snap.model_copy(update={"id_map": {OLAVE: OLAVE_GSIS}, "injuries": {OLAVE_GSIS: weeks}})
    trade = _trade(3, [MEYERS], 2, [OLAVE])
    third, _ = _reads(trade, snap)
    assert third[INJURY].silent
    assert trade_fact_sheet(trade, snap)[f"{OLAVE}.injury"].text == "Chris Olave is listed Questionable for week 6."


def test_injury_without_the_injury_report_says_no_count_ran(snap):
    third, _ = _reads(_trade(3, [MEYERS], 2, [OLAVE]), snap)
    assert "The injury report is not available" in third["injury"].reason


GOLDEN, GOLDEN_GSIS, FREIERMUTH_GSIS = "12501", "00-0040667", "00-0036894"

THE_RULE_CASES = {
    "sleeper out with no returns row and no trade week report never counts":
        (("Out", None, {}), ("IR", None, {}), "Freiermuth is out with no return week on file."),
    "trade week report Doubtful counts":
        ((None, None, {6: "Questionable"}), (None, None, {6: "Doubtful"}), "Freiermuth is doubtful in week 6."),
    "trade week report Questionable never counts":
        ((None, None, {6: "Questionable"}), (None, None, {6: "Questionable"}), None),
    "trade week report Out with no near return counts":
        ((None, None, {6: "Questionable"}), ("Out", None, {6: "Out"}), "Freiermuth is out with no return week on file."),
    "trade week report Out with a near return never counts":
        (("Out", 7, {6: "Out"}), (None, None, {6: "Doubtful"}), "Freiermuth is doubtful in week 6."),
    "sleeper IR with no near return counts":
        (("IR", None, {}), (None, None, {}), "Golden is out with no return week on file."),
    "a count of past report weeks alone never counts":
        ((None, None, {week: "Questionable" for week in range(1, 6)}), ("IR", None, {}),
         "Freiermuth is out with no return week on file."),
}


@pytest.mark.parametrize("first, second, reason", THE_RULE_CASES.values(), ids=THE_RULE_CASES.keys())
def test_injury_counts_only_an_out_or_doubtful_of_the_trade_week_and_a_sleeper_out_of_no_near_return(
        slow_snap, first, second, reason):
    returns = {pid: week for pid, (_, week, _) in ((GOLDEN, first), (FREIERMUTH, second)) if week is not None}
    snap = slow_snap.model_copy(update={
        "returns": returns,
        "injuries": {GOLDEN_GSIS: first[2], FREIERMUTH_GSIS: second[2]}})
    snap = _with_status(_with_status(snap, GOLDEN, first[0]), FREIERMUTH, second[0])
    third, _ = _reads(_trade(3, [DIGGS], 6, [GOLDEN, FREIERMUTH]), snap)
    if reason is None:
        assert third[INJURY].silent
    else:
        assert third[INJURY].reason == reason


GOLDEN_NAME = "Matthew Golden"
STALE_OUT = f"{GOLDEN_NAME}'s Sleeper status is Out from the last game, and the NFL report of week 6 has no game status yet."
THE_FACT_CASES = {
    "a stale sleeper out with no trade week row says the status is from the last game":
        ("Out", None, {}, {}, STALE_OUT, STALE_OUT),
    "a stale sleeper out with a practice row gives the practice status":
        ("Out", None, {}, {6: "Limited Participation in Practice"},
         f"{GOLDEN_NAME} was a limited participant in practice in week 6.",
         f"{GOLDEN_NAME} was a limited participant in practice in week 6."),
    "a trade week Questionable is a plain status":
        (None, None, {6: "Questionable"}, {},
         f"{GOLDEN_NAME} is listed Questionable for week 6.", f"{GOLDEN_NAME} is listed Questionable for week 6."),
    "a trade week Doubtful counts":
        (None, None, {6: "Doubtful"}, {},
         f"{GOLDEN_NAME} is doubtful in week 6.", f"{GOLDEN_NAME} is doubtful in week 6."),
    "a sleeper IR with no near return counts":
        ("IR", None, {}, {},
         f"{GOLDEN_NAME} is out with no return week on file.", f"{GOLDEN_NAME} is out with no return week on file."),
    "past report weeks alone give no count":
        (None, None, {week: "Questionable" for week in range(1, 6)}, {},
         f"{GOLDEN_NAME} has no injury status now.", f"{GOLDEN_NAME} is not out now."),
}


@pytest.mark.parametrize("status, back, report, practice, trade_text, sell_text", THE_FACT_CASES.values(),
                         ids=THE_FACT_CASES.keys())
def test_the_injury_facts_name_only_an_out_or_doubtful_and_the_practice_status_of_the_trade_week(
        slow_snap, status, back, report, practice, trade_text, sell_text):
    snap = slow_snap.model_copy(update={
        "returns": {} if back is None else {GOLDEN: back},
        "injuries": {GOLDEN_GSIS: report},
        "practice": {GOLDEN_GSIS: practice}})
    snap = _with_status(snap, GOLDEN, status)
    trade = trade_fact_sheet(_trade(3, [DIGGS], 6, [GOLDEN]), snap)
    assert trade[f"{GOLDEN}.injury"].text == trade_text
    assert sell_sheet(snap, 6)[f"{GOLDEN}.injury"].text == sell_text


def _out_for_season(snap, *players: str):
    """The snapshot with each player marked `season` in the returns file."""
    return snap.model_copy(update={"out_for_season": {*snap.out_for_season, *players}})


def test_injury_reads_a_player_out_for_the_season(snap):
    snap = _out_for_season(_with_status(snap, SAQUON, None), SAQUON)
    third, tenth = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third["injury"].reason == "Barkley is out for the season."
    assert tenth[INJURY].reason == "The injury report is not available, so no count of report weeks ran."


def test_injury_names_the_season_mark_before_the_no_near_return_check(snap):
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), _out_for_season(snap, SAQUON))
    assert third["injury"].reason == "Barkley is out for the season."


def test_a_player_on_ir_with_no_season_mark_is_not_out_for_the_season(snap):
    snap = _with_status(snap, SAQUON, "IR")
    assert SAQUON not in snap.out_for_season
    assert due_back_week(snap, SAQUON) == CLIENT.settings.return_by_week
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third["injury"].reason == "Barkley is out with no return week on file."


def test_a_player_out_for_the_season_is_never_due_back_or_a_return_bet(snap):
    snap = _out_for_season(snap.model_copy(update={"returns": {SAQUON: 9}}), SAQUON)
    assert due_back_week(snap, SAQUON) is None
    assert not _return_bet(snap, SAQUON)
    assert lineup_value(snap, SAQUON) == 0


def test_injury_names_the_return_week_of_a_player_due_back_after_the_return_window(snap):
    snap = _with_values(_before_the_jacobs_trade(snap).model_copy(update={"returns": {JACOBS: 10}}), {JACOBS: 0.5})
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), snap)
    assert eleventh[INJURY].reason == "Jacobs is out until week 10."


STAR, BURDEN, PURDY, BURROW = "12507", "12519", "8183", "6770"

NO_UPSIDE = "No player it gets is a top player out now or gets more work."


def test_a_side_that_gets_a_star_out_now_with_no_return_week_reads_the_upside(snap):
    fourth, twelfth = _reads(_trade(4, [COLLINS], 12, [STAR]), _with_status(snap, STAR, "Out"))
    assert fourth["upside"].reason == "Hampton is a top RB, out now with no return week on file."
    assert twelfth["upside"].reason == NO_UPSIDE


def test_a_side_that_gives_a_star_return_bet_reads_no_upside_for_him(snap):
    _, twelfth = _reads(_trade(4, [COLLINS], 12, [STAR]), _with_status(snap, STAR, "Out"))
    assert twelfth["upside"].reason == NO_UPSIDE


def test_a_side_that_gets_a_star_out_for_the_season_reads_no_upside(snap):
    snap = _out_for_season(_with_status(snap, STAR, "Out"), STAR)
    fourth, _ = _reads(_trade(4, [COLLINS], 12, [STAR]), snap)
    assert fourth["upside"].reason == NO_UPSIDE
    assert fourth["injury"].reason == "Hampton is out for the season."


def test_a_rb_13th_at_his_position_is_no_star_return_bet(snap):
    snap = _with_values(_with_status(snap, STAR, "Out"), {STAR: 2.0})
    fourth, _ = _reads(_trade(4, [COLLINS], 12, [STAR]), snap)
    assert CLIENT.settings.star_rank_by_position["RB"] == 12
    assert fourth[UPSIDE].reason == NO_UPSIDE
    assert fourth["injury"].reason == NO_REPORT_NOTE


def test_a_qb_4th_at_his_position_and_47th_on_the_chart_is_a_star_return_bet(snap):
    off_chart = [pid for pid in sorted(snap.players) if pid not in snap.chart.values]
    qb = next(pid for pid in off_chart if snap.players[pid].position == "QB")
    others = [pid for pid in off_chart if snap.players[pid].position in ("RB", "WR", "TE")][:21]
    snap = _with_values(snap, {LAMAR: 1.0, qb: 2.0, **{pid: 2.0 for pid in others}})
    assert 1 + sum(1 for value in snap.chart.values.values() if value > 1.0) == 47
    seventh, _ = _reads(_trade(7, [MAHOMES], 6, [LAMAR]), snap)
    assert seventh["upside"].reason == "Jackson is a top QB, out now with no return week on file."


@pytest.mark.parametrize("mark, out", [
    (lambda snap: _out_for_season(snap, BURDEN), "out for the season"),
    (lambda snap: _with_status(snap, BURDEN, "Out"), "out"),
])
def test_a_side_that_gets_a_player_whose_teammate_is_out_and_whose_use_points_up_reads_the_upside(snap, mark, out):
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), mark(snap))
    assert first["upside"].reason == f"Odunze gets more work while Burden is {out}."


def test_a_player_out_for_the_season_is_never_an_opportunity(snap):
    snap = _out_for_season(snap, BURDEN, ODUNZE)
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    assert first[UPSIDE].reason == NO_UPSIDE


def test_a_qb_with_a_flat_target_share_and_wopr_reads_no_upside_from_snaps(snap):
    players = {**snap.players, BURROW: snap.players[BURROW].model_copy(update={"nfl_team": "SF"})}
    snap = _out_for_season(snap.model_copy(update={"players": players}), BURROW)
    assert snap.usage_shares(PURDY)[0].direction == "up"
    _, third = _reads(_trade(1, [PURDY], 3, [WICKS]), snap)
    assert third["upside"].reason == NO_UPSIDE


MITCHELL, HAMPTON, VIDAL = "9511", "12507", "11647"

LAC_IDS = {MITCHELL: "00-0038454", HAMPTON: "00-0040666", VIDAL: "00-0039391"}


LAC_THIN = {3: 4.0, 4: 4.0, 5: 4.0}


def _lac_snap(slow_snap):
    """The week 5 bound snapshot with the LAC gsis_ids, and Mitchell at 15% of the carries."""
    return with_carries(_with_ids(slow_snap, LAC_IDS), MITCHELL, LAC_THIN)


def _with_ids(snap, ids: dict[str, str]):
    return snap.model_copy(update={"id_map": {**snap.id_map, **ids}})


def test_a_handcuff_with_a_chart_row_reads_as_a_handcuff(slow_snap):
    snap = _with_values(_lac_snap(slow_snap), {MITCHELL: 10.0})
    twelfth, eleventh = _reads(_trade(12, [POLLARD], 11, [MITCHELL]), snap)
    handcuff = twelfth["handcuff"]
    assert handcuff.reason == "Mitchell backs up your RB, Hampton, on the Chargers depth chart."
    assert eleventh["handcuff"].reason.startswith("No player it gets is a handcuff.")


def test_a_freed_backup_with_a_chart_row_reads_as_no_handcuff(slow_snap):
    snap = _with_values(_with_ids(slow_snap, LAC_IDS), {MITCHELL: 10.0})
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [MITCHELL]), snap)
    assert twelfth["handcuff"].reason == (
        "Mitchell backs up your RB, Hampton, on the Chargers depth chart, but he takes 26% of the carries, "
        "so he is no handcuff.")


def test_a_backup_whose_starter_is_on_another_roster_is_no_handcuff(slow_snap):
    seventh, _ = _reads(_trade(7, [B_ROBINSON], 11, [MITCHELL]), _with_ids(slow_snap, LAC_IDS))
    assert seventh["handcuff"].reason == "No player it gets is a handcuff."


ST_BROWN = "7547"


def test_roster_fit_reads_that_a_handcuff_loss_does_not_count(slow_snap):
    twelfth, _ = _reads(_trade(12, [ST_BROWN], 11, [MITCHELL]), _with_bye(_lac_snap(slow_snap), "LAC", 12))
    fit = twelfth["roster fit"]
    assert fit.reason == (
        "You keep 4 RBs in the top 36 and go from 5 WRs in the top 36 to 4, and your lineup scores less, but Mitchell "
        "is a handcuff, so the loss does not count.")


def test_roster_fit_counts_the_lineup_loss_of_a_freed_backup(slow_snap):
    twelfth, _ = _reads(_trade(12, [ST_BROWN], 11, [MITCHELL]), _with_ids(slow_snap, LAC_IDS))
    fit = twelfth["roster fit"]
    assert "handcuff" not in fit.reason


STEVENSON, HENDERSON, CAR_DEF = "7611", "12529", "CAR"

NE_IDS = {STEVENSON: "00-0036875", HENDERSON: "00-0040734"}


EDGE_STEVENSON, EDGE_UNDER, EDGE_OVER = {3: 7.0, 4: 13.0, 5: 9.0}, {3: 5.0, 4: 5.0, 5: 6.0}, {3: 5.0, 4: 6.0, 5: 6.0}

THIN, REAL = {3: 3.0, 4: 3.0, 5: 3.0}, {3: 11.0, 4: 11.0, 5: 11.0}


def _ne_snap(slow_snap, carries=THIN):
    """The week 5 bound snapshot with the NE gsis_ids, and Henderson at `carries` in weeks 3 to 5."""
    return with_carries(_with_ids(slow_snap, NE_IDS), HENDERSON, carries)


def test_the_carry_share_reads_the_last_3_played_games(slow_snap):
    assert carry_share(slow_snap.stats, HENDERSON, 5) == pytest.approx(100 * 26 / 79)
    assert carry_share(_ne_snap(slow_snap).stats, HENDERSON, 5) == pytest.approx(100 * 9 / 62)
    assert carry_share(_ne_snap(slow_snap, REAL).stats, HENDERSON, 5) == pytest.approx(100 * 33 / 86)
    assert carry_share(slow_snap.stats, HENDERSON, 2) is None


def test_a_backup_at_38_percent_of_the_carries_is_no_handcuff(slow_snap):
    snap = _ne_snap(slow_snap, REAL)
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    assert trade_handcuffs(trade, snap) == []
    seventh, _ = _reads(trade, snap)
    assert seventh["handcuff"].reason == (
        "Henderson backs up your RB, Stevenson, on the Patriots depth chart, but he takes 38% of the carries, "
        "so he is no handcuff.")
    trend = seventh["trend and usage"]
    assert "handcuff" not in trend.reason


def test_a_backup_at_15_percent_of_the_carries_is_a_handcuff(slow_snap):
    snap = _ne_snap(slow_snap)
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    assert trade_handcuffs(trade, snap) == [HENDERSON]
    seventh, _ = _reads(trade, snap)
    assert seventh["handcuff"].reason == (
        "Henderson backs up your RB, Stevenson, on the Patriots depth chart.")


def test_the_gate_compares_the_exact_share_and_the_reason_rounds_it(slow_snap):
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    base = with_carries(_with_ids(slow_snap, NE_IDS), STEVENSON, EDGE_STEVENSON)
    under = with_carries(base, HENDERSON, EDGE_UNDER)
    assert carry_share(under.stats, HENDERSON, 5) == pytest.approx(100 * 16 / 65)
    assert trade_handcuffs(trade, under) == [HENDERSON]
    over = with_carries(base, HENDERSON, EDGE_OVER)
    assert trade_handcuffs(trade, over) == []
    seventh, _ = _reads(trade, over)
    assert seventh["handcuff"].reason == (
        "Henderson backs up your RB, Stevenson, on the Patriots depth chart, but he takes 26% of the carries, "
        "so he is no handcuff.")


def test_a_backup_with_1_played_game_or_no_carry_data_keeps_the_depth_chart_answer(slow_snap):
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    one_game = _with_bounds(_with_ids(slow_snap, NE_IDS), stats_through=2)
    assert trade_handcuffs(trade, one_game) == [HENDERSON]
    snap = _with_ids(slow_snap, NE_IDS)
    weeks = {week: past.model_copy(update={"stats": {pid: {k: v for k, v in line.items() if k != "rush_att"}
                                                     for pid, line in past.stats.items()}})
             for week, past in snap.stats.weeks.items()}
    no_carries = snap.model_copy(update={"stats": snap.stats.model_copy(update={"weeks": weeks})})
    assert carry_share(no_carries.stats, HENDERSON, 5) is None
    assert trade_handcuffs(trade, no_carries) == [HENDERSON]


def test_a_known_game_can_lift_a_backup_over_the_carry_gate(fixture_raw_dir, fixture_history_root, chart_week6,
                                                            fixture_nflverse_dir, tmp_path):
    cache = tmp_path / "nflverse"
    shutil.copytree(fixture_nflverse_dir, cache)
    slow = load_slow_sources(cache, 2026, 6, fixture_history_root)
    known = _with_ids(_known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, slow=slow), NE_IDS)
    known = with_carries(known, HENDERSON, {4: 3.0, 5: 3.0})
    assert (known.as_of.stats_through, known.as_of.completed_through) == (6, 5)
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    assert trade_handcuffs(trade, known) == [HENDERSON]
    breakout = with_carries(known, HENDERSON, {6: 20.0})
    assert trade_handcuffs(trade, breakout) == []
    seventh, _ = _reads(trade, breakout)
    assert seventh["handcuff"].reason == (
        "Henderson backs up your RB, Stevenson, on the Patriots depth chart, but he takes 27% of the carries, "
        "so he is no handcuff.")


def test_trend_leaves_out_a_handcuff(slow_snap):
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    seventh, _ = _reads(trade, _ne_snap(slow_snap))
    trend = seventh["trend and usage"]
    assert trend.reason.endswith("TreVeyon Henderson is a handcuff, so his use does not count.")


def test_with_no_depth_chart_the_handcuff_check_does_not_run_and_the_read_says_so(slow_snap):
    for snap, source in ((slow_snap.model_copy(update={"depth_charts": None}), "depth chart"),
                         (slow_snap.model_copy(update={"id_map": None}), "id map")):
        twelfth, _ = _reads(_trade(12, [POLLARD], 11, [MITCHELL]), snap)
        handcuff = twelfth["handcuff"]
        assert handcuff.reason == f"The {source} is not available, so no handcuff check ran."


def test_a_player_not_in_the_id_map_gets_no_report_count_and_no_handcuff_check(slow_snap):
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [MITCHELL]), slow_snap)
    injury, handcuff = twelfth["injury"], twelfth["handcuff"]
    assert injury.reason.endswith("Keaton Mitchell has no injury report count on file.")
    assert handcuff.reason.endswith("Keaton Mitchell has no handcuff check on file.")


def test_trend_leaves_out_a_player_who_is_due_back(snap):
    for side in _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), _before_the_jacobs_trade(snap)):
        assert side["trend and usage"].reason.endswith("Josh Jacobs is due back, so his use does not count.")


def test_schedule_without_its_sources_says_so(snap):
    for side in _reads(_trade(10, [SAQUON], 5, [COOK]), snap):
        schedule = side["schedule"]
        assert schedule.reason == "The schedule sources are not available."


def test_schedule_names_the_playoff_opponents_of_the_players_each_side_gets(slow_snap):
    assert len(slow_snap.points_allowed) == 32
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), slow_snap)
    assert tenth[SCHEDULE].reason == (
        "Cook faces CHI (8th fewest points to RBs), DEN (7th most), and MIA (6th most) in weeks 15 to 17.")
    assert fifth[SCHEDULE].reason == (
        "Barkley has his bye in week 10 and faces SEA (15th fewest points to RBs), HOU (5th fewest), and SF (15th most) "
        "in weeks 15 to 17.")


def test_schedule_names_a_bye_only_while_it_is_still_to_come(slow_snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_bye(slow_snap, "PHI", 5))
    assert tenth[SCHEDULE].reason == (
        "Cook faces CHI (8th fewest points to RBs), DEN (7th most), and MIA (6th most) in weeks 15 to 17.")
    _, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_bye(slow_snap, "PHI", 5))
    assert "bye" not in fifth[SCHEDULE].reason


def test_schedule_names_the_playoff_opponents_of_the_team_a_player_plays_for(slow_snap):
    schedules = dict(slow_snap.schedules)
    schedules["BUF"] = schedules["PHI"].model_copy(update={"bye_week": 5})
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), slow_snap.model_copy(update={"schedules": schedules}))
    assert tenth[SCHEDULE].reason == (
        "Cook faces SEA (15th fewest points to RBs), HOU (5th fewest), and SF (15th most) in weeks 15 to 17.")


def test_the_same_trade_on_the_same_snapshot_gives_the_same_reads_every_time(slow_snap):
    trade = _trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE])
    snap = _before_the_jacobs_trade(slow_snap)
    first = _reads(trade, snap)
    assert all(_reads(trade, snap) == first for _ in range(3))


REAL_TRADES = [
    (7, [HARRISON, B_ROBINSON, BIJAN], 8, ["11576", "11632", "3163", "8155"], 8),
    (11, [TUTEN, WILSON], 12, [JACOBS, VELE], 12),
    (6, [MAHOMES, B_ROBINSON], 7, [LAMAR], 7),
    (4, ["11635", "7611"], 7, ["12481", COLLINS], 7),
    (7, [KINCAID], 12, ["13330"], 12),
    (4, ["12507", "5967"], 12, [CROSKEY, "5892"], 12),
]


def _before_real_trade(snap, index: int):
    """The snapshot with the rosters set back to before REAL_TRADES[index], one trade at a time, newest first."""
    rosters = {roster_id: list(players) for roster_id, players in snap.rosters.items()}
    for a, a_gives, b, b_gives, _ in REAL_TRADES[:index + 1]:
        rosters[a] = [pid for pid in rosters[a] if pid not in b_gives] + a_gives
        rosters[b] = [pid for pid in rosters[b] if pid not in a_gives] + b_gives
    return snap.model_copy(update={"rosters": rosters})


def _with_expected(snap, players: dict[str, list[tuple[int, float, float]]]):
    """The snapshot with hand-set games for each player: the week, his league points, and his expected points."""
    weeks = dict(snap.stats.weeks)
    for pid, games in players.items():
        for week, actual, _ in games:
            past = weeks[week]
            line = {**(past.stats.get(pid) or {}), "gp": 1.0}
            weeks[week] = past.model_copy(
                update={"points": {**past.points, pid: actual}, "stats": {**past.stats, pid: line}})
    expected = ExpectedPoints(through_week=5, players={
        pid: [ExpectedGame(week=week, game_id=f"2026_{week:02d}_{pid}", expected=exp) for week, _, exp in games]
        for pid, games in players.items()})
    return snap.model_copy(update={"stats": snap.stats.model_copy(update={"weeks": weeks}), "expected": expected})


UNDER = [(3, 10.0, 14.0), (4, 12.0, 16.0), (5, 8.0, 12.0)]


OVER = [(3, 14.0, 10.0), (4, 16.0, 12.0), (5, 12.0, 8.0)]


def test_expected_gap_reads_a_side_that_gets_a_player_under_expected_and_a_side_that_gives_him(snap):
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER}), True)
    gap = tenth["expected gap"]
    assert gap.reason.startswith("The players it gets run under their expected points, so their points can rise.")
    assert "Cook: -4.00 points per game against expected, over weeks 3, 4 and 5." in gap.reason
    assert fifth[EXPECTED].reason.startswith(
        "The players it gives run under their expected points, so their points can rise.")


def test_expected_gap_reads_a_side_that_gives_a_player_over_expected(snap):
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: OVER}), True)
    assert fifth[EXPECTED].reason.startswith(
        "The players it gives run over their expected points, so their points can fall.")
    assert tenth[EXPECTED].reason.startswith(
        "The players it gets run over their expected points, so their points can fall.")


def test_expected_gap_under_on_the_gets_and_over_on_the_gives_names_both_players(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER, SAQUON: OVER}), True)
    gap = tenth["expected gap"]
    assert "Barkley: +4.00" in gap.reason and "Cook: -4.00" in gap.reason


def test_expected_gap_says_the_points_of_a_player_it_gets_over_expected_can_fall(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: OVER}), True)
    gap = tenth["expected gap"]
    assert gap.reason.startswith("The players it gets run over their expected points, so their points can fall.")


def test_expected_gap_says_the_points_of_a_player_it_gives_under_expected_can_rise(snap):
    _, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER}), True)
    gap = fifth["expected gap"]
    assert gap.reason.startswith("The players it gives run under their expected points, so their points can rise.")


def test_expected_gap_of_one_get_under_and_one_get_over_reads_near_expected(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK, HUBBARD]), _with_expected(snap, {COOK: UNDER, HUBBARD: OVER}), True)
    gap = tenth["expected gap"]
    assert gap.reason.startswith("The players it gets and the players it gives run near their expected points.")


def test_expected_gap_of_gets_under_and_gives_under_says_the_two_reads_cancel(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER, SAQUON: UNDER}), True)
    gap = tenth["expected gap"]
    assert gap.reason.startswith(
        "The players it gets run under their expected points, so their points can rise. "
        "The players it gives run under their expected points, so their points can rise. "
        "The two reads cancel.")


def test_expected_gap_of_a_handcuff_does_not_count(slow_snap):
    snap = _with_expected(_ne_snap(slow_snap), {HENDERSON: UNDER})
    seventh, _ = _reads(_trade(7, [CAR_DEF], 8, [HENDERSON]), snap, True)
    gap = seventh["expected gap"]
    assert gap.reason.endswith("TreVeyon Henderson is a handcuff, so his gap does not count.")


def test_expected_gap_of_a_player_due_back_does_not_count(snap):
    snap = _with_expected(_before_the_jacobs_trade(snap), {JACOBS: UNDER})
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), snap, True)
    gap = eleventh["expected gap"]
    assert gap.reason.endswith("Josh Jacobs is due back, so his gap does not count.")


def test_a_player_with_one_game_in_the_window_has_no_expected_gap(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER[-1:]}), True)
    gap = tenth["expected gap"]
    assert gap.reason.endswith(
        "James Cook and Saquon Barkley have fewer than 2 games in the expected window, so they have no gap.")


def test_expected_gap_reason_gives_the_players_it_gets_before_the_players_it_gives(snap):
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER, SAQUON: OVER}), True)
    tenth_gap, fifth_gap = tenth["expected gap"], fifth["expected gap"]
    assert tenth_gap.reason.index("Cook: -4.00") < tenth_gap.reason.index("Barkley: +4.00")
    assert fifth_gap.reason.index("Barkley: +4.00") < fifth_gap.reason.index("Cook: -4.00")


def test_expected_gap_without_the_expected_points_says_no_check_ran(snap):
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), snap, True)
    gap = tenth["expected gap"]
    assert gap.reason == "The expected points are not available, so no gap check ran."


def test_with_the_tunable_off_no_side_reads_the_expected_gap(snap):
    for side in _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER})):
        assert EXPECTED not in side
    assert EXPECTED_MEASURE_ON is False


def _with_projections(snap, projections: dict[str, dict[int, float]] | None):
    return snap.model_copy(update={"projections_ahead": projections})


def test_a_side_that_gets_a_player_due_back_gains_by_his_projection_and_the_reason_names_his_return(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}})
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    fit = third["roster fit"]
    assert lineup_value(snap, JACOBS) == 18
    assert fit.reason == (
        "You go from 3 RBs in the top 36 to 4 and keep 2 WRs in the top 36, and your lineup scores more, but Jacobs is "
        "due back in week 7, and no other player covers him.")


def test_a_team_in_a_playoff_spot_whose_lineup_gain_comes_from_a_player_due_back_names_him_and_his_return_week(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(9, 15)}})
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap.model_copy(update={"returns": {JACOBS: 9}}))
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade adds some after Jacobs returns in week 9.")


SHAKIR, AJ_BROWN, J_TAYLOR = "8134", "5859", "6813"


def test_a_team_in_a_playoff_spot_whose_lineup_gain_comes_from_two_players_due_back_names_both_and_the_latest_week(
        snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(9, 15)},
                                    AJ_BROWN: {week: 20.0 for week in range(10, 15)}})
    third, _ = _reads(_trade(3, [WICKS, SHAKIR], 11, [JACOBS, AJ_BROWN]),
                     snap.model_copy(update={"returns": {JACOBS: 9, AJ_BROWN: 10}}))
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade adds some after Jacobs and Brown return in week 10.")


def test_a_team_in_a_playoff_spot_whose_player_due_back_sits_on_the_bench_gains_now(snap):
    snap = _with_projections(snap, {JACOBS: {9: 1.0}})
    third, _ = _reads(_trade(3, [WICKS, SHAKIR], 11, [JACOBS, J_TAYLOR]),
                     snap.model_copy(update={"returns": {JACOBS: 9}}))
    standing = third["standing"]
    assert standing.reason == "In a playoff spot, so you need points now, and this trade adds some."


def test_a_player_not_due_back_keeps_his_recent_points_whatever_his_projection(snap):
    snap = _with_status(snap, SAQUON, None)
    ahead = _with_projections(snap, {COOK: {7: 0.0}, SAQUON: {7: 99.0}})
    for pid in (SAQUON, COOK):
        assert lineup_value(ahead, pid) == lineup_value(_with_projections(snap, None), pid)


def test_a_player_due_back_with_no_projection_row_counts_as_0(snap):
    snap = _with_projections(snap, {COOK: {7: 18.0}})
    assert lineup_value(snap, JACOBS) == 0


def test_without_the_projections_every_read_is_as_by_recent_points(snap):
    missing = _with_projections(snap, None)
    third, eleventh = _reads(_trade(3, [WICKS], 11, [JACOBS]), missing)
    healthy = _with_status(missing.model_copy(update={"returns": {}}), JACOBS, None)
    by_recent = _reads(_trade(3, [WICKS], 11, [JACOBS]), healthy)
    for side, today in zip((third, eleventh), by_recent):
        assert side["roster fit"].reason == today["roster fit"].reason
    assert lineup_value(missing, JACOBS) == recent_points_per_game(missing, JACOBS)


def test_the_projection_skips_the_bye_and_stops_at_the_last_regular_week(snap):
    snap = _with_projections(snap, {JACOBS: {11: 99.0, 12: 16.0, 14: 20.0, 15: 99.0}})
    assert lineup_value(snap.model_copy(update={"returns": {JACOBS: 12}}), JACOBS) == 18


def test_a_return_after_the_last_regular_week_gives_0(snap):
    snap = _with_projections(snap, {JACOBS: {15: 99.0, 16: 99.0}})
    assert lineup_value(snap.model_copy(update={"returns": {JACOBS: 15}}), JACOBS) == 0


def test_a_player_due_back_in_the_trade_week_counts_for_that_week(snap):
    snap = _with_projections(snap, {JACOBS: {6: 24.0, 7: 12.0}})
    assert lineup_value(snap.model_copy(update={"returns": {JACOBS: 6}}), JACOBS) == 18


SAQUON_AHEAD = {**{week: 0.0 for week in range(6, 14)}, 14: 20.0}


def test_a_player_out_with_no_return_week_counts_for_his_projection_ahead_from_week_14(snap):
    snap = _with_projections(snap, {SAQUON: SAQUON_AHEAD})
    assert lineup_value(snap, SAQUON) == 20
    assert due_back_week(snap, SAQUON) == 14
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third["injury"].reason == NO_REPORT_NOTE


def test_a_team_in_a_playoff_spot_whose_lineup_gain_comes_from_a_player_out_with_no_return_week_says_he_counts_as_back(
        snap):
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), _with_projections(snap, {SAQUON: SAQUON_AHEAD}))
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade adds some from week 14, when Barkley counts as back.")


def test_a_player_out_with_a_return_week_counts_from_that_week(snap):
    snap = _with_projections(snap, {SAQUON: {**SAQUON_AHEAD, **{week: 16.0 for week in range(9, 14)}, 14: 40.0}})
    snap = snap.model_copy(update={"returns": {**snap.returns, SAQUON: 9}})
    assert lineup_value(snap, SAQUON) == 20
    assert due_back_week(snap, SAQUON) == 9


def test_a_questionable_player_keeps_his_recent_points_whatever_his_projection(snap):
    snap = _with_projections(snap, {WICKS: {week: 30.0 for week in range(6, 15)}})
    assert lineup_value(snap, WICKS) == recent_points_per_game(snap, WICKS)


def test_without_the_projections_a_player_out_with_no_return_week_keeps_his_recent_points(snap):
    snap = _with_projections(snap, None)
    assert lineup_value(snap, SAQUON) == recent_points_per_game(snap, SAQUON)


DIGGS = "2449"


def test_with_no_chart_a_player_due_back_is_the_highest_value_player_by_his_projection(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}})
    no_chart = snap.model_copy(update={"chart": None})
    assert _highest_value_player(_trade(3, [DIGGS], 11, [JACOBS]), no_chart, []) == JACOBS


def test_with_a_chart_that_lists_every_player_trade_value_picks_the_highest_value_player(snap):
    snap = _with_values(_with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}}),
                        {DIGGS: 20.0, JACOBS: 5.0})
    assert _highest_value_player(_trade(3, [DIGGS], 11, [JACOBS]), snap, []) == DIGGS


J_WILLIAMS = "8148"


def test_with_no_chart_a_team_out_of_the_race_that_gets_a_player_due_back_gets_the_highest_value_player(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}}).model_copy(update={"chart": None})
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 11, [JACOBS]), snap)
    standing = fourth["standing"]
    assert standing.reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, and you get him.")


def test_with_no_chart_a_handcuff_due_back_is_never_the_highest_value_player(slow_snap):
    snap = _with_projections(_lac_snap(slow_snap), {MITCHELL: {week: 30.0 for week in range(7, 15)}})
    snap = snap.model_copy(update={"chart": None, "returns": {**snap.returns, MITCHELL: 7}})
    trade = _trade(12, [POLLARD], 11, [MITCHELL])
    handcuffs = trade_handcuffs(trade, snap)
    assert handcuffs == [MITCHELL]
    assert _highest_value_player(trade, snap, handcuffs) == POLLARD


CHI_ATL_KICKOFF = datetime(2026, 10, 18, 13, 0, tzinfo=ZoneInfo("America/New_York"))


CHI_ATL = SlowSources(kickoffs={"CHI": CHI_ATL_KICKOFF, "ATL": CHI_ATL_KICKOFF})


def _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, hours: int):
    """The week 6 snapshot with the clock `hours` after the kickoff of the Bears at the Falcons."""
    return _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, slow=CHI_ATL,
                             now=CHI_ATL_KICKOFF + timedelta(hours=hours))


def test_the_trend_reason_of_a_player_whose_known_game_is_in_progress_ends_with_the_label(
        fixture_raw_dir, fixture_history_root, chart_week6):
    snap = _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2)
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    trend = first[TREND]
    assert ("Odunze plays 97% of the snaps (up), sees 19% of the targets, and averages 4.8 air yards per target, "
            "game in progress;") in trend.reason
    assert trend.reason.endswith("Watson plays 85% of the snaps (up), sees 26% of the targets, and averages 10.7 air "
                                 "yards per target.")


def test_the_label_reads_the_team_on_the_week_n_stat_row_before_the_sleeper_team(
        fixture_raw_dir, fixture_history_root, chart_week6):
    snap = _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2)
    moved = snap.players[ODUNZE].model_copy(update={"nfl_team": "GB"})
    snap = snap.model_copy(update={"players": {**snap.players, ODUNZE: moved}})
    assert snap.stats.weeks[6].nfl_teams[ODUNZE] == "CHI"
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    assert "air yards per target, game in progress;" in first[TREND].reason


def test_the_hole_reason_of_a_player_whose_known_game_is_in_progress_ends_with_the_label(
        fixture_raw_dir, fixture_history_root, chart_week6):
    trade = _trade(6, [FREIERMUTH, M_WASHINGTON, CORUM], 4, [ODUNZE])
    on, _ = _reads(trade, _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2))
    off, _ = _reads(trade, _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 5))
    on_sheet = trade_fact_sheet(trade, _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2))
    off_sheet = trade_fact_sheet(trade, _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 5))
    assert "the trade leaves FLEX2 short: Rome Odunze is WR61, game in progress." in on_sheet["6.hole.flex2"].text
    assert "the trade leaves FLEX2 short: Rome Odunze is WR61." in off_sheet["6.hole.flex2"].text
    assert on["roster fit"] == off["roster fit"]


def test_the_label_is_the_only_change_to_the_reads_with_the_label_on_and_off(
        fixture_raw_dir, fixture_history_root, chart_week6):
    on = _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2)
    off = _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 5)
    assert on.as_of.known_games.in_progress == 1 and off.as_of.known_games.in_progress == 0
    trade = _trade(1, [WATSON], 4, [ODUNZE])
    for labeled, plain in zip(_reads(trade, on), _reads(trade, off)):
        assert [read.reason.replace(", game in progress", "") for read in labeled.values()] == [
            read.reason for read in plain.values()]


def test_no_reason_and_no_stamp_of_a_game_in_progress_says_live_partial_or_current_week(
        fixture_raw_dir, fixture_history_root, chart_week6):
    snap = _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2)
    reads = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    texts = [" ".join(read.reason for side in reads for read in side.values()), snap.as_of.model_dump_json()]
    for text in texts:
        for word in ("live", "partial", "current week"):
            assert not re.search(rf"\b{word}\b", text, re.IGNORECASE)


def test_a_read_that_says_nothing_is_silent(slow_snap):
    seventh, _ = _reads(_trade(7, [B_ROBINSON], 11, [MITCHELL]), _with_ids(slow_snap, LAC_IDS))
    assert seventh[HANDCUFF].silent
    assert seventh[UPSIDE].silent
    assert not seventh[ROSTER_FIT].silent
    assert not seventh[STANDING].silent


def test_the_usage_read_gives_the_snap_carry_and_target_shares_of_a_running_back(slow_snap):
    _, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), slow_snap)
    assert fifth[TREND].reason == (
        "Barkley plays 36% of the snaps, takes 37% of the carries, and sees 6% of the targets; "
        "Cook plays 61% of the snaps (down), takes 66% of the carries, and sees 10% of the targets.")


def test_a_quarterback_has_no_usage_clause_unless_a_share_moved(slow_snap):
    for side in _reads(_trade(7, [MAHOMES], 6, [LAMAR]), slow_snap):
        assert side[TREND].reason == "Jackson plays 76% of the snaps (down)."


@pytest.mark.parametrize("returns, text", [
    ({HAMPTON: 8}, "Hampton is a top RB, due back in week 8."),
    ({}, "Hampton is a top RB, out now with no return week on file."),
])
def test_the_upside_read_names_a_top_player_out_now_and_his_return(slow_snap, returns, text):
    snap = _with_status(slow_snap, HAMPTON, "Out").model_copy(update={"returns": returns})
    fourth, _ = _reads(_trade(4, [COLLINS], 12, [HAMPTON]), snap)
    assert fourth[UPSIDE].reason == text


SAVED = CLIENT.folder / "data" / "2026"
COOPER = "13276"


@pytest.fixture(scope="module")
def trade_a_reads():
    returns_file = returns_path(CLIENT.nfl_dir, 2026)
    week_9 = build_snapshot(load_raw(SAVED / "week-08" / "raw"), SAVED / "history", None, trade_week=9,
                            returns=load_returns(returns_file), out_for_season=load_out_for_season(returns_file),
                            client=CLIENT)
    return _reads(_trade(10, [COOPER], 6, [WASHINGTON]), week_9)


def test_the_roster_fit_read_counts_the_players_in_the_top_n_before_and_after(trade_a_reads):
    tenth, sixth = trade_a_reads
    assert tenth[ROSTER_FIT].reason == "You keep 2 WRs in the top 36, and you get the better player."
    assert sixth[ROSTER_FIT].reason == "You keep 3 WRs in the top 36."


def test_the_standing_read_names_the_race_the_need_and_whether_the_trade_meets_it(trade_a_reads):
    tenth, sixth = trade_a_reads
    assert tenth[STANDING].reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, and you get him.")
    assert sixth[STANDING].reason == (
        "In a playoff spot, so you need points now, and this trade keeps your points about the same.")


def test_the_usage_read_gives_one_clause_per_player_with_the_shares_of_a_receiver(trade_a_reads):
    tenth, _ = trade_a_reads
    assert tenth[TREND].reason == (
        "Washington plays 70% of the snaps (down), sees 22% of the targets, and averages 3.2 air yards per target; "
        "Cooper plays 72% of the snaps (up), sees 8% of the targets (down), and averages 10.2 air yards per target.")


def test_the_roster_fit_read_and_the_standing_read_are_one_sentence_each(trade_a_reads):
    for side in trade_a_reads:
        for name in (ROSTER_FIT, STANDING):
            assert side[name].reason.count(". ") == 0 and side[name].reason.endswith(".")


def test_the_bye_cover_is_the_bench_player_with_the_most_lineup_value_at_the_slot():
    covers = bye_covers({"qb1": "QB"}, {"qb2": "QB", "qb3": "QB", "wr9": "WR"},
                        {"qb1": Decimal(20), "qb2": Decimal("9.8"), "qb3": Decimal(12), "wr9": Decimal(15)})
    assert covers == {"qb1": "qb3"}


def test_a_key_starter_on_bye_with_no_bench_player_at_his_slot_has_no_cover():
    assert bye_covers({"te1": "TE"}, {"wr9": "WR", "k1": "K"},
                      {"te1": Decimal(11), "wr9": Decimal(15), "k1": Decimal(8)}) == {"te1": None}


def test_one_bench_player_covers_the_key_starter_with_the_most_lineup_value_only():
    covers = bye_covers({"rb1": "RB", "rb2": "RB"}, {"rb3": "RB"},
                        {"rb1": Decimal(12), "rb2": Decimal(18), "rb3": Decimal(7)})
    assert covers == {"rb2": "rb3", "rb1": None}


def test_a_flex_slot_takes_a_back_a_receiver_or_a_tight_end_as_its_cover():
    covers = bye_covers({"wr1": "FLEX"}, {"qb2": "QB", "te2": "TE", "rb4": "RB"},
                        {"wr1": Decimal(14), "qb2": Decimal(20), "te2": Decimal(9), "rb4": Decimal(6)})
    assert covers == {"wr1": "te2"}
