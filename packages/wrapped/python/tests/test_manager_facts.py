"""
Tests of the facts of the deck of each manager, on the saved Sleeper sample of cpc 2025 with the saved nflverse
kickoffs of 2025.
"""
import pytest

from wrapped.league_facts import TradeCard, TradeSide
from wrapped.manager_facts import (
    CARDS,
    TITLES,
    WeekScore,
    close_calls,
    got_away,
    manager_facts,
    manager_lines,
    records_of,
    regular_games,
    seed_if_won,
    shown_break,
    starter_points,
    swing_game,
    titles,
    your_draft,
    your_trades,
)
from wrapped.season import Season, Team

ALWAYS = ["M1", "M2", "M3", "M4", "M5", "M9", "M10", "M12", "M13", "M14"]
A = Team(roster_id=1, team="A", manager="a")
B = Team(roster_id=2, team="B", manager="b")
C = Team(roster_id=3, team="C", manager="c")


def _roster(season: Season, manager: str) -> int:
    return next(rid for rid, team in season.teams.items() if team.manager == manager)


@pytest.fixture(scope="module")
def facts(season: Season):
    return manager_facts(season)


def _game(margin: float) -> WeekScore:
    return WeekScore(week=1, opponent=B, score=100 + margin, opponent_score=100.0, won=margin > 0, week_median=100.0)


def test_close_calls_split_at_10_and_20_points():
    calls = close_calls([_game(m) for m in (9.99, 10.0, 19.99, 20.0, -9.99, -10.0, -19.99, -20.0)])
    assert (calls.narrow_wins, calls.narrow_losses, calls.blowout_wins, calls.blowout_losses) == (1, 1, 1, 1)


def test_the_facts_of_dkim475(season: Season, facts):
    mine = facts[_roster(season, "dkim475")]
    assert (mine.season.wins, mine.season.losses) == (6, 8)
    assert (mine.season.points_for, mine.season.points_against) == (1521.52, 1486.5)
    calls = mine.close_calls
    assert (calls.narrow_wins, calls.narrow_losses, calls.blowout_wins, calls.blowout_losses) == (1, 3, 4, 3)
    assert mine.bad_breaks is not None
    by_week = {b.week: b for b in mine.bad_breaks.breaks}
    assert by_week[9].margin == -0.14 and by_week[9].kinds == ["one_score_loss", "lost_as_favorite"]
    assert by_week[4].kinds == ["collapse"] and by_week[4].collapse is not None
    assert mine.bad_breaks.count == 7
    assert mine.swing_game is not None and mine.swing_game.game.week == 12
    assert mine.what_could_have_been is not None


def test_each_manager_has_the_cards_that_always_show(facts):
    assert len(facts) == 12
    assert all(set(ALWAYS) <= set(f.cards()) for f in facts.values())
    assert list(CARDS) == [f"M{n}" for n in range(1, 15)]


def test_each_title_holds_the_value_of_each_team_for_its_stat(facts, season: Season):
    title = facts[_roster(season, "bkwon")].title
    assert (title.stat, title.value, title.league_average) == ("trades", 9, 3.5)
    assert sorted(row.roster_id for row in title.league) == sorted(season.teams)
    assert next(row.value for row in title.league if row.roster_id == _roster(season, "bkwon")) == 9
    assert sum(row.value for row in title.league) / len(title.league) == 3.5


def test_a_title_names_the_rank_of_a_team_that_is_not_the_extreme(facts):
    labels = {f.team.team: f.title.label for f in facts.values()}
    assert labels["To Infinity and Bijan"] == "The 2nd most points on the bench"
    assert labels["Mr. Steinfeld & Sons"] == "The 2nd highest average winning bid"
    assert labels["Super Lamario Bros"] == "The most trades"


def test_each_manager_has_a_title_of_its_own(facts):
    labels = [f.title.label for f in facts.values()]
    assert len(set(labels)) == len(labels) == 12


def test_the_best_performance_is_the_most_starter_points_of_one_player_in_one_week(season: Season, facts):
    best = facts[_roster(season, "dkim475")].best_performance
    assert best is not None
    assert (best.player.name, best.points, best.game.week, best.game.won) == ("Jahmyr Gibbs", 49.9, 12, False)


def test_the_luck_card_has_the_all_play_record_and_the_schedules(season: Season, facts):
    luck = facts[_roster(season, "dkim475")].luck
    assert (luck.all_play_wins, luck.all_play_losses, luck.points_against_rank) == (87, 67, 3)
    assert (luck.best_schedule.of.manager, luck.best_schedule.wins) == ("jkwak03", 10)
    assert (luck.worst_schedule.of.manager, luck.worst_schedule.wins) == ("wsh5022", 6)


def test_the_swing_game_is_the_loss_whose_flip_moves_the_seed_into_the_playoffs(season: Season):
    rid = _roster(season, "dkim475")
    swing = swing_game(season, rid, records_of(season), regular_games(season, rid))
    assert swing is not None
    assert (swing.game.week, swing.game.opponent.manager, swing.seed, swing.seed_if_won, swing.line) == (
        12, "TeamJu", 9, 6, "playoffs")


def test_the_swing_game_skips_only_the_game_that_the_bad_breaks_card_shows(season: Season, facts):
    for rid, m in facts.items():
        shown = shown_break(m.bad_breaks.breaks) if m.bad_breaks else None
        skip = {shown.week} if shown else set()
        expected = swing_game(season, rid, records_of(season), regular_games(season, rid), skip)
        assert m.swing_game == expected, m.team.team
        if m.swing_game and shown:
            assert m.swing_game.game.week != shown.week, m.team.team


def test_the_bad_breaks_card_shows_the_collapse_or_else_the_closest_loss(facts):
    for m in facts.values():
        if not m.bad_breaks:
            continue
        shown = shown_break(m.bad_breaks.breaks)
        collapses = [b for b in m.bad_breaks.breaks if b.collapse is not None and len(b.chances) > 1]
        if collapses:
            assert shown == max(collapses, key=lambda b: b.collapse.chance if b.collapse else 0)
        else:
            losses = [b for b in m.bad_breaks.breaks if not b.won]
            assert shown == min(losses, key=lambda b: (abs(b.margin), b.week)), m.team.team


def test_the_draft_card_never_names_the_player_of_ride_or_die(season: Season, facts):
    lamario = next(m for m in facts.values() if m.team.roster_id == 6)
    assert lamario.ride_or_die.ride.name == "James Cook III"
    assert [t.player.name for t in lamario.draft.best] == ["George Pickens", "Tyler Warren", "Denver Broncos"]
    for rid, m in facts.items():
        ride = m.ride_or_die.ride.player_id
        assert ride not in {t.player.player_id for t in m.draft.best + m.draft.worst}, m.team.team
        assert m.draft == your_draft(season, rid, {ride}), m.team.team


def test_the_luck_title_reads_the_luckiest_team_and_a_rank_reads_before_it():
    assert TITLES["luck"] == ("The luckiest team", "The unluckiest team")
    stats = {rid: {stat: 0.0 for stat in TITLES} for rid in (1, 2, 3, 4)}
    for rid, value in ((1, 3.0), (2, 2.5), (3, -2.0), (4, -3.5)):
        stats[rid]["luck"] = value
    stats[1]["wins"] = 10.0
    labels = {rid: t.label for rid, t in titles(stats).items()}
    assert labels == {1: "The most wins", 2: "The 2nd luckiest team", 3: "The fewest wins", 4: "The unluckiest team"}


def test_a_flip_that_moves_no_seed_across_a_line_gives_no_swing_game(season: Season):
    rid = _roster(season, "tjhong0104")
    records = records_of(season)
    games = regular_games(season, rid)
    assert any(not g.won for g in games)
    assert all(seed_if_won(records, rid, g.opponent.roster_id) == 1 for g in games if not g.won)
    assert swing_game(season, rid, records, games) is None


def test_a_team_with_no_regular_season_loss_has_no_swing_game(season: Season):
    rid = _roster(season, "dkim475")
    wins = [g for g in regular_games(season, rid) if g.won]
    assert wins and swing_game(season, rid, records_of(season), wins) is None


def test_what_could_have_been_has_the_best_lineup_record_and_a_bench_save(season: Season, facts):
    could = facts[_roster(season, "dkim475")].what_could_have_been
    assert could is not None
    assert (could.best_lineup_wins, could.best_lineup_losses, could.wins, could.losses_won) == (10, 4, 6, 4)
    assert could.bench_points == 166.8
    save = could.bench_save
    assert save is not None and save.starter is not None
    assert (save.week, save.bench.name, save.bench_points, save.starter.name, save.starter_points) == (
        13, "Kyle Monangai", 19.0, "Tyrone Tracy Jr.", 3.8)
    assert save.bench_points - save.starter_points > save.margin


def test_ride_or_die_has_the_most_weeks_and_the_most_starter_points(season: Season, facts):
    ride = facts[_roster(season, "dkim475")].ride_or_die
    assert (ride.ride.name, ride.weeks, ride.mvp.name, ride.mvp_points) == (
        "Christian McCaffrey", 17, "Christian McCaffrey", 356.9)


def test_a_player_dropped_and_added_again_scores_nothing_after_the_drop_for_others(season: Season):
    rid = _roster(season, "dkim475")
    monangai = next(pid for pid, entry in season.raw.players.items() if entry.get("full_name") == "Kyle Monangai")
    assert starter_points(season, rid, monangai, 1) == 40.7
    assert all(starter_points(season, other, monangai, 1) == 0 for other in season.teams if other != rid)
    away = got_away(season, rid)
    assert away is not None and away.player.name != "Kyle Monangai"
    assert away.points_after > 0 and all(t.roster_id != rid for t in away.teams)


def test_the_moves_card_counts_adds_and_bids(season: Season, facts):
    moves = facts[_roster(season, "dkim475")].moves
    assert moves.bids_won > 0 and moves.average_bid is not None
    assert moves.best == sorted(moves.best, key=lambda p: -p.starter_points)
    assert len(moves.best) == 3 and len(moves.worst) <= 3


def test_the_draft_card_ranks_the_best_picks_by_starter_points_for_the_team(season: Season, facts):
    card = facts[_roster(season, "dkim475")].draft
    assert card.draft_type == "auction"
    assert [t.starter_points for t in card.best] == sorted((t.starter_points for t in card.best), reverse=True)
    assert all(t.price is not None and t.fate in ("stayed", "traded", "dropped") for t in card.best + card.worst)


def test_the_trade_that_hurt_compares_each_other_side_of_a_trade_of_three_teams():
    def side(team: Team, points: float) -> TradeSide:
        return TradeSide(team=team, got=[], picks=0, dollars=0, starter_points=points)

    three = TradeCard(week=6, sides=[side(A, 50.0), side(B, 40.0), side(C, 90.0)], total=180.0, gap=50.0)
    even = TradeCard(week=8, sides=[side(A, 60.0), side(B, 60.0)], total=120.0, gap=0.0)
    card = your_trades([three, even], 1)
    assert card is not None and card.hurt == three and card.hurt_gap == 40.0
    won = your_trades([three], 3)
    assert won is not None and won.hurt is None
    assert your_trades([even], 3) is None


def test_the_manager_lines_give_one_line_per_manager(facts):
    lines = manager_lines(facts)
    assert len(lines) == 12
    assert any(line.startswith("dkim475 (Woody's World): 6-8, seed 9, place 7") for line in lines)
