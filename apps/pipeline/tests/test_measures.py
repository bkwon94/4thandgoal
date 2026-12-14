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

# Week 6 trade values from the fixture: Collins 46.5 and Croskey-Merritt 24.0 on roster 4,
# McCaffrey 64.0 on roster 3, Kincaid 31.5 and Wilson 27.5 on roster 12,
# Harrison 36.0, Brian Robinson 22.0, and Bijan Robinson 20.5 on roster 7.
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


# The real read of the week 9 chart of 1QB0.5PPR4pt. Its top 8 trade values are Gibbs, Walker, Smith-Njigba, Nacua,
# Bijan Robinson, Chase, Lamb, then McCaffrey and St. Brown tied at 54.0. Higgins at 38.5 is no superstar.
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
    # The AT-3 trade: Walker for Higgins and Tuten.
    bo_girds, teehee = _reads(_trade(6, [WALKER], 12, [HIGGINS, "12490"]), _week_9(snap, fixture_raw_dir))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player this week."
    assert not teehee["superstar"].silent
    assert bo_girds["superstar"].reason == NO_SUPERSTAR


def test_two_superstars_to_one_side_read_as_one_sentence_that_names_both(snap, fixture_raw_dir):
    # Roster 3 gives McCaffrey and Smith-Njigba to roster 12 for Higgins and Tuten.
    _, twelfth = _reads(_trade(3, [MCCAFFREY, "9488"], 12, [HIGGINS, "12490"]), _week_9(snap, fixture_raw_dir))
    assert twelfth["superstar"].reason == (
        "Christian McCaffrey and Jaxon Smith-Njigba are superstars, each a top 8 player this week.")


def test_a_superstar_to_each_side_reads_for_both_sides(snap, fixture_raw_dir):
    # Roster 4 gives Puka Nacua, 4th on the week 9 chart, for Bijan Robinson of roster 7, 5th.
    fourth, seventh = _reads(_trade(4, ["9493"], 7, ["9509"]), _week_9(snap, fixture_raw_dir))
    assert fourth["superstar"].reason == "Bijan Robinson is a superstar, a top 8 player this week."
    assert seventh["superstar"].reason == "Puka Nacua is a superstar, a top 8 player this week."


def test_a_tie_at_rank_8_makes_every_tied_player_a_superstar(snap, fixture_raw_dir):
    # McCaffrey and St. Brown tie at 54.0 for 8th on the week 9 chart. James Cook at 53.0 is 10th.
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


# The real saved read of the week 8 chart of 1QB0.5PPR4pt. Walker is 3rd at 63.0, so he is a superstar in week 8 too.
WEEK_8_READ = Path(__file__).parent / "fixtures" / "charts" / "read-week-08.json"


def _no_chart_week_9(snap, raw_dir, nfl):
    """The snapshot of week 9 with no week 9 chart, and the trade values of the newest saved read before week 9 in `nfl`.

    The week 9 chart exists, so the test leaves it out. Walker takes his live Sleeper name, as in _week_9.
    """
    before = chart_values_before(nfl, 9, week_lines(parse_week(load_raw(raw_dir))), chart=CLIENT.chart, season=2026)
    players = {**snap.players, WALKER: snap.players[WALKER].model_copy(update={"name": "Kenneth Walker III"})}
    return snap.model_copy(update={"week": 9, "chart": None, "chart_before": before, "players": players})


def test_with_no_chart_this_week_the_superstar_reads_the_saved_read_of_last_week(snap, fixture_raw_dir, tmp_path):
    # AT-8: trade W with no week 9 chart and the real saved week 8 read in place.
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    bo_girds, teehee = _reads(_trade(*TRADE_W), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player last week."
    assert bo_girds["superstar"].reason == NO_SUPERSTAR


def test_a_stand_in_chart_of_an_earlier_week_gives_the_superstar_reason_last_week(snap, fixture_raw_dir):
    # After an outage the cached week 9 chart stands in for week 10, so the chart week is 9 and the trade week is 10.
    week_10 = _week_9(snap, fixture_raw_dir).model_copy(update={"week": 10})
    assert week_10.chart.week == 9
    _, teehee = _reads(_trade(*TRADE_W), week_10)
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player last week."


def test_a_one_for_two_with_no_chart_this_week_reads_the_superstar_from_last_week(snap, fixture_raw_dir, tmp_path):
    # Walker for Higgins and Tuten, with no week 9 chart and the real saved week 8 read in place.
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    _, teehee = _reads(_trade(6, [WALKER], 12, [HIGGINS, "12490"]), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == "Kenneth Walker III is a superstar, a top 8 player last week."


def test_with_no_chart_and_no_saved_read_of_the_weeks_before_no_player_is_a_superstar(snap, fixture_raw_dir,
                                                                                         tmp_path):
    _, teehee = _reads(_trade(*TRADE_W), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == NO_SUPERSTAR
    # A read older than the STAND_IN_WEEKS weeks before is no stand-in: the market moved.
    save_chart_read(tmp_path, 9 - STAND_IN_WEEKS - 1, WEEK_8_READ)
    _, teehee = _reads(_trade(*TRADE_W), _no_chart_week_9(snap, fixture_raw_dir, tmp_path))
    assert teehee["superstar"].reason == NO_SUPERSTAR


def test_the_newest_saved_read_of_the_weeks_before_stands_in(fixture_raw_dir, tmp_path):
    lines = week_lines(parse_week(load_raw(fixture_raw_dir)))
    save_chart_read(tmp_path, 7, WEEK_8_READ)
    save_chart_read(tmp_path, 8, WEEK_8_READ)
    save_chart_read(tmp_path, 9, WEEK_9_READ)
    # The read of the week itself never stands in for the week: the chart of the week is the snapshot chart.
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
    # Kincaid goes back to his own roster, so roster 4 gets no player.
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
    # Croskey-Merritt is on IR with no return week. The note for a player due back gives his projection, so this case
    # makes him healthy to keep every reason free of a digit.
    snap = _with_status(snap, CROSKEY, None)
    for trade in (_trade(4, [COLLINS], 12, [KINCAID, WILSON]), _trade(4, [CROSKEY], 12, [KINCAID])):
        for side in _reads(trade, snap):
            # A digit in a reason could be a trade value or a lineup total, so no reason holds one.
            # The trend reason may give share percents and the air yards per target. Any other number in it fails.
            # The roster fit reason may give the count at each position and the top N it counts in.
            # The superstar reason may give the top N trade values it counts in, a rank and not a trade value.
            for reason in (strip_trend_numbers(read.reason) if name == TREND
                           else _without_counts(read.reason) if name == ROSTER_FIT
                           else read.reason.replace(f"top {SUPERSTAR_RANK} ", "") if name == SUPERSTAR
                           else read.reason
                           for name, read in side.items()):
                assert not re.search(r"\d", reason)
                # The trade value chart never shows. The NFL depth chart is a plain source, so its name may.
                assert not re.search(r"ratio|sum|peaked|(?<!depth )chart", reason, re.IGNORECASE)


# Lineup values in the week 6 snapshot: points per game over the last completed weeks, or the projection ahead from
# week 14 for a player out with no return week.
# Roster 10, in the race at 4-6: Saquon Barkley 12.64 and Judkins 8.94 at RB, Monangai 8.44 and Deebo Samuel 8.32
# at flex, Ferguson 8.03 on the bench. All four are Out with no return week.
# Roster 5, in a playoff spot: James Cook 19.10, Hubbard 17.27, and Javonte Williams 16.20 at RB and flex,
# Denzel Boston 12.03 at the last flex spot, Michael Wilson 10.37, Woody Marks 8.32, and Metcalf 8.03 on the bench.
SAQUON, COOK, HUBBARD, MARKS = "4866", "8138", "7594", "12474"


def _without_counts(reason: str) -> str:
    """The roster fit reason with each count of the players in the top N cut out."""
    return re.sub(r"\d+ (?:QB|RB|WR|TE)s? in the top \d+(?: to \d+)?", "", reason)


# The cause of a new hole that the counts of the roster row do not show. Its row names it in plain words.
HOLE_CAUSES = ("has his bye", "due back", "out with no return week", "has no rank")


def _names_a_hole(read) -> bool:
    return any(cause in read.reason for cause in HOLE_CAUSES)


def test_roster_fit_reads_a_lineup_gain_and_a_lineup_loss(snap):
    # Cook takes the RB spot of Saquon Barkley on roster 10, a gain of 6.46.
    # Roster 5 loses Cook, and Saquon Barkley takes his RB spot, a loss of 6.46.
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), snap)
    assert tenth["roster fit"].reason == "You keep 3 RBs in the top 36, and your lineup scores more."
    # Saquon Barkley takes FLEX1 on roster 5. He counts as back in week 14, past the return window, so his slot is a
    # hole.
    assert fifth["roster fit"].reason.endswith(", and Barkley is out with no return week on file.")


# Roster 12: Tony Pollard 8.95 sits on the bench, behind Hampton 9.70. DJ Moore, Out with no return week, holds the
# last flex spot at 12.20.
POLLARD = "5967"


def _saquon_back_in_week_7(snap):
    """The snapshot with Saquon Barkley due back in week 7, inside the return window.

    Out with no return week, he counts as back in week 14, and a slot he takes is a hole. The highest-value tests
    are about another rule, so they give him a return week. A bench back on roster 12 covers him.
    """
    return snap.model_copy(update={"returns": {**snap.returns, SAQUON: 7}})


def test_roster_fit_reads_the_better_player_when_the_side_gets_the_highest_value_player_with_no_lineup_loss(snap):
    # Saquon Barkley is due back in week 7 at 12.7 a game. Roster 12's lineup does not lose with him.
    # Roster 10 loses his 12.7 for Pollard at 8.95, a loss of 3.75, past the fit threshold.
    snap = _with_values(_saquon_back_in_week_7(snap), {SAQUON: 30.0})
    _, twelfth = _reads(_trade(10, [SAQUON], 12, [POLLARD]), snap)
    assert twelfth["roster fit"].reason == "You keep 4 RBs in the top 36, and you get the better player."


def test_an_unlisted_player_makes_points_per_game_pick_the_highest_value_player_in_the_trade(snap):
    # Saquon Barkley has no trade value. He counts for 12.7 a game, more than Pollard at 8.95, so roster 12 gets the
    # highest-value player.
    snap = _saquon_back_in_week_7(snap)
    assert _highest_value_player(_trade(10, [SAQUON], 12, [POLLARD]), snap, []) == SAQUON
    _, twelfth = _reads(_trade(10, [SAQUON], 12, [POLLARD]), snap)
    assert twelfth["roster fit"].reason.endswith(", and you get the better player.")


def test_the_side_that_gets_the_depth_reads_that_it_cannot_start_every_player_it_gets(snap):
    # Cook starts on roster 10, but Woody Marks at 8.32 sits on the bench, behind Egbuka at 8.50.
    # Roster 10 holds players out with no return week, and their projections ahead would change its lineup.
    # With no projections file, every player keeps his recent points. Saquon Barkley is healthy here.
    # Judkins is healthy here too. Out with no return week, he would take a flex spot as a hole, and this test is
    # about the one-for-two rule.
    snap = _with_status(_with_status(_with_projections(snap, None), SAQUON, None), JUDKINS, None)
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK, MARKS]), snap)
    assert tenth["roster fit"].reason == (
        "You go from 2 RBs in the top 36 to 4, and your lineup scores more, but you get more players than you can "
        "start.")


# Position ranks by lineup value on the week 6 fixture. The line is RB36 and WR36, QB24 and TE24.
# Roster 2 starts Aaron Jones RB13 and Ashton Jeanty RB21, with Zach Charbonnet RB27 at flex.
# Its bench backs are Kendre Miller RB55 at 4.27 and Jeremiyah Love RB75 at 0.
# Roster 12 starts Amon-Ra St. Brown WR11 and Garrett Wilson WR12, each at 15.00.
JONES, JEANTY, CHARBONNET, MILLER = "4199", "12527", "9753", "9757"


def test_a_side_that_gives_two_backs_for_two_receivers_and_opens_an_rb2_hole_reads_the_hole(snap):
    # Roster 2 after: Charbonnet moves up to RB1 and Miller at RB55 takes RB2. St. Brown and Wilson take both flex
    # spots, so the best lineup changes by 0.35, about the same. The new holes alone show.
    # Charbonnet is Out with no return week, so he counts as back in week 14 and RB1 is a hole too. His flex slot
    # was a hole before, and that FLEX hole closes.
    second, _ = _reads(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    fit = second["roster fit"]
    # The count shows the RB2 hole at Miller. Charbonnet is in the top 36, so the row names his cause.
    assert fit.reason == ("You go from 3 RBs in the top 36 to 1 and go from 4 WRs in the top 36 to 6, and Charbonnet "
                          "is out with no return week on file.")


# The words GLOSSARY.md bans for the line and a hole.
FIT_BANNED = re.compile(r"\b(replacements?|tiers?|floors?|gaps?)\b", re.IGNORECASE)


def test_no_roster_fit_reason_uses_replacement_tier_floor_or_gap(snap):
    trades = [_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), _trade(1, [ADAMS], 2, [ADDISON]),
              _trade(2, [JONES, JEANTY, CHARBONNET, LOVE, MILLER], 12, ["6801"]), _trade(10, [SAQUON], 5, [COOK])]
    for trade in trades:
        for side in _reads(trade, snap):
            assert not FIT_BANNED.search(side[ROSTER_FIT].reason)


# Jordan Addison sits on the bench of roster 2 at WR53. He is Out with no return week, so a note names him.
ADDISON = "9756"


def test_a_side_that_gets_a_back_who_fills_a_hole_at_rb2_reads_a_lineup_gain(snap):
    # With Jones and Jeanty off roster 2, Charbonnet RB27 is RB1 and Miller RB55 holds RB2, a hole.
    # Hampton RB26 at 9.70 takes RB1 and Charbonnet moves to RB2, a gain of 5.43. Addison was on the bench.
    rosters = {**snap.rosters, 2: [pid for pid in snap.rosters[2] if pid not in (JONES, JEANTY)]}
    second, _ = _reads(_trade(2, [ADDISON], 12, [HAMPTON]), snap.model_copy(update={"rosters": rosters}))
    fit = second["roster fit"]
    assert fit.reason == ("You go from 1 RB in the top 36 to 2 and keep 4 WRs in the top 36, and your lineup scores "
                          "more.")


# Roster 10 starts Emeka Egbuka WR37 at WR2, a hole, and Deebo Samuel WR41 at FLEX2. Keenan Allen sits on its bench.
KEENAN_ALLEN = "1479"


def test_a_side_with_the_same_hole_before_and_after_reads_no_new_hole(snap):
    # Tuten RB15 takes RB2, Judkins and Monangai take the flex spots, and Deebo Samuel sits, a gain of 4.16.
    # Egbuka holds WR2 before and after, so his hole is not new and the read names only the gain.
    tenth, _ = _reads(_trade(10, [KEENAN_ALLEN], 12, [TUTEN]), snap)
    fit = tenth["roster fit"]
    assert fit.reason == ("You go from 3 RBs in the top 36 to 4 and keep 1 WR in the top 36, and your lineup scores "
                          "more.")


def test_a_side_that_gets_the_highest_value_player_and_opens_a_new_hole_reads_both(snap):
    # St. Brown at 90.0 is the highest-value player, and roster 2 gets him. Its RB2 slot opens a hole at Miller RB55.
    # Jones and Jeanty get chart rows, so trade value picks St. Brown.
    snap = _with_values(snap, {ST_BROWN: 90.0, JONES: 10.0, JEANTY: 10.0})
    second, _ = _reads(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    fit = second["roster fit"]
    assert fit.reason == ("You go from 3 RBs in the top 36 to 1 and go from 4 WRs in the top 36 to 6, and you get the "
                          "better player, but Charbonnet is out with no return week on file.")


def test_a_lineup_gain_that_opens_a_new_hole_reads_the_gain_and_the_hole(slow_snap):
    # Real trade 3: roster 4 gives McConkey and Stevenson for Skattebo and Collins, a gain of 4.75.
    # Stevenson RB23 held FLEX2, and Worthy WR45 takes it.
    # McConkey is Out with no return week, so his FLEX1 slot is a hole before the trade, and Worthy's would not be
    # new. The test is about a new hole, so McConkey is back in week 6 here.
    snap = _before_real_trade(slow_snap, 3)
    snap = snap.model_copy(update={"returns": {**snap.returns, "11635": 6}})
    fourth, _ = _reads(_trade(4, ["11635", "7611"], 7, ["12481", COLLINS], asker=7), snap)
    fit = fourth["roster fit"]
    # Worthy WR45 is outside the top 36, so the count of the WRs shows the hole.
    assert fit.reason == ("You go from 3 RBs in the top 36 to 2 and keep 3 WRs in the top 36, and your lineup scores "
                          "more.")


def test_a_side_that_gives_its_starter_for_his_handcuff_and_opens_a_hole_reads_the_loss(slow_snap):
    # Roster 12 gives Tuten, Emanuel Wilson, and Pollard for Mitchell, who backs up Hampton at LAC.
    # Hampton RB26 moves up to RB1 and Mitchell RB39 takes RB2.
    twelfth, _ = _reads(_trade(12, [TUTEN, E_WILSON, POLLARD], 11, [MITCHELL]), _lac_snap(slow_snap))
    assert twelfth["handcuff"].reason == "Mitchell backs up your RB, Hampton, on the Chargers depth chart."
    fit = twelfth["roster fit"]
    assert fit.reason == "You go from 4 RBs in the top 36 to 1."


# Roster 1 starts Davante Adams WR20 at FLEX2, with Jordyn Tyson WR44 at 7.76 next on its bench.
# Roster 6 starts Pat Freiermuth TE10 at FLEX2, with Malik Washington WR38 and Blake Corum RB42 on its bench.
# Hunter Henry sits on the bench of roster 4 at TE20.
E_WILSON, ADAMS, FREIERMUTH, CORUM, HUNTER_HENRY = "11435", "2133", "7600", "11586", "3214"

RICE, JUDKINS = "10229", "12512"


def test_a_flex_slot_with_a_wr_below_36_is_a_hole(snap):
    # Tyson takes FLEX2, a loss of 3.98. The count of the WRs in the top 36 shows the hole.
    # Adams and Rashee Rice are back in week 6 here. Out with no return week, each holds a flex slot as a hole before
    # the trade, so the hole at Tyson would not be new.
    snap = snap.model_copy(update={"returns": {**snap.returns, ADAMS: 6, RICE: 6}})
    first, _ = _reads(_trade(1, [ADAMS], 2, [ADDISON]), snap)
    fit = first["roster fit"]
    assert fit.reason == "You go from 4 WRs in the top 36 to 3."


def test_a_flex_slot_with_a_te_at_20_is_not_a_hole(snap):
    # Henry takes FLEX2 at 6.78, a change of -2.65, about the same. TE20 is above the line at TE, so he is no hole.
    sixth, _ = _reads(_trade(6, [FREIERMUTH, M_WASHINGTON, CORUM], 4, [HUNTER_HENRY]), snap)
    fit = sixth["roster fit"]
    assert fit.reason == "You keep 2 RBs in the top 36, keep 3 WRs in the top 36 and keep 2 TEs in the top 24."


def test_a_def_slot_never_makes_a_hole(snap):
    # Roster 1 gives its only defense, so the DEF slot is empty, a loss of 5.36. The read names a loss, not a hole.
    # Roster 2 has no defense before or after, and its DEF slot makes no hole either.
    first, _ = _reads(_trade(1, ["TB"], 2, [ADDISON]), snap)
    assert first["roster fit"].reason == "You keep 4 WRs in the top 36, and your lineup scores less."


def test_a_starting_slot_with_no_player_is_a_hole_and_each_new_hole_is_named(snap):
    # Roster 2 gives all five of its backs, so no player can fill RB1 or RB2.
    second, _ = _reads(_trade(2, [JONES, JEANTY, CHARBONNET, LOVE, MILLER], 12, ["6801"]), snap)
    fit = second["roster fit"]
    assert fit.reason == "You go from 3 RBs in the top 36 to 0 and go from 4 WRs in the top 36 to 5."


# Bye weeks from the nflverse fixture. The trade week is 6, so the return window is weeks 6 to 8.
# Roster 5 has no hole before a trade. Its bench holds Michael Wilson WR25, Woody Marks RB34, and Gesicki TE17, who can
# each cover a flex starter who is out.
# Roster 6 starts Parker Washington WR18 of JAX, bye week 7, and roster 5 starts Denzel Boston WR23 of CLE, bye week 11.
P_WASHINGTON, BOSTON, MICHAEL_WILSON, DEVONTA_SMITH, GESICKI = "9487", "13346", "10232", "7525", "4993"


def _without(snap, roster_id: int, player: str):
    return snap.model_copy(update={"rosters": {**snap.rosters, roster_id: [
        pid for pid in snap.rosters[roster_id] if pid != player]}})


def _with_bye(snap, team: str, week: int):
    schedules = {**snap.schedules, team: snap.schedules[team].model_copy(update={"bye_week": week})}
    return snap.model_copy(update={"schedules": schedules})


def _washington_for_boston(snap):
    # Boston gets the higher trade value, so roster 5 does not get the highest-value player.
    fifth, _ = _reads(_trade(5, [BOSTON], 6, [P_WASHINGTON]), _with_values(snap, {BOSTON: 30.0, P_WASHINGTON: 20.0}))
    return fifth["roster fit"]


def test_a_starter_with_his_bye_in_week_n_plus_1_and_a_bench_cover_above_the_line_is_no_hole(slow_snap):
    # Parker Washington takes a flex spot on roster 5, and Michael Wilson WR25 sits on its bench.
    # His bye in week 7 is no hole.
    fit = _washington_for_boston(slow_snap)
    assert "hole" not in fit.reason


def test_a_starter_with_his_bye_in_week_n_plus_1_and_no_bench_cover_is_no_hole(slow_snap):
    # With Michael Wilson gone, no bench receiver covers Parker Washington in week 7, and a bye is no hole.
    fit = _washington_for_boston(_without(slow_snap, 5, MICHAEL_WILSON))
    assert "hole" not in fit.reason


def test_a_starter_with_his_bye_in_week_n_plus_3_is_no_hole(slow_snap):
    # JAX moves its bye to week 9, past the window, so Parker Washington needs no cover.
    fit = _washington_for_boston(_with_bye(_without(slow_snap, 5, MICHAEL_WILSON), "JAX", 9))
    assert "hole" not in fit.reason


def test_two_starters_with_byes_in_the_window_and_one_bench_cover_give_no_hole(slow_snap):
    # PHI moves its bye to week 7, so DeVonta Smith at WR1 and Parker Washington both miss week 7. A bye is no hole.
    fit = _washington_for_boston(_with_bye(slow_snap, "PHI", 7))
    assert "hole" not in fit.reason


def test_a_starter_due_back_in_week_n_plus_2_needs_cover(slow_snap):
    # The returns file has Parker Washington back in week 8. Roster 5 keeps no bench player who can cover a flex spot.
    bare = _without(_without(_without(slow_snap, 5, MICHAEL_WILSON), 5, MARKS), 5, GESICKI)
    fit = _washington_for_boston(bare.model_copy(update={"returns": {**bare.returns, P_WASHINGTON: 8}}))
    assert fit.reason == ("You keep 3 WRs in the top 36, and Washington is due back in week 8, and no other player "
                          "covers him.")
    covered = _washington_for_boston(slow_snap.model_copy(
        update={"returns": {**slow_snap.returns, P_WASHINGTON: 8}}))
    assert not _names_a_hole(covered)


def test_a_starter_due_back_in_week_n_plus_6_is_a_hole(slow_snap):
    # Back in week 12 is past the window, so his slot is a hole even with Michael Wilson on the bench to cover.
    snap = slow_snap.model_copy(update={"returns": {**slow_snap.returns, P_WASHINGTON: 12}})
    fit = _washington_for_boston(snap)
    assert fit.reason == "You keep 4 WRs in the top 36, and Washington is due back in week 12."


# Roster 6 holds Zay Flowers WR10 of BAL and Kenneth Walker RB2 of KC, and each takes a starting slot on a roster here.
# Roster 12 is in the race with no WR1 or RB1 hole. Roster 5 is in a playoff spot. Roster 4 is out of the race with an
# RB1 hole already, so Walker pushes a second back into a new hole if the bye reads.
# The player given has the higher trade value, so the side does not get the highest-value player. The tests move the bye of the team of the player the side gets to week 6, the trade week.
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
    # Malik Washington WR38 does not start for roster 12, so his bye costs the team nothing.
    fit = _roster_fit_for(slow_snap, 12, KINCAID, MALIK_WASHINGTON)
    assert "hole" not in fit.reason


def test_a_team_in_the_race_whose_lineup_gains_with_a_starter_on_bye_in_week_n_reads_the_gain_and_the_hole(slow_snap):
    fit = _roster_fit_for(slow_snap, 12, KINCAID, WALKER)
    assert fit.reason == ("You go from 4 RBs in the top 36 to 5 and go from 2 TEs in the top 24 to 1, and your lineup "
                          "scores more, but Walker has his bye in week 6, and you need the win.")


def test_a_team_in_the_race_that_gives_a_starter_with_his_bye_in_week_n_reads_no_hole_for_him(slow_snap):
    # Bhayshul Tuten starts for roster 12, and JAX has its bye in week 6. The team that gives him reads no bye.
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
    # The schedule read says the sources are missing, so the roster fit read stays one sentence.
    assert reads["schedule"].reason == "The schedule sources are not available."


# Roster 12 starts Bhayshul Tuten RB15 of JAX, bye week 7. Its bench backs are Omarion Hampton RB26, Tony Pollard
# RB30, and Tyjae Spears RB61. Josh Downs WR46 sits on the bench of roster 11.
DOWNS = "9500"


def test_a_trade_that_gives_away_the_only_bench_cover_for_a_bye_opens_no_hole(slow_snap):
    # The best lineup of roster 12 does not change, and a bye is no hole.
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [DOWNS]), slow_snap)
    fit = twelfth["roster fit"]
    assert "hole" not in fit.reason


def test_with_no_schedule_map_no_bye_hole_reads_and_the_schedule_read_names_the_missing_sources(slow_snap):
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [DOWNS]), slow_snap.model_copy(update={"schedules": None}))
    fit = twelfth["roster fit"]
    assert fit.reason == "You go from 4 RBs in the top 36 to 3 and keep 5 WRs in the top 36."
    assert twelfth["schedule"].reason == "The schedule sources are not available."


# The best lineup is a measure of depth, not the lineup a manager sets, so no fact names a slot.
def test_the_fact_sheet_names_no_slot_that_a_player_takes(snap):
    for trade in (_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), _trade(2, [LOVE], 12, ["NE"])):
        sheet = trade_fact_sheet(trade, snap)
        assert not [fid for fid in sheet if fid.endswith(".slot")]
        assert not [f.text for f in sheet.values() if "sits on the bench" in f.text or " takes " in f.text]


# Miller is RB55 at 4.27 a game, so his RB2 slot is a hole and he never counts toward depth. A hand count of the
# saved weeks gives the 54 backs above him, by points per game of weeks 2 to 5. "ahead" marks a back out now who
# counts for his projection ahead.
# Jahmyr Gibbs 27.28, Kenneth Walker 23.83, Bijan Robinson 21.22, Kyren Williams 20.45, James Cook 19.10, Jaylen Warren
# 18.92, Derrick Henry 18.25, Christian McCaffrey 17.62, Chuba Hubbard 17.27, Jonathan Taylor 16.82, Javonte Williams
# 16.20, Bucky Irving 13.60, Aaron Jones 13.30, Saquon Barkley 12.64 ahead, Bhayshul Tuten 12.47, Josh Jacobs 12.21
# ahead, Emanuel Wilson 11.82, Breece Hall 11.68 ahead, Ollie Gordon 11.38, Brian Robinson 11.38, Ashton Jeanty 10.98,
# D'Andre Swift 10.48, Rhamondre Stevenson 10.32, David Montgomery 10.29 ahead, Travis Etienne 9.98 ahead, Omarion
# Hampton 9.70, Zach Charbonnet 9.58 ahead, Chase Brown 9.18, Braelon Allen 9.00, Tony Pollard 8.95, Quinshon Judkins
# 8.94 ahead, MarShawn Lloyd 8.50, Kyle Monangai 8.44 ahead, Woody Marks 8.32, Rachaad White 8.13, Jordan Mason 8.12
# ahead, Alvin Kamara 7.80, Cam Skattebo 7.55, Keaton Mitchell 7.45, J.K. Dobbins 7.25, RJ Harvey 7.23, Blake Corum
# 7.12, Jacory Croskey-Merritt 6.81 ahead, TreVeyon Henderson 6.38, Kimani Vidal 6.30, De'Von Achane 6.25, Jonathon
# Brooks 5.58 ahead, Chris Rodriguez 5.53, Jadarian Price 5.52 ahead, Rico Dowdle 5.40, Tank Bigsby 5.10, Tyler Allgeier
# 5.08, Samaje Perine 5.03, Kenny Gainwell 4.75.
# Roster 2 holds Jones RB13, Jeanty RB21, and Charbonnet RB27 above the line at RB, with Miller RB55 and Love RB75
# below it. At WR it holds Chase WR8, Olave WR14, Tucker WR31, and Wan'Dale Robinson WR36, with Addison WR53 below.
# Roster 12 holds Tuten RB15, Emanuel Wilson RB17, Hampton RB26, and Pollard RB30 above the line at RB, and
# Higgins WR15, DJ Moore WR22, and Luther Burden WR32 at WR beside St. Brown and Wilson.
def test_a_trade_that_drops_a_sides_rb_depth_from_three_to_one_gives_a_depth_fact_with_both_counts(snap):
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    assert sheet["2.depth.rb"].text == "For All You Need Is Love, the RBs in the top 36 go from 3 to 1."
    assert sheet["2.depth.rb"].numbers == ["36", "3", "1"]
    assert sheet["2.depth.wr"].text == "For All You Need Is Love, the WRs in the top 36 go from 4 to 6."
    assert sheet["12.depth.rb"].text == "For Amon-Ra Dawg Your Team, the RBs in the top 36 go from 4 to 6."
    assert sheet["12.depth.wr"].text == "For Amon-Ra Dawg Your Team, the WRs in the top 36 go from 5 to 3."


# Bo Girds holds Lamar Jackson QB5, Out with no return week, and Tyler Shough QB17 on its bench. Malik Washington
# sits on its bench. Roster 8 starts Jared Goff QB2.
LAMAR, MALIK_WASHINGTON, GOFF = "4881", "11610", "3163"


def test_the_depth_fact_counts_the_players_who_can_play_now_when_a_player_above_the_line_cannot(snap):
    # Lamar Jackson is in the top 24 but cannot play in the trade week, so the count of QBs who can play now differs.
    assert cannot_play_now(snap, LAMAR)
    facts = team_facts(_trade(6, [MALIK_WASHINGTON], 8, [GOFF]), snap)
    assert facts["6.depth.qb"].text == ("For Bo Girds, the QBs in the top 24 go from 2 to 3. Of them, the QBs who can "
                                        "play now go from 1 to 2.")
    assert facts["6.depth.qb"].numbers == ["24", "2", "3", "1", "2"]
    # Each QB of roster 8 can play now, so its depth fact keeps the one count.
    assert facts["8.depth.qb"].text == "For Return of T Mac, the QBs in the top 24 go from 2 to 1."


def test_the_pick_sheet_holds_the_weak_slots_now_of_the_asker_and_each_starter_who_cannot_play_now(snap):
    # Lamar Jackson starts when he can play. He cannot play now, so Shough QB17 holds QB, past the weak rank of 12.
    offer = ShortlistOffer(offer_id="o1", trade=_trade(6, [MALIK_WASHINGTON], 8, [GOFF]), fair=0.8,
                           needs={6: 0.9, 8: 0.8}, score=0.576)
    sheet = offer_sheet(offer, snap, NewsFeed(fetch=no_news))
    assert sheet["6.now"].text == (
        "For Bo Girds, the weak starting slots in week 6, of the players who can play: QB: Tyler Shough (QB17). "
        "Lamar Jackson is a starter who cannot play now. He is out with no return week on file, so he counts as back "
        "in week 14.")
    assert sheet["6.now"].players == ["Tyler Shough", "Lamar Jackson"]
    # The fact is of the asker only.
    assert "8.now" not in sheet


def test_a_position_whose_depth_count_does_not_change_gets_no_depth_fact(snap):
    # Hampton RB26 for Jeanty RB21 keeps 3 backs above the line on roster 2 and 4 on roster 12.
    sheet = trade_fact_sheet(_trade(2, [JEANTY], 12, [HAMPTON]), snap)
    assert not [fid for fid in sheet if ".depth." in fid]
    # QB and TE do not change in the trade of backs for receivers, so they get no depth fact either.
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    assert sorted(fid for fid in sheet if ".depth." in fid) == [
        "12.depth.rb", "12.depth.wr", "2.depth.rb", "2.depth.wr"]


def test_a_trade_that_drops_the_top_24_starter_count_from_four_to_three_gives_a_strength_fact_with_both_counts(snap):
    # Roster 2 starts Jones RB13, Jeanty RB21, Chase WR8, and Olave WR14, all four in the top 24. Hampton RB26 takes
    # RB2 for Jeanty, so three are in the top 24 after. Roster 12 starts Tuten RB15 and Emanuel Wilson RB17 at RB
    # before and after, so its count of 4 does not change and it gets no strength fact.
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
    # Roster 2 gives Jones and Jeanty, so Miller RB55 takes RB2 and Charbonnet, due back in week 14, takes RB1.
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), fa_snap)
    assert sheet["2.hole.rb2"].text == ("For All You Need Is Love, the trade leaves RB2 short: Kendre Miller is "
                                        "RB55. Ashton Jeanty held RB2 before the trade. The best free agent at RB is "
                                        "Tank Bigsby, RB51.")
    assert sheet["2.hole.rb1"].text == ("For All You Need Is Love, the trade leaves RB1 short: Zach Charbonnet is "
                                        "out with no return week on file. Aaron Jones held RB1 before the trade. The "
                                        "best free agent at RB is Tank Bigsby, RB51.")
    # The rank goes through Nums, so the guard accepts "RB51" in the prose.
    assert {"2", "55", "51"} <= set(sheet["2.hole.rb2"].numbers)
    assert sheet["2.hole.rb2"].players == ["Kendre Miller", "Ashton Jeanty", "Tank Bigsby"]
    # Roster 12 gives St. Brown and Wilson, so DJ Moore, out with no return week on file, takes WR2.
    # No free agent at WR has a rank.
    assert sheet["12.hole.wr2"].text == ("For Amon-Ra Dawg Your Team, the trade leaves WR2 short: DJ Moore is out "
                                         "with no return week on file. Garrett Wilson held WR2 before the trade. No "
                                         "free agent at WR has a position rank.")


def test_a_hole_with_no_free_agent_with_a_rank_gets_a_fact_that_says_so(snap):
    # The week 6 players file holds no free agent.
    sheet = trade_fact_sheet(_trade(2, [JONES, JEANTY], 12, [ST_BROWN, WILSON]), snap)
    assert sheet["2.hole.rb2"].text == ("For All You Need Is Love, the trade leaves RB2 short: Kendre Miller is "
                                        "RB55. Ashton Jeanty held RB2 before the trade. No free agent at RB has a "
                                        "position rank.")


def test_a_flex_hole_reads_the_position_of_the_player_who_holds_it(fa_snap):
    # Tyson WR44 takes FLEX2, as in the flex hole test of the roster fit read. The free agents at RB and TE do not count for him.
    snap = fa_snap.model_copy(update={"returns": {**fa_snap.returns, ADAMS: 6, RICE: 6}})
    sheet = trade_fact_sheet(_trade(1, [ADAMS], 2, [ADDISON]), snap)
    assert sheet["1.hole.flex2"].text == ("For Brock ‘N’ Roll, the trade leaves FLEX2 short: Jordyn Tyson is WR44. "
                                          "Davante Adams held FLEX2 before the trade. No free agent at WR has a "
                                          "position rank.")


def test_an_empty_flex_hole_reads_the_best_free_agent_at_every_position_the_slot_allows(fa_snap):
    # Roster 2 keeps only Burrow, Chase, Olave, and Strange and gets a defense, so no player fills FLEX1.
    # FLEX2 held Charbonnet, due back in week 14, so it was a hole before and only FLEX1 is new.
    # Waller TE9 ranks better than Bigsby RB51.
    gives = [JONES, JEANTY, CHARBONNET, LOVE, MILLER, "10213", "8126", ADDISON, "12517"]
    sheet = trade_fact_sheet(_trade(2, gives, 12, ["NE"]), fa_snap)
    assert sheet["2.hole.flex1"].text == ("For All You Need Is Love, the trade leaves FLEX1 short: no player fills "
                                          "it. Tre Tucker held FLEX1 before the trade. The best free agent at RB, WR, "
                                          "or TE is Darren Waller, TE9.")
    assert "2.hole.flex2" not in sheet


def test_an_empty_flex_hole_picks_the_free_agent_with_the_most_lineup_value_not_the_best_rank_number(fa_snap):
    # Waller scores 4.0 in each of his games here, under Bigsby's 5.10 a game. His rank number still beats Bigsby's,
    # because 26 tight ends have more lineup value and 50 backs do. Ranks at two positions count two pools.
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


# Standings through week 5: rosters 3, 6, 5, 1, 2, and 9 hold the six playoff spots,
# and roster 9 in the sixth has 5 wins.
# Roster 4 has 1 win, four games out, so it is out of the race.
# Rosters 7, 8, 10, 11, and 12 have 4 wins, one game out, so they are in the race.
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
    # Each week gives two results with the median game, so two wins are one week of results.
    assert team_race(_two_wins_out(snap, 10, median_game=True), 10) == "in_race"


def test_with_the_median_game_off_two_wins_out_is_two_weeks_out_so_the_team_is_out_of_the_race(snap):
    # Each week gives one result with no median game, so two wins are two weeks of results.
    assert team_race(_two_wins_out(snap, 10, median_game=False), 10) == "out_of_race"


def test_a_team_in_a_playoff_spot_reads_a_lineup_gain_now(snap):
    # Cook takes an RB spot on roster 3, and McCaffrey moves to flex for Dobbins.
    third, _ = _reads(_trade(3, [WICKS], 5, [COOK]), snap)
    standing = third["standing"]
    assert standing.reason == "In a playoff spot, so you need points now, and this trade adds some."


def test_a_team_in_a_playoff_spot_reads_a_player_due_back_by_the_last_regular_season_week(snap):
    # Wicks sits on roster 3's bench and Jacobs has no games in the last four weeks, so the lineup holds.
    # The returns file has Jacobs back in week 7.
    # His projection ahead would start him on roster 3, so this case drops the projections to reach the return bet.
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap.model_copy(update={"projections_ahead": None}))
    standing = third["standing"]
    assert standing.reason == ("In a playoff spot, so you need points by the playoffs, and Jacobs is due back before "
                               "them.")


def _with_bounds(snap, **bounds):
    return snap.model_copy(update={"as_of": snap.as_of.model_copy(update=bounds)})


def test_the_return_bet_reads_the_completed_week_bound_and_not_the_player_stat_bound(snap):
    # The returns file has Jacobs back in week 7. A player stat bound of 7 alone must not put his return behind us.
    snap = _with_bounds(snap.model_copy(update={"projections_ahead": None}), stats_through=7)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    standing = third["standing"]
    assert standing.reason == ("In a playoff spot, so you need points by the playoffs, and Jacobs is due back before "
                               "them.")


def test_the_lineup_value_of_a_player_due_back_reads_the_completed_week_bound_and_not_the_player_stat_bound(snap):
    # The returns file has Jacobs back in week 7. A player stat bound of 7 alone must not put his return behind us,
    # so he still counts for his projection ahead from week 7.
    snap = _with_bounds(snap.model_copy(update={"projections_ahead": {JACOBS: {7: 18.0}}}), stats_through=7)
    assert due_back_week(snap, JACOBS) == 7
    assert lineup_value(snap, JACOBS) == 18


def test_the_return_bet_of_a_known_games_week_reads_the_completed_week_bound(known_snap):
    # The player stat bound is 6 and the completed week bound is 5. A return in week 6 is still ahead.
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
    # Jacobs has no game in weeks 3 to 5, so his recent points per game are his week 6 game alone.
    snap = _jacobs_back_in_week_6(known_snap, gp=1.0, pts_half_ppr=21.0)
    assert due_back_week(snap, JACOBS) is None
    assert lineup_value(snap, JACOBS) == recent_points_per_game(snap, JACOBS) == 21
    third, eleventh = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    for side in (third, eleventh):
        assert "Jacobs" not in side["roster fit"].reason


def test_a_player_due_back_in_the_trade_week_with_no_game_yet_counts_for_his_projection_ahead(known_snap):
    # His week 6 line shows him active with no game played, so the mean of 24.0 and 12.0 from week 6 holds.
    snap = _jacobs_back_in_week_6(known_snap)
    assert due_back_week(snap, JACOBS) == 6
    assert lineup_value(snap, JACOBS) == 18


def test_a_known_game_keeps_a_later_return_week_and_the_rule_for_an_out_player_with_no_row(known_snap):
    played = _with_known_game(known_snap, JACOBS, gp=1.0, pts_half_ppr=21.0)
    # A returns row past the trade week is a return still ahead.
    assert due_back_week(played.model_copy(update={"returns": {JACOBS: 7}}), JACOBS) == 7
    # Jacobs is NA. With no returns row he is the player hurt in his game, so he counts as back at week 14.
    assert played.players[JACOBS].injury_status == "NA"
    assert due_back_week(played.model_copy(update={"returns": {}}), JACOBS) == 14


def test_a_known_game_ends_the_trend_exemption_of_a_player_due_back_in_the_trade_week(known_snap):
    before = _jacobs_back_in_week_6(known_snap)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), before)
    assert "Josh Jacobs is due back, so his use does not count." in third[TREND].reason
    played = _jacobs_back_in_week_6(known_snap, gp=1.0, pts_half_ppr=21.0, off_snp=50.0, rec_tgt=4.0)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), played)
    # His one game gives a share with no direction yet, so the reason has no sentence for him and no note either.
    assert "due back" not in third[TREND].reason
    assert snap_share(played.stats, JACOBS, 6).weeks_used == [6]


def test_a_known_game_ends_the_return_bet_of_a_player_due_back_in_the_trade_week(known_snap):
    played = _jacobs_back_in_week_6(known_snap, gp=1.0, pts_half_ppr=0.0).model_copy(
        update={"projections_ahead": None})
    assert not _return_bet(played, JACOBS)
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), played)
    assert "Jacobs" not in third["standing"].reason


def test_the_player_stat_readers_read_the_player_stat_bound_and_not_the_completed_week_bound(snap):
    # A completed week bound of 0 alone must not move any number that reads the player stats.
    moved = _with_bounds(snap, completed_through=0)
    for pid in (COLLINS, CROSKEY, MCCAFFREY):
        assert recent_points_per_game(moved, pid) == recent_points_per_game(snap, pid)
    trade = _trade(4, [COLLINS, CROSKEY], 3, [MCCAFFREY])
    for before, after in zip(_reads(trade, snap), _reads(trade, moved)):
        # The position rank reads every player in the league. A bound of 0 puts each player with no week 5 game
        # last, so a count of the players in the top N can move. Every other word must not.
        fit_after, fit_before = after["roster fit"], before["roster fit"]
        assert _without_numbers(fit_after.reason) == _without_numbers(fit_before.reason)
        assert after[TREND] == before[TREND]


def _without_numbers(reason: str) -> str:
    """The reason with each number cut out, such as a count of the players in the top N, and each plural with it."""
    return re.sub(r"\b(QB|RB|WR|TE)s\b", r"\1", re.sub(r"\d+", "", reason))


def test_the_player_stat_readers_of_a_known_games_week_read_its_games(known_snap):
    # The two bounds differ here, so a reader on the completed week bound gives the numbers of the week before.
    at_week_5 = _with_bounds(known_snap, stats_through=5)
    # McCaffrey scored 26.2 in week 6, so weeks 3 to 6 give (19.6 + 14.5 + 15.8 + 26.2) / 4.
    assert recent_points_per_game(known_snap, MCCAFFREY) == Decimal("19.025")
    assert recent_points_per_game(at_week_5, MCCAFFREY) == Decimal("17.625")
    trade = _trade(4, [COLLINS, CROSKEY], 3, [MCCAFFREY])
    assert _reads(trade, known_snap) != _reads(trade, at_week_5)
    # The share readers take the same bound, so the shares read week 6 and the fact sheet says so too.
    assert snap_share(known_snap.stats, ODUNZE, 6).weeks_used == [5, 6]
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), known_snap)
    assert f"Odunze plays {snap_share(known_snap.stats, ODUNZE, 6).percent}% of the snaps" in first[TREND].reason
    sheet = trade_fact_sheet(_trade(1, [WATSON], 4, [ODUNZE]), known_snap)
    # On a game day the record ends a week before the player stats, so the fact names both bounds.
    assert ("Player stats run through the known games of week 6. The record runs through week 5."
            in sheet["trade.week"].text)
    assert "Every stat" not in sheet["trade.week"].text
    # With the two bounds equal, one bound covers every stat.
    equal = trade_fact_sheet(_trade(1, [WATSON], 4, [ODUNZE]), at_week_5)
    assert "Every stat runs through week 5." in equal["trade.week"].text


# Nico Collins on roster 4 scored 8.1 in week 5 and 27.3 in week 4, and played no game in weeks 2 and 3.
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
    # Weeks 3 to 6 give (27.3 + 8.1 + 30) / 3 with the week 6 game, and (27.3 + 8.1) / 2 without it.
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
    # McCaffrey played every week from 1 to 5, so a window that slid to weeks 3 to 6 would drop his week 2 game.
    known = _known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, _no_week_6_line(MCCAFFREY))
    assert known.as_of.stats_through == 6
    # Weeks 2 to 5 give (20.6 + 19.6 + 14.5 + 15.8) / 4, as before week 6.
    assert recent_points_per_game(known, MCCAFFREY) == recent_points_per_game(snap, MCCAFFREY) == Decimal("17.625")
    assert points_per_game(known.stats, MCCAFFREY, 6) == points_per_game(snap.stats, MCCAFFREY, 5)


def test_trend_reads_the_known_game_shares_and_names_no_week(known_snap, snap):
    # Odunze plays 93% of the snaps in weeks 4 and 5, and 97% in weeks 5 and 6 with the known game.
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), known_snap)
    trend = first[TREND]
    assert "Odunze plays 97% of the snaps (up)" in trend.reason
    assert "week" not in trend.reason


# Malik Nabers on roster 8 gains snap share and target share over weeks 5 and 6.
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
    # The snap share skips the week 6 game and never reads it as zero snaps.
    assert snap_share(pending.stats, NABERS, 6) == snap_share(snap.stats, NABERS, 5)
    assert snap_share(pending.stats, NABERS, 6).weeks_used == [4, 5]
    # The target share, the points, and the red zone touches read the week 6 line.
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


# Mike Evans, a WR on roster 1, and Wan'Dale Robinson, a WR on roster 2, played week 6 with flat shares.
EVANS, W_ROBINSON = "2216", "8126"


def test_the_trend_reads_a_week_n_wopr_row_when_the_file_has_it_and_ends_a_week_before_without_it(known_snap):
    # Evans gains 15 points of WOPR in both windows, so the read holds and only the weeks of the window move.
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
    # Roster 3 loses McCaffrey at 17.63. Saquon Barkley counts for 12.64 from week 14 and takes his RB spot, a loss
    # of 4.99.
    # Saquon Barkley is Out and has no row in the returns file.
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
    # McCaffrey at 64.0 is worth more than Collins at 46.5.
    fourth, _ = _reads(_trade(4, [COLLINS], 3, [MCCAFFREY]), snap)
    standing = fourth["standing"]
    assert standing.reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, and you get him.")


def test_a_team_out_of_the_race_reads_that_it_gives_the_highest_value_player_for_a_lineup_gain_now(snap):
    # Smith-Njigba takes Collins's WR spot on roster 4, a gain of 6.99.
    # At 20.0 he is worth less than Collins at 46.5.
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
    # Roster 4 gives Collins 46.5 for Kincaid 31.5 and Wilson 27.5, so roster 12 gets one player, the top one.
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


# The week 6 Josh Jacobs trade: roster 11 got Jacobs and Devaughn Vele from roster 12
# for Bhayshul Tuten and Garrett Wilson. Jacobs was suspended. The returns file has him back in week 7.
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
    # Roster 11 is 4-6 and seventh through week 5, so this case moves it into the sixth playoff spot to test the bet.
    snap = _in_a_playoff_spot(_before_the_jacobs_trade(snap), 11)
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), snap)
    standing = eleventh["standing"]
    assert "Jacobs is due back before them" in standing.reason


def test_the_jacobs_trade_reads_no_bet_on_jacobs_for_a_team_in_the_race(snap):
    # With the real standings through week 5, roster 11 is in the race, one game out of the last spot.
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), _before_the_jacobs_trade(snap))
    assert eleventh[STANDING].reason.startswith("Outside a playoff spot but still in the race")
    assert "Jacobs" not in eleventh[STANDING].reason


# The week 6 trade between rosters 6 and 7: roster 7 got Patrick Mahomes and Brian Robinson for Lamar Jackson.
MAHOMES, LAMAR = "4046", "4881"


def test_a_lineup_change_below_the_fit_threshold_is_no_loss_for_the_highest_value_player(
        fixture_raw_dir, fixture_history_root, chart_week6):
    # With stats through week 5, the lineup of roster 7 gains 4.15, so the gain alone shows.
    # This case reads the trade on the Tuesday after week 6, so points per game cover weeks 3 to 6.
    # Mahomes at 15.14 takes the QB spot from Lamar Jackson at 19.66, and Brian Robinson starts at flex.
    # The best lineup of roster 7 changes by about -0.60, which is less than the fit threshold.
    snap = build_snapshot(load_raw(fixture_raw_dir), fixture_history_root, chart_week6, trade_week=7, client=CLIENT)
    rosters = dict(snap.rosters)
    rosters[7] = [pid for pid in rosters[7] if pid not in (MAHOMES, B_ROBINSON)] + [LAMAR]
    rosters[6] = [pid for pid in rosters[6] if pid != LAMAR] + [MAHOMES, B_ROBINSON]
    # Lamar Jackson is Out with no return week, so his projection ahead would set his value. Healthy, he keeps 19.66.
    snap = _with_status(snap.model_copy(update={"rosters": rosters}), LAMAR, None)
    _, seventh = _reads(_trade(6, [MAHOMES, B_ROBINSON], 7, [LAMAR]), snap)
    fit = seventh["roster fit"]
    assert fit.reason == ("You keep 1 QB in the top 24 and go from 2 RBs in the top 36 to 3, and you get the better "
                          "player.")


# Snap and target share directions through week 5, the last two weeks against the two before.
# Rome Odunze on roster 4 is up in both. Christian Watson on roster 1 is down in both.
# Rashee Rice on roster 1 is down in snap share and up in target share.
ODUNZE, WATSON, RICE = "11620", "8167", "10229"


def test_trend_reads_the_rising_player_and_the_falling_player_with_the_players_it_gets_first(snap):
    first, fourth = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    # The players it gets come first. The mark shows the direction of each share.
    assert first["trend and usage"].reason == (
        "Odunze plays 93% of the snaps (up), sees 25% of the targets (up), and averages 6.1 air yards per target; "
        "Watson plays 74% of the snaps (down), sees 25% of the targets (down), and averages 14.0 air yards per target.")
    assert fourth["trend and usage"].reason == (
        "Watson plays 74% of the snaps (down), sees 25% of the targets (down), and averages 14.0 air yards per target; "
        "Odunze plays 93% of the snaps (up), sees 25% of the targets (up), and averages 6.1 air yards per target.")


def test_trend_reads_each_share_when_the_shares_point_both_ways(snap):
    # Roster 4 gets Watson, who is down, and Rice, who is down in snap share and up in target share.
    _, fourth = _reads(_trade(1, [WATSON, RICE], 4, [ODUNZE]), snap)
    # Rice played no game in week 5, so his shares cover weeks 3 and 4.
    assert fourth["trend and usage"].reason == (
        "Watson plays 74% of the snaps (down), sees 25% of the targets (down), and averages 14.0 air yards per target; "
        "Rice plays 41% of the snaps (down), sees 31% of the targets (up), and averages 3.7 air yards per target; "
        "Odunze plays 93% of the snaps (up), sees 25% of the targets (up), and averages 6.1 air yards per target.")


# Roster 2 gives Ja'Marr Chase and Jeremiyah Love, each down in both shares through week 5.
# Roster 6 gives Malik Washington, flat in snap share and up in target share.
CHASE, LOVE, M_WASHINGTON = "7564", "13287", "11610"


def test_trend_reason_gives_the_moved_shares_of_each_player_in_the_chase_trade(snap):
    _, sixth = _reads(_trade(2, [CHASE, LOVE], 6, [M_WASHINGTON]), snap)
    trend = sixth["trend and usage"]
    # Love is an RB, so his clause gives the carry share and no air yards. Washington's snap share is flat, so it has
    # no mark.
    assert trend.reason == (
        "Chase plays 52% of the snaps (down), sees 19% of the targets (down), and averages 5.8 air yards per target; "
        "Love plays 47% of the snaps (down), takes 70% of the carries, and sees 3% of the targets (down); "
        "Washington plays 83% of the snaps, sees 65% of the targets (up), and averages 5.3 air yards per target.")


def test_trend_reason_gives_each_share_of_its_own_weeks_and_names_no_week(snap):
    # With no team snaps in week 5, Chase's snap share covers weeks 3 and 4, and his target share weeks 4 and 5.
    week5 = snap.stats.weeks[5]
    stats = {**week5.stats, CHASE: {**week5.stats[CHASE], "tm_off_snp": 0.0}}
    weeks = {**snap.stats.weeks, 5: week5.model_copy(update={"stats": stats})}
    snap = snap.model_copy(update={"stats": snap.stats.model_copy(update={"weeks": weeks})})
    _, sixth = _reads(_trade(2, [CHASE], 6, [M_WASHINGTON]), snap)
    assert sixth["trend and usage"].reason == (
        "Chase plays 54% of the snaps (down), sees 19% of the targets (down), and averages 5.8 air yards per target; "
        "Washington plays 83% of the snaps, sees 65% of the targets (up), and averages 5.3 air yards per target.")


def test_trend_reason_gives_a_clause_with_no_mark_to_a_player_with_flat_shares(snap):
    # Harvey's shares are flat, so his clause has the numbers and no mark.
    _, fourth = _reads(_trade(1, [WATSON, HARVEY], 4, [ODUNZE]), snap)
    reason = fourth["trend and usage"].reason
    assert "Watson plays 74% of the snaps (down)" in reason
    assert "Odunze plays 93% of the snaps (up)" in reason
    assert "Harvey plays 41% of the snaps, takes 22% of the carries, and sees 31% of the targets;" in reason


# Both shares are flat through week 5 for RJ Harvey on roster 1, with 3 red-zone touches,
# and for Alvin Kamara on roster 9, with 5.
HARVEY, KAMARA = "12489", "4035"


def test_the_trend_reads_red_zone_use_when_every_share_is_flat(snap):
    first, _ = _reads(_trade(1, [HARVEY], 9, [KAMARA]), snap)
    assert first["trend and usage"].reason == (
        "Kamara plays 34% of the snaps, takes 36% of the carries, and sees 16% of the targets; "
        "Harvey plays 41% of the snaps, takes 22% of the carries, and sees 31% of the targets; "
        "the shares are flat, and the players you get have more red-zone use.")


# Both shares are flat through week 5 for Jameson Williams, a WR on roster 4 with 3 red-zone touches,
# and for Michael Wilson, a WR on roster 5 with 9.
# Each played weeks 1 to 5, so the WOPR window is weeks 2 to 5.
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
    # Williams moves 7 points, under the WOPR swing of 8.
    snap = _with_wopr(snap, {J_WILLIAMS: [40, 40, 47, 47], M_WILSON: [50] * 4})
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert fourth["trend and usage"].reason.endswith(
        "the shares are flat, and the players you get have more red-zone use.")


def test_a_wopr_that_points_both_ways_reads_red_zone_use(snap):
    # Both WOPRs rise, so each side gets a gain and gives a gain.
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
    # Week 3 has no stat lines, so the played weeks skip it and the window would be weeks 1, 2, 4, and 5.
    # Week 1 has a WOPR, so only the outage check keeps that window from deciding.
    week3 = snap.stats.weeks[3].model_copy(update={"stats": {}})
    stats = snap.stats.model_copy(update={"weeks": {**snap.stats.weeks, 3: week3}})
    snap = _with_wopr(snap.model_copy(update={"stats": stats}), {J_WILLIAMS: [40, 40, 55, 55], M_WILSON: [50] * 4})
    snap.wopr[J_WILLIAMS][1] = 40
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 5, [M_WILSON]), snap)
    assert "WOPR" not in fourth["trend and usage"].reason


def test_a_running_backs_wopr_is_never_read(snap):
    # Harvey and Kamara are RBs, so Kamara's rising WOPR leaves the read at red-zone use.
    snap = _with_wopr(snap, {HARVEY: [10] * 4, KAMARA: [10, 10, 30, 30]})
    first, _ = _reads(_trade(1, [HARVEY], 9, [KAMARA]), snap)
    assert first["trend and usage"].reason.endswith(
        "the shares are flat, and the players you get have more red-zone use.")


NO_REPORT_NOTE = "The injury report is not available, so no count of report weeks ran."


def test_injury_reads_a_player_out_now_with_no_return_week(snap):
    # Saquon Barkley is Out and has no row in the returns file. Wicks is Questionable, which is not out.
    third, tenth = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    # A Sleeper Out with no NFL game status of the trade week does not count, so the read never calls him out.
    assert third[INJURY].reason == NO_REPORT_NOTE
    # Wicks is not out, and the snapshot has no injury report, so the read says no count ran.
    assert tenth[INJURY].reason == "The injury report is not available, so no count of report weeks ran."


def test_injury_names_the_return_week_of_a_player_out_now(slow_snap):
    # The trade week is 6, so a return in week 9 is past the return window.
    snap = slow_snap.model_copy(update={"returns": {SAQUON: 9}})
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third[INJURY].reason == "Barkley is out until week 9. Saquon Barkley has no injury report count on file."


@pytest.mark.parametrize("week", [7, 8])
def test_injury_names_a_return_week_inside_the_return_window_and_the_missing_report_count(slow_snap, week):
    # The trade week is 6 and stats run through week 5. A return in week 7 or 8 is near, but the return week is still
    # news. The id map fixture lacks Barkley, so the read also says that no count of report weeks ran for him.
    snap = slow_snap.model_copy(update={"returns": {SAQUON: week}})
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third[INJURY].reason == (
        f"Barkley is out until week {week}. Saquon Barkley has no injury report count on file.")
    assert third[HANDCUFF].reason.endswith("Saquon Barkley has no handcuff check on file.")
    # No read names an inner part: not the id map, and not a chart.
    assert [read.reason for read in third.values() if "id map" in read.reason or "chart" in read.reason] == []


# Chris Olave on roster 2 is on the injury report in weeks 2 and 6, and in week 5 with no status.
# Jakobi Meyers on roster 3 is never on it.
OLAVE, OLAVE_GSIS, MEYERS = "8144", "00-0037239", "5947"


def _with_report_weeks(snap, gsis: str, weeks: list[int]):
    injuries = {**snap.injuries, gsis: {**snap.injuries[gsis], **{week: "Questionable" for week in weeks}}}
    return snap.model_copy(update={"injuries": injuries})


def test_injury_never_reads_a_count_of_report_weeks(slow_snap):
    # Weeks 2, 3, 4, and 6 are on the report, but the Questionable status of week 6 and the past weeks never count.
    third, _ = _reads(_trade(3, [MEYERS], 2, [OLAVE]), _with_report_weeks(slow_snap, OLAVE_GSIS, [3, 4]))
    assert third[INJURY].silent


def test_the_injury_report_of_a_known_games_week_ends_at_the_completed_week(known_snap):
    # The player stats run through week 6 here, but the injury report ends at week 5.
    # Weeks 3, 4, and 6 are on the report. The status of week 6 is the one of the trade week, so the fact names it.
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


# Matthew Golden and Pat Freiermuth are on roster 6 and have an id map entry, so roster 3 gets both from roster 6.
GOLDEN, GOLDEN_GSIS, FREIERMUTH_GSIS = "12501", "00-0040667", "00-0036894"

# Each case: Golden's and Freiermuth's Sleeper status, returns row, and report by week. The read names the first
# player it gets who counts, so its reason names only him. No player who counts gives the silent read.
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
    # Roster 3 gets Golden, then Freiermuth. The trade week is 6.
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


# Each case: Golden's Sleeper status, returns row, report by week, practice by week, then the text of the injury fact
# of the trade fact sheet and of the sell high sheet. The trade week is 6, so the report of week 5 is the week before.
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
    # The mark alone counts. Saquon Barkley's Sleeper status is cleared, so only the returns file marks him.
    snap = _out_for_season(_with_status(snap, SAQUON, None), SAQUON)
    third, tenth = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third["injury"].reason == "Barkley is out for the season."
    assert tenth[INJURY].reason == "The injury report is not available, so no count of report weeks ran."


def test_injury_names_the_season_mark_before_the_no_near_return_check(snap):
    # Saquon Barkley is Out with no returns row, so he is out with no near return too. The season reason wins.
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), _out_for_season(snap, SAQUON))
    assert third["injury"].reason == "Barkley is out for the season."


def test_a_player_on_ir_with_no_season_mark_is_not_out_for_the_season(snap):
    # Sleeper's IR status alone is not the mark, so the player is due back and reads as out with no near return.
    snap = _with_status(snap, SAQUON, "IR")
    assert SAQUON not in snap.out_for_season
    assert due_back_week(snap, SAQUON) == CLIENT.settings.return_by_week
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    # The rule counts him back by the return-by week, but no week is on file, so the row names none.
    assert third["injury"].reason == "Barkley is out with no return week on file."


def test_a_player_out_for_the_season_is_never_due_back_or_a_return_bet(snap):
    # A stale returns row must not make him due back. The season mark wins over it.
    snap = _out_for_season(snap.model_copy(update={"returns": {SAQUON: 9}}), SAQUON)
    assert due_back_week(snap, SAQUON) is None
    assert not _return_bet(snap, SAQUON)
    assert lineup_value(snap, SAQUON) == 0


def test_injury_names_the_return_week_of_a_player_due_back_after_the_return_window(snap):
    # Jacobs is suspended and due back in week 10: past the return window, but before the playoffs.
    snap = _with_values(_before_the_jacobs_trade(snap).model_copy(update={"returns": {JACOBS: 10}}), {JACOBS: 0.5})
    eleventh, _ = _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), snap)
    assert eleventh[INJURY].reason == "Jacobs is out until week 10."


# Omarion Hampton on roster 12 holds the top trade value on the week 6 chart, so he is a star.
# Rome Odunze on roster 4 and Luther Burden on roster 12 are CHI receivers. Odunze is up in snap and target share.
# Brock Purdy on roster 1 is the only SF quarterback. His snap share is up, and his target share is flat.
STAR, BURDEN, PURDY, BURROW = "12507", "12519", "8183", "6770"

NO_UPSIDE = "No player it gets is a top player out now or gets more work."


def test_a_side_that_gets_a_star_out_now_with_no_return_week_reads_the_upside(snap):
    # Hampton is Out with no row in the returns file, so he would be out with no near return.
    fourth, twelfth = _reads(_trade(4, [COLLINS], 12, [STAR]), _with_status(snap, STAR, "Out"))
    assert fourth["upside"].reason == "Hampton is a top RB, out now with no return week on file."
    # Roster 12 gives the star return bet, and the upside reads the players a side gets only.
    assert twelfth["upside"].reason == NO_UPSIDE


def test_a_side_that_gives_a_star_return_bet_reads_no_upside_for_him(snap):
    # Roster 12 gives Hampton, a star out now, and gets Collins, so no player it gets is a bet.
    _, twelfth = _reads(_trade(4, [COLLINS], 12, [STAR]), _with_status(snap, STAR, "Out"))
    assert twelfth["upside"].reason == NO_UPSIDE


def test_a_side_that_gets_a_star_out_for_the_season_reads_no_upside(snap):
    snap = _out_for_season(_with_status(snap, STAR, "Out"), STAR)
    fourth, _ = _reads(_trade(4, [COLLINS], 12, [STAR]), snap)
    assert fourth["upside"].reason == NO_UPSIDE
    assert fourth["injury"].reason == "Hampton is out for the season."


def test_a_rb_13th_at_his_position_is_no_star_return_bet(snap):
    # Hampton at 2.0 sits under Tuten at 3.0 and Stevenson at 2.5, so he is the 13th RB on the chart, past the
    # top 12. He is still 24th of the 25 players on the chart.
    snap = _with_values(_with_status(snap, STAR, "Out"), {STAR: 2.0})
    fourth, _ = _reads(_trade(4, [COLLINS], 12, [STAR]), snap)
    assert CLIENT.settings.star_rank_by_position["RB"] == 12
    assert fourth[UPSIDE].reason == NO_UPSIDE
    assert fourth["injury"].reason == NO_REPORT_NOTE


def test_a_qb_4th_at_his_position_and_47th_on_the_chart_is_a_star_return_bet(snap):
    # Lamar Jackson is Out with no return week. At 1.0 he sits under 24 players on the chart. Twenty two players off
    # the chart join it at 2.0, one of them a QB, so he is the 4th QB and 47th overall.
    off_chart = [pid for pid in sorted(snap.players) if pid not in snap.chart.values]
    qb = next(pid for pid in off_chart if snap.players[pid].position == "QB")
    others = [pid for pid in off_chart if snap.players[pid].position in ("RB", "WR", "TE")][:21]
    snap = _with_values(snap, {LAMAR: 1.0, qb: 2.0, **{pid: 2.0 for pid in others}})
    assert 1 + sum(1 for value in snap.chart.values.values() if value > 1.0) == 47
    # On the week 6 snapshot roster 6 holds Lamar Jackson, so roster 7 gets him back for Mahomes.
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
    # Burrow moves to SF and is out for the season, so Purdy's role opens. Only his snap share points up.
    players = {**snap.players, BURROW: snap.players[BURROW].model_copy(update={"nfl_team": "SF"})}
    snap = _out_for_season(snap.model_copy(update={"players": players}), BURROW)
    assert snap.usage_shares(PURDY)[0].direction == "up"
    _, third = _reads(_trade(1, [PURDY], 3, [WICKS]), snap)
    assert third["upside"].reason == NO_UPSIDE


# The LAC depth chart: Omarion Hampton on roster 12 first, then Keaton Mitchell and Kimani Vidal on roster 11.
# The id map fixture lacks them, so the tests join their gsis_ids here.
MITCHELL, HAMPTON, VIDAL = "9511", "12507", "11647"

LAC_IDS = {MITCHELL: "00-0038454", HAMPTON: "00-0040666", VIDAL: "00-0039391"}


# Mitchell takes 24 of 94 LAC carries in weeks 3 to 5, or 25.5%, so the gate frees him.
# At 4 carries a game he takes 12 of 82, or 15%, so he is a handcuff.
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
    # The id map fixture lacks Pollard, so the reason of roster 11 also names him.
    assert eleventh["handcuff"].reason.startswith("No player it gets is a handcuff.")


def test_a_freed_backup_with_a_chart_row_reads_as_no_handcuff(slow_snap):
    # Mitchell takes 25.5% of the LAC carries, so he is no handcuff.
    snap = _with_values(_with_ids(slow_snap, LAC_IDS), {MITCHELL: 10.0})
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [MITCHELL]), snap)
    assert twelfth["handcuff"].reason == (
        "Mitchell backs up your RB, Hampton, on the Chargers depth chart, but he takes 26% of the carries, "
        "so he is no handcuff.")


def test_a_backup_whose_starter_is_on_another_roster_is_no_handcuff(slow_snap):
    # Roster 7 has no LAC starter, so Mitchell backs up no one there.
    seventh, _ = _reads(_trade(7, [B_ROBINSON], 11, [MITCHELL]), _with_ids(slow_snap, LAC_IDS))
    assert seventh["handcuff"].reason == "No player it gets is a handcuff."


# Amon-Ra St. Brown starts at WR for roster 12. Mitchell sits on its bench after the trade.
ST_BROWN = "7547"


def test_roster_fit_reads_that_a_handcuff_loss_does_not_count(slow_snap):
    # LAC moves its bye to week 12, past the window. Otherwise Hampton starts at FLEX2 with his bye in week 7 and no
    # cover, and that hole reads too, as a handcuff never hides a hole.
    twelfth, _ = _reads(_trade(12, [ST_BROWN], 11, [MITCHELL]), _with_bye(_lac_snap(slow_snap), "LAC", 12))
    fit = twelfth["roster fit"]
    assert fit.reason == (
        "You keep 4 RBs in the top 36 and go from 5 WRs in the top 36 to 4, and your lineup scores less, but Mitchell "
        "is a handcuff, so the loss does not count.")


def test_roster_fit_counts_the_lineup_loss_of_a_freed_backup(slow_snap):
    # Mitchell takes 25.5% of the LAC carries, so he is no handcuff, and the lineup loss counts.
    twelfth, _ = _reads(_trade(12, [ST_BROWN], 11, [MITCHELL]), _with_ids(slow_snap, LAC_IDS))
    fit = twelfth["roster fit"]
    assert "handcuff" not in fit.reason


# The NE depth chart: Rhamondre Stevenson on roster 7 first, then TreVeyon Henderson on roster 8.
# Henderson's snap share is down through week 5. The Carolina defense has no share direction and no red-zone use.
STEVENSON, HENDERSON, CAR_DEF = "7611", "12529", "CAR"

NE_IDS = {STEVENSON: "00-0036875", HENDERSON: "00-0040734"}


# The other NE backs take 11, 21, and 21 carries in weeks 3 to 5. Henderson takes 26 of 79, or 33%.
# At 3 carries a game he takes 9 of 62, or 15%. At 11 a game he takes 33 of 86, or 38%.
# Edge: with Stevenson at 29 carries, Henderson at 16 takes 16 of 65, or 24.6%, and at 17 takes 17 of 66, or 25.8%.
EDGE_STEVENSON, EDGE_UNDER, EDGE_OVER = {3: 7.0, 4: 13.0, 5: 9.0}, {3: 5.0, 4: 5.0, 5: 6.0}, {3: 5.0, 4: 6.0, 5: 6.0}

THIN, REAL = {3: 3.0, 4: 3.0, 5: 3.0}, {3: 11.0, 4: 11.0, 5: 11.0}


def _ne_snap(slow_snap, carries=THIN):
    """The week 5 bound snapshot with the NE gsis_ids, and Henderson at `carries` in weeks 3 to 5."""
    return with_carries(_with_ids(slow_snap, NE_IDS), HENDERSON, carries)


def test_the_carry_share_reads_the_last_3_played_games(slow_snap):
    # The share is exact, so a gate can compare it. The reason rounds it.
    assert carry_share(slow_snap.stats, HENDERSON, 5) == pytest.approx(100 * 26 / 79)
    assert carry_share(_ne_snap(slow_snap).stats, HENDERSON, 5) == pytest.approx(100 * 9 / 62)
    assert carry_share(_ne_snap(slow_snap, REAL).stats, HENDERSON, 5) == pytest.approx(100 * 33 / 86)
    # Henderson played no game in week 1, so through week 2 he has 1 played game and no share.
    assert carry_share(slow_snap.stats, HENDERSON, 2) is None


def test_a_backup_at_38_percent_of_the_carries_is_no_handcuff(slow_snap):
    snap = _ne_snap(slow_snap, REAL)
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    assert trade_handcuffs(trade, snap) == []
    seventh, _ = _reads(trade, snap)
    assert seventh["handcuff"].reason == (
        "Henderson backs up your RB, Stevenson, on the Patriots depth chart, but he takes 38% of the carries, "
        "so he is no handcuff.")
    # His falling snap share counts now, so the trend reads him as it reads any running back.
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
    # 24.6% rounds to 25%, but the exact share is below the gate, so he is a handcuff.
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
    # Through week 2 Henderson has 1 played game, at 16 of 26 carries.
    one_game = _with_bounds(_with_ids(slow_snap, NE_IDS), stats_through=2)
    assert trade_handcuffs(trade, one_game) == [HENDERSON]
    # With no carries in any stat line, no team has carry data.
    snap = _with_ids(slow_snap, NE_IDS)
    weeks = {week: past.model_copy(update={"stats": {pid: {k: v for k, v in line.items() if k != "rush_att"}
                                                     for pid, line in past.stats.items()}})
             for week, past in snap.stats.weeks.items()}
    no_carries = snap.model_copy(update={"stats": snap.stats.model_copy(update={"weeks": weeks})})
    assert carry_share(no_carries.stats, HENDERSON, 5) is None
    assert trade_handcuffs(trade, no_carries) == [HENDERSON]


def test_a_known_game_can_lift_a_backup_over_the_carry_gate(fixture_raw_dir, fixture_history_root, chart_week6,
                                                            fixture_nflverse_dir, tmp_path):
    # Henderson takes 7 of 36 NE carries in week 6. At 3 carries in weeks 4 and 5, weeks 4 to 6 give 13 of 84,
    # or 15%.
    cache = tmp_path / "nflverse"
    shutil.copytree(fixture_nflverse_dir, cache)
    slow = load_slow_sources(cache, 2026, 6, fixture_history_root)
    known = _with_ids(_known_games_snap(fixture_raw_dir, fixture_history_root, chart_week6, slow=slow), NE_IDS)
    known = with_carries(known, HENDERSON, {4: 3.0, 5: 3.0})
    assert (known.as_of.stats_through, known.as_of.completed_through) == (6, 5)
    trade = _trade(7, [CAR_DEF], 8, [HENDERSON])
    assert trade_handcuffs(trade, known) == [HENDERSON]
    # A breakout of 20 carries in a Thursday game gives 26 of 97, or 27%, before the week is complete.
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
    # The id map fixture lacks Mitchell, so roster 12 gets a player with no gsis_id.
    twelfth, _ = _reads(_trade(12, [POLLARD], 11, [MITCHELL]), slow_snap)
    injury, handcuff = twelfth["injury"], twelfth["handcuff"]
    assert injury.reason.endswith("Keaton Mitchell has no injury report count on file.")
    assert handcuff.reason.endswith("Keaton Mitchell has no handcuff check on file.")


def test_trend_leaves_out_a_player_who_is_due_back(snap):
    # Jacobs is suspended through week 5 and due back in week 7, so he has no use to compare on either side.
    for side in _reads(_trade(11, [TUTEN, WILSON], 12, [JACOBS, VELE]), _before_the_jacobs_trade(snap)):
        assert side["trend and usage"].reason.endswith("Josh Jacobs is due back, so his use does not count.")


def test_schedule_without_its_sources_says_so(snap):
    for side in _reads(_trade(10, [SAQUON], 5, [COOK]), snap):
        schedule = side["schedule"]
        assert schedule.reason == "The schedule sources are not available."


# Byes and playoff opponents from the nflverse fixture, for a trade in week 6.
# Saquon Barkley plays for PHI, with the bye in week 10 still left. His week 15 to 17 opponents are SEA, HOU, and SF,
# ranked 18, 28, and 15 in points allowed to running backs, a mean of 20.33.
# James Cook plays for BUF, with the bye in week 7 still left. His opponents are CHI, DEN, and MIA,
# ranked 25, 7, and 6, a mean of 12.67. That is 7.67 softer, past the gap of 4.
def test_schedule_names_the_playoff_opponents_of_the_players_each_side_gets(slow_snap):
    # Of 32 defenses, rank 25 reads 8th fewest and rank 28 reads 5th fewest, so no high ordinal reads as soft.
    assert len(slow_snap.points_allowed) == 32
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), slow_snap)
    # The read names the opponents of the player each side gets.
    assert tenth[SCHEDULE].reason == (
        "Cook faces CHI (8th fewest points to RBs), DEN (7th most), and MIA (6th most) in weeks 15 to 17.")
    assert fifth[SCHEDULE].reason == (
        "Barkley has his bye in week 10 and faces SEA (15th fewest points to RBs), HOU (5th fewest), and SF (15th most) "
        "in weeks 15 to 17.")


def test_schedule_names_a_bye_only_while_it_is_still_to_come(slow_snap):
    # With the PHI bye moved to week 5, Saquon Barkley's bye is done and James Cook's bye is left.
    tenth, _ = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_bye(slow_snap, "PHI", 5))
    # The BUF bye in week 7 is the week after the trade week, so the Week line names it and this read does not.
    assert tenth[SCHEDULE].reason == (
        "Cook faces CHI (8th fewest points to RBs), DEN (7th most), and MIA (6th most) in weeks 15 to 17.")
    # Moved to week 5, the PHI bye is behind the trade week, so the read of the side that gets Barkley names no bye.
    _, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_bye(slow_snap, "PHI", 5))
    assert "bye" not in fifth[SCHEDULE].reason


def test_schedule_names_the_playoff_opponents_of_the_team_a_player_plays_for(slow_snap):
    # With the BUF opponents set to those of PHI, Cook faces the opponents that Barkley faces.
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


# The six real week 6 trades, newest first, as in the transactions file: (roster a, a gives, roster b, b gives, asker).
# The asker is the roster that made the trade in Sleeper.
# The saved rosters show the league after all six. To read one trade, the test sets back that trade and every
# trade newer than it, newest first. Roster 7 is in four trades: with roster 8, then 6, then 4, then 12.
# Brian Robinson moves in two of them, so the order matters: the 7-8 set-back puts him on roster 7,
# and the 6-7 set-back then puts him on roster 6.
REAL_TRADES = [
    (7, [HARRISON, B_ROBINSON, BIJAN], 8, ["11576", "11632", "3163", "8155"], 8),
    # The Josh Jacobs trade.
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


# Each game runs 4 points per game under or over expected.
UNDER = [(3, 10.0, 14.0), (4, 12.0, 16.0), (5, 8.0, 12.0)]


OVER = [(3, 14.0, 10.0), (4, 16.0, 12.0), (5, 12.0, 8.0)]


def test_expected_gap_reads_a_side_that_gets_a_player_under_expected_and_a_side_that_gives_him(snap):
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: UNDER}), True)
    gap = tenth["expected gap"]
    assert gap.reason.startswith("The players it gets run under their expected points, so their points can rise.")
    assert "Cook: -4.00 points per game against expected, over weeks 3, 4 and 5." in gap.reason
    # Roster 5 gives Cook under expected, so it sells low.
    assert fifth[EXPECTED].reason.startswith(
        "The players it gives run under their expected points, so their points can rise.")


def test_expected_gap_reads_a_side_that_gives_a_player_over_expected(snap):
    tenth, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), _with_expected(snap, {COOK: OVER}), True)
    assert fifth[EXPECTED].reason.startswith(
        "The players it gives run over their expected points, so their points can fall.")
    # Roster 10 gets Cook over expected, so it buys high.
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
    # Barkley has no rows in the expected file, so he has no gap either, and the reason names him too.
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


# The lineup value of a player due back. Jacobs has no games in weeks 2 to 5, and the returns file has him back in
# week 7. Wicks sits on roster 3's bench, so a trade of Wicks for Jacobs moves only the value of Jacobs.
def _with_projections(snap, projections: dict[str, dict[int, float]] | None):
    return snap.model_copy(update={"projections_ahead": projections})


def test_a_side_that_gets_a_player_due_back_gains_by_his_projection_and_the_reason_names_his_return(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}})
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap)
    fit = third["roster fit"]
    # Jacobs takes RB2 and is due back in week 7, inside the return window. Roster 3 has no bench back above the line to
    # cover him, so his slot is a new hole, and the read names the gain and the hole.
    assert lineup_value(snap, JACOBS) == 18
    assert fit.reason == (
        "You go from 3 RBs in the top 36 to 4 and keep 2 WRs in the top 36, and your lineup scores more, but Jacobs is "
        "due back in week 7, and no other player covers him.")


def test_a_team_in_a_playoff_spot_whose_lineup_gain_comes_from_a_player_due_back_names_him_and_his_return_week(snap):
    # Roster 3 holds a playoff spot. Jacobs does not play this week, so the gain comes after his return.
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(9, 15)}})
    third, _ = _reads(_trade(3, [WICKS], 11, [JACOBS]), snap.model_copy(update={"returns": {JACOBS: 9}}))
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade adds some after Jacobs returns in week 9.")


# Shakir sits on roster 3's bench. A.J. Brown and Jonathan Taylor are on roster 11.
SHAKIR, AJ_BROWN, J_TAYLOR = "8134", "5859", "6813"


def test_a_team_in_a_playoff_spot_whose_lineup_gain_comes_from_two_players_due_back_names_both_and_the_latest_week(
        snap):
    # Both start on roster 3 after the trade, so the gain comes after the later return, in week 10.
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(9, 15)},
                                    AJ_BROWN: {week: 20.0 for week in range(10, 15)}})
    third, _ = _reads(_trade(3, [WICKS, SHAKIR], 11, [JACOBS, AJ_BROWN]),
                     snap.model_copy(update={"returns": {JACOBS: 9, AJ_BROWN: 10}}))
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade adds some after Jacobs and Brown return in week 10.")


def test_a_team_in_a_playoff_spot_whose_player_due_back_sits_on_the_bench_gains_now(snap):
    # Taylor takes an RB spot on roster 3 now. Jacobs projects 1.0 a game, so he sits on the bench.
    snap = _with_projections(snap, {JACOBS: {9: 1.0}})
    third, _ = _reads(_trade(3, [WICKS, SHAKIR], 11, [JACOBS, J_TAYLOR]),
                     snap.model_copy(update={"returns": {JACOBS: 9}}))
    standing = third["standing"]
    assert standing.reason == "In a playoff spot, so you need points now, and this trade adds some."


def test_a_player_not_due_back_keeps_his_recent_points_whatever_his_projection(snap):
    # Saquon Barkley is Out with no return week, so he would count as due back. Healthy, neither player is.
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
    # With no return week and a healthy status, Jacobs is not due back, so the read uses his recent points of 0.
    healthy = _with_status(missing.model_copy(update={"returns": {}}), JACOBS, None)
    by_recent = _reads(_trade(3, [WICKS], 11, [JACOBS]), healthy)
    for side, today in zip((third, eleventh), by_recent):
        assert side["roster fit"].reason == today["roster fit"].reason
    # The roster fit read stays one sentence, so it does not name the missing projections.
    assert lineup_value(missing, JACOBS) == recent_points_per_game(missing, JACOBS)


def test_the_projection_skips_the_bye_and_stops_at_the_last_regular_week(snap):
    # Week 11 is before his return, week 13 is his bye, and week 15 is after the last regular week.
    snap = _with_projections(snap, {JACOBS: {11: 99.0, 12: 16.0, 14: 20.0, 15: 99.0}})
    assert lineup_value(snap.model_copy(update={"returns": {JACOBS: 12}}), JACOBS) == 18


def test_a_return_after_the_last_regular_week_gives_0(snap):
    snap = _with_projections(snap, {JACOBS: {15: 99.0, 16: 99.0}})
    assert lineup_value(snap.model_copy(update={"returns": {JACOBS: 15}}), JACOBS) == 0


def test_a_player_due_back_in_the_trade_week_counts_for_that_week(snap):
    snap = _with_projections(snap, {JACOBS: {6: 24.0, 7: 12.0}})
    assert lineup_value(snap.model_copy(update={"returns": {JACOBS: 6}}), JACOBS) == 18


# Saquon Barkley on roster 10 is Out and has no row in the returns file, so he counts as due back in week 14.
# Sleeper projects 0 for the weeks he is out, so the rows before week 14 never count.
SAQUON_AHEAD = {**{week: 0.0 for week in range(6, 14)}, 14: 20.0}


def test_a_player_out_with_no_return_week_counts_for_his_projection_ahead_from_week_14(snap):
    snap = _with_projections(snap, {SAQUON: SAQUON_AHEAD})
    assert lineup_value(snap, SAQUON) == 20
    assert due_back_week(snap, SAQUON) == 14
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), snap)
    assert third["injury"].reason == NO_REPORT_NOTE


def test_a_team_in_a_playoff_spot_whose_lineup_gain_comes_from_a_player_out_with_no_return_week_says_he_counts_as_back(
        snap):
    # Roster 3 holds a playoff spot. Saquon Barkley starts there at 20.0 a game, but only from week 14.
    third, _ = _reads(_trade(3, [WICKS], 10, [SAQUON]), _with_projections(snap, {SAQUON: SAQUON_AHEAD}))
    standing = third["standing"]
    assert standing.reason == (
        "In a playoff spot, so you need points now, and this trade adds some from week 14, when Barkley counts as back.")


def test_a_player_out_with_a_return_week_counts_from_that_week(snap):
    # Week 14 holds 40.0, so the mean from week 9 differs from the mean from week 14.
    snap = _with_projections(snap, {SAQUON: {**SAQUON_AHEAD, **{week: 16.0 for week in range(9, 14)}, 14: 40.0}})
    snap = snap.model_copy(update={"returns": {**snap.returns, SAQUON: 9}})
    assert lineup_value(snap, SAQUON) == 20
    assert due_back_week(snap, SAQUON) == 9


def test_a_questionable_player_keeps_his_recent_points_whatever_his_projection(snap):
    # Wicks is Questionable, which is not out.
    snap = _with_projections(snap, {WICKS: {week: 30.0 for week in range(6, 15)}})
    assert lineup_value(snap, WICKS) == recent_points_per_game(snap, WICKS)


def test_without_the_projections_a_player_out_with_no_return_week_keeps_his_recent_points(snap):
    snap = _with_projections(snap, None)
    assert lineup_value(snap, SAQUON) == recent_points_per_game(snap, SAQUON)


# Stefon Diggs on roster 3 scores 10.17 a game over weeks 2 to 5. Jacobs is due back in week 7 with no recent games.
DIGGS = "2449"


def test_with_no_chart_a_player_due_back_is_the_highest_value_player_by_his_projection(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}})
    no_chart = snap.model_copy(update={"chart": None})
    assert _highest_value_player(_trade(3, [DIGGS], 11, [JACOBS]), no_chart, []) == JACOBS


def test_with_a_chart_that_lists_every_player_trade_value_picks_the_highest_value_player(snap):
    # Jacobs projects to 18 a game, but the chart values Diggs above him, so the chart decides.
    snap = _with_values(_with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}}),
                        {DIGGS: 20.0, JACOBS: 5.0})
    assert _highest_value_player(_trade(3, [DIGGS], 11, [JACOBS]), snap, []) == DIGGS


# Jameson Williams on roster 4 scores 10.53 a game. Roster 4 is last, out of the playoff race.
J_WILLIAMS = "8148"


def test_with_no_chart_a_team_out_of_the_race_that_gets_a_player_due_back_gets_the_highest_value_player(snap):
    snap = _with_projections(snap, {JACOBS: {week: 18.0 for week in range(7, 15)}}).model_copy(update={"chart": None})
    fourth, _ = _reads(_trade(4, [J_WILLIAMS], 11, [JACOBS]), snap)
    standing = fourth["standing"]
    assert standing.reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, and you get him.")


def test_with_no_chart_a_handcuff_due_back_is_never_the_highest_value_player(slow_snap):
    # Mitchell backs up Hampton on roster 12, so he is a handcuff there. His projection of 30 does not count.
    snap = _with_projections(_lac_snap(slow_snap), {MITCHELL: {week: 30.0 for week in range(7, 15)}})
    snap = snap.model_copy(update={"chart": None, "returns": {**snap.returns, MITCHELL: 7}})
    trade = _trade(12, [POLLARD], 11, [MITCHELL])
    handcuffs = trade_handcuffs(trade, snap)
    assert handcuffs == [MITCHELL]
    assert _highest_value_player(trade, snap, handcuffs) == POLLARD


# Odunze plays for the Bears, whose week 6 game at the Falcons kicks off at 1 pm Eastern on Sunday 2026-10-18.
# Watson plays for the Packers, whose game has no kickoff here, so it counts as final.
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
    # Sleeper now lists Odunze on the Packers, but his week 6 stat row is with the Bears, whose game is on.
    snap = _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2)
    moved = snap.players[ODUNZE].model_copy(update={"nfl_team": "GB"})
    snap = snap.model_copy(update={"players": {**snap.players, ODUNZE: moved}})
    assert snap.stats.weeks[6].nfl_teams[ODUNZE] == "CHI"
    first, _ = _reads(_trade(1, [WATSON], 4, [ODUNZE]), snap)
    assert "air yards per target, game in progress;" in first[TREND].reason


def test_the_hole_reason_of_a_player_whose_known_game_is_in_progress_ends_with_the_label(
        fixture_raw_dir, fixture_history_root, chart_week6):
    # Roster 6 gives Freiermuth, Malik Washington, and Corum for Odunze, who takes FLEX2 at WR61.
    trade = _trade(6, [FREIERMUTH, M_WASHINGTON, CORUM], 4, [ODUNZE])
    on, _ = _reads(trade, _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 2))
    off, _ = _reads(trade, _chi_atl_snap(fixture_raw_dir, fixture_history_root, chart_week6, 5))
    # The roster row counts the players in the top N, so the hole fact carries the label.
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
    # Week 6: Brian Robinson on roster 7 and Keaton Mitchell on roster 11. Mitchell backs up a starter on no roster of
    # the trade, so no player is a handcuff.
    seventh, _ = _reads(_trade(7, [B_ROBINSON], 11, [MITCHELL]), _with_ids(slow_snap, LAC_IDS))
    # "No player it gets is a handcuff." and "No player it gets is a top player out now or gets more work." say nothing.
    assert seventh[HANDCUFF].silent
    assert seventh[UPSIDE].silent
    # The roster fit read and the standing read always speak.
    assert not seventh[ROSTER_FIT].silent
    assert not seventh[STANDING].silent


def test_the_usage_read_gives_the_snap_carry_and_target_shares_of_a_running_back(slow_snap):
    # Worked from the week 6 fixture. Barkley in weeks 3 and 4: 40 of 111 snaps, 17 of 46 carries, 3 of 49 targets.
    # Cook in weeks 4 and 5: 75 of 123 snaps, down from 99 of 140, 37 of 56 carries, and 3 of 31 targets.
    _, fifth = _reads(_trade(10, [SAQUON], 5, [COOK]), slow_snap)
    assert fifth[TREND].reason == (
        "Barkley plays 36% of the snaps, takes 37% of the carries, and sees 6% of the targets; "
        "Cook plays 61% of the snaps (down), takes 66% of the carries, and sees 10% of the targets.")


def test_a_quarterback_has_no_usage_clause_unless_a_share_moved(slow_snap):
    # Mahomes plays nearly every snap, with flat shares, so he has no clause. Jackson's snap share fell, so the read
    # names it and no other number of his.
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


# Trade A of week 9: roster 10, out of the race, gives Omar Cooper Jr. to roster 6, in a playoff spot, for Parker
# Washington. The saved week 8 data of the client holds the real league.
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
    # The WR line of the client is 36. Roster 10 has 2 WRs above it before and after, and gets Washington, the
    # better player by points per game. Roster 6 has 3 before and after.
    tenth, sixth = trade_a_reads
    assert tenth[ROSTER_FIT].reason == "You keep 2 WRs in the top 36, and you get the better player."
    assert sixth[ROSTER_FIT].reason == "You keep 3 WRs in the top 36."


def test_the_standing_read_names_the_race_the_need_and_whether_the_trade_meets_it(trade_a_reads):
    # Roster 10 is out of the race and gets the better player. Roster 6 holds a playoff spot, and its lineup
    # changes by less than the fit threshold.
    tenth, sixth = trade_a_reads
    assert tenth[STANDING].reason == (
        "Out of the playoff race, so you want the better player for the rest of the season, and you get him.")
    assert sixth[STANDING].reason == (
        "In a playoff spot, so you need points now, and this trade keeps your points about the same.")


def test_the_usage_read_gives_one_clause_per_player_with_the_shares_of_a_receiver(trade_a_reads):
    # Worked from the saved stat lines. Cooper: 88 of 123 snaps and 10.2 air yards per target in weeks 7 and 8.
    # Washington: 88 of 125 snaps and 42 air yards on 13 targets in weeks 6 and 8. No week and no route share show.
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
