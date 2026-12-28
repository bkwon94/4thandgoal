"""
Tests of the facts of each data card of the league deck, on the saved Sleeper sample of the finished cpc 2025 season.
"""
from league.provider.raw import RawSeason
from wrapped.league_facts import (
    Pickup,
    Player,
    bad_breaks,
    bottom,
    bracket_games,
    busiest,
    card_lines,
    champion,
    draft,
    has_bye,
    league_facts,
    league_luck,
    margins,
    playoff_game,
    playoff_games,
    points,
    projections,
    season_numbers,
    trades,
    upset_counts,
    upsets,
    waiver_wire,
    worst_key,
)
from wrapped.season import Season, Team, season_of


def test_the_season_in_numbers_counts_each_game_move_and_bid(season: Season):
    numbers = season_numbers(season)
    assert (numbers.games, numbers.regular_games, numbers.playoff_games) == (98, 84, 14)
    assert numbers.total_points == 20517.58
    assert (numbers.transactions, numbers.trades) == (451, 21)
    assert (numbers.bids_won, numbers.bids_lost, numbers.dollars_won, numbers.dollars_bid) == (160, 155, 1084, 1872)


def test_the_champion_won_the_final_143_92_to_80_04(season: Season):
    title = champion(season)
    assert title is not None
    assert (title.team.team, title.seed, title.bye) == ("Tet2 Holiday", 3, False)
    assert (title.final.loser.team, title.final.winner_score, title.final.loser_score) == ("Pukachu", 143.92, 80.04)
    assert [(g.round, g.won) for g in title.games] == [(1, True), (2, True), (3, True)]


def test_a_team_with_a_bye_plays_its_first_game_in_round_2(season: Season):
    assert has_bye(season, 1)
    assert [(g.round, g.opponent.manager, g.won) for g in playoff_games(season, 1)] == [
        (2, "justinjjoo", True), (3, "jkwak03", False)]
    assert not has_bye(season, 8)


def test_a_season_with_no_final_result_has_no_champion_and_no_bottom(sample: RawSeason):
    unfinished = season_of(sample.model_copy(update={"weeks": {n: w for n, w in sample.weeks.items() if n <= 15}}))
    assert champion(unfinished) is None
    assert bottom(unfinished, (50, 25)) is None


def test_the_points_card_names_the_most_and_least_for_and_the_most_against(season: Season):
    card = points(season)
    assert (card.most_for.team.manager, card.most_for.points) == ("tjhong0104", 1622.8)
    assert (card.least_for.team.manager, card.least_for.points) == ("bjpicard96", 1292.46)
    assert (card.most_against.team.manager, card.most_against.points) == ("markim93", 1526.04)


def _with_score(season: Season, week: int, roster_id: int, score: float) -> Season:
    past = season.history.weeks[week]
    weeks = {**season.history.weeks, week: past.model_copy(update={"scores": {**past.scores, roster_id: score}})}
    return season.model_copy(update={"history": season.history.model_copy(update={"weeks": weeks})})


def _with_projection(season: Season, week: int, roster_id: int, factor: float) -> Season:
    past = season.history.weeks[week]
    projections = {**past.projections}
    for pid in past.starters.get(roster_id, []):
        projections[pid] = projections.get(pid, 0.0) * factor
    weeks = {**season.history.weeks, week: past.model_copy(update={"projections": projections})}
    return season.model_copy(update={"history": season.history.model_copy(update={"weeks": weeks})})


def _roster(season: Season, manager: str) -> int:
    return next(rid for rid, team in season.teams.items() if team.manager == manager)


def test_the_bad_breaks_card_counts_the_losses_with_a_bad_break_of_each_team_from_high_to_low(season: Season):
    card = bad_breaks(season)
    assert card is not None
    assert [(row.team.team, row.count) for row in card.teams] == [
        ("Woody's World", 7), ("Mr. Steinfeld & Sons", 6), ("Super Lamario Bros", 6), ("Pukachu", 5),
        ("toot toot", 5), ("Worst Chase Scenario", 5), ("Hooked on BoNix", 4), ("Tet2 Holiday", 4),
        ("To Infinity and Bijan", 3), ("Lieutenant Dan's Legs", 3), ("Lil Fridge", 3), ("TOP HEAVY", 2)]
    assert [row.losses for row in card.teams] == [8, 6, 7, 5, 9, 9, 9, 6, 6, 7, 6, 6]
    assert sum(row.count for row in card.teams) == 53


def test_the_bad_breaks_card_lights_the_leader_and_keys_each_kind(season: Season):
    card = bad_breaks(season)
    assert card is not None
    assert (card.team.manager, card.count) == ("dkim475", 7)
    assert [(k.kind, k.count) for k in card.key] == [
        ("one_score_loss", 1), ("collapse", 1), ("lost_as_favorite", 5), ("above_median_loss", 2), ("early_exit", 1)]


def test_the_worst_bad_break_has_the_most_kinds_then_the_smallest_margin(season: Season):
    card = bad_breaks(season)
    assert card is not None
    assert (card.worst.week, card.worst.team.manager, card.worst.opponent.manager) == (12, "tjhong0104", "steveekimm")
    assert (card.worst.score, card.worst.opponent_score) == (99.64, 100.36)
    assert card.worst.kinds == ["one_score_loss", "collapse", "lost_as_favorite"]
    assert not card.worst.won


def test_a_tie_for_the_most_bad_breaks_goes_to_the_team_with_fewer_losses(season: Season):
    woody_wins_week_2 = _with_score(season, 2, _roster(season, "dkim475"), 130.0)
    card = bad_breaks(woody_wins_week_2)
    assert card is not None
    assert [(row.team.team, row.count, row.losses) for row in card.teams[:4]] == [
        ("toot toot", 6, 10), ("Mr. Steinfeld & Sons", 6, 6), ("Super Lamario Bros", 6, 7), ("Woody's World", 6, 7)]
    assert (card.team.team, card.count) == ("Mr. Steinfeld & Sons", 6)


def test_a_tie_for_the_most_bad_breaks_at_the_same_losses_goes_to_the_lower_roster_id(season: Season):
    changed = _with_score(season, 2, _roster(season, "dkim475"), 130.0)
    changed = _with_score(changed, 3, _roster(season, "justinjjoo"), 100.0)
    card = bad_breaks(changed)
    assert card is not None
    tied = [(row.team.team, row.team.roster_id, row.losses) for row in card.teams if row.count == 6]
    assert tied == [("toot toot", 3, 10), ("Super Lamario Bros", 6, 7), ("Woody's World", 9, 7)]
    assert card.team.team == "Super Lamario Bros"


def test_the_upsets_card_counts_33_upsets_and_the_upsets_of_each_side(season: Season):
    card = upsets(season)
    assert card is not None
    assert card.count == 33
    assert (card.wins.team.team, card.wins.count) == ("TOP HEAVY", 6)
    assert (card.losses.team.team, card.losses.count) == ("Woody's World", 5)
    assert [(g.week, g.gap) for g in card.losses.games] == [(2, 5.12), (9, 29.94), (11, 18.67), (12, 1.39), (13, 9.93)]
    assert len(card.wins.games) == 6


def test_the_upset_wins_and_losses_of_each_team_match_the_plan(season: Season):
    wins, lost = upset_counts(season)
    by_team = {season.teams[rid].team: (len(wins[rid]), len(lost[rid])) for rid in season.teams}
    assert by_team == {
        "TOP HEAVY": (6, 0), "Hooked on BoNix": (5, 3), "Lieutenant Dan's Legs": (4, 1), "toot toot": (3, 1),
        "Worst Chase Scenario": (3, 2), "Lil Fridge": (3, 3), "Mr. Steinfeld & Sons": (2, 3),
        "Super Lamario Bros": (2, 5), "Tet2 Holiday": (2, 4), "Woody's World": (2, 5), "To Infinity and Bijan": (1, 2),
        "Pukachu": (0, 4)}


def test_a_tie_on_the_side_of_the_upset_losses_goes_to_the_larger_sum_of_the_projection_gaps(season: Season):
    _, lost = upset_counts(season)
    woody, lamario = _roster(season, "dkim475"), _roster(season, "bkwon")
    assert (len(lost[woody]), len(lost[lamario])) == (5, 5)
    assert (round(sum(g.gap for g in lost[woody]), 2), round(sum(g.gap for g in lost[lamario]), 2)) == (65.05, 46.95)
    card = upsets(season)
    assert card is not None and card.losses.team.roster_id == woody


def test_when_one_team_leads_both_sides_the_right_side_takes_the_next_team(season: Season):
    top = _roster(season, "steveekimm")
    changed = season
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        opponent = next((b if a == top else a for a, b in past.pairs if top in (a, b)), None)
        if opponent is not None and past.scores[top] < past.scores[opponent]:
            changed = _with_projection(changed, number, top, 3.0)
    wins, lost = upset_counts(changed)
    assert (len(wins[top]), len(lost[top])) == (6, 6)
    card = upsets(changed)
    assert card is not None
    assert (card.wins.team.team, card.wins.count) == ("TOP HEAVY", 6)
    assert (card.losses.team.team, card.losses.count) == ("Woody's World", 5)


def test_the_biggest_upset_has_the_largest_gap_of_projections(season: Season):
    card = upsets(season)
    assert card is not None
    big = card.biggest
    assert (big.week, big.underdog.manager, big.favorite.manager) == (9, "bjpicard96", "dkim475")
    assert (big.score, big.opponent_score, big.gap) == (101.52, 101.38, 29.94)
    assert (big.underdog_projection, big.favorite_projection) == (93.33, 123.27)


def test_the_margins_card_has_the_closest_game_and_the_biggest_blowout(season: Season):
    card = margins(season)
    assert (card.closest.week, card.closest.margin) == (9, 0.14)
    assert (card.biggest.week, card.biggest.winner.manager, card.biggest.margin) == (10, "jkwak03", 97.04)


def test_the_margins_card_takes_the_next_closest_game_when_the_closest_is_the_biggest_upset(season: Season):
    shown = upsets(season)
    assert shown is not None
    card = margins(season, [(shown.biggest.week, shown.biggest.underdog.roster_id)])
    assert (card.closest.week, card.closest.winner.roster_id, card.closest.loser.roster_id) == (12, 10, 1)
    assert card.closest.margin == 0.72
    assert (card.biggest.week, card.biggest.winner.manager, card.biggest.margin) == (10, "jkwak03", 97.04)


def test_the_margins_card_never_shows_the_biggest_upset_or_the_worst_bad_break(season: Season):
    facts = league_facts(season, fees=(50, 25))
    assert facts.upsets is not None and facts.bad_breaks is not None
    worst, big = facts.bad_breaks.worst, facts.upsets.biggest
    shown = {(big.week, big.underdog.roster_id), (worst.week, worst.opponent.roster_id)}
    closest = facts.margins.closest
    assert (closest.week, closest.winner.roster_id) not in shown
    assert (closest.week, closest.winner.team, closest.loser.team, closest.margin) == (
        13, "TOP HEAVY", "Hooked on BoNix", 1.76)


def test_the_busiest_card_ranks_the_transaction_count_with_each_drop(season: Season):
    card = busiest(season)
    assert (card.most_transactions.team.manager, card.most_transactions.count) == ("bjpicard96", 60)
    assert (card.most_trades.team.manager, card.most_trades.count) == ("bkwon", 9)
    assert (card.biggest_bid.team.manager, card.biggest_bid.bid, card.biggest_bid.week) == ("dkim475", 61, 8)
    assert card.biggest_bid.player.name == "Tyrone Tracy Jr."


def test_the_waiver_wire_ranks_the_best_by_starter_points_and_the_worst_by_dollars_per_point(season: Season):
    card = waiver_wire(season)
    assert [(p.player.name, p.starter_points) for p in card.best] == [
        ("Rico Dowdle", 150.0), ("Trevor Lawrence", 140.6), ("Justin Herbert", 137.54)]
    worst = card.worst[0]
    assert (worst.player.name, worst.bid, worst.starts, worst.dollars_per_point) == ("Jaylen Wright", 41, 0, None)


def test_a_player_who_never_started_ranks_at_his_full_bid():
    team = Team(roster_id=1, team="A", manager="a")

    def pickup(bid: int, scored: float) -> Pickup:
        return Pickup(team=team, player=Player(player_id="1", name="P", position="RB"), week=3, bid=bid,
                      starts=0 if scored == 0 else 1, starter_points=scored,
                      dollars_per_point=None if scored == 0 else bid / scored)

    assert worst_key(pickup(41, 0.0)) == 41
    assert worst_key(pickup(40, 2.0)) == 20
    assert worst_key(pickup(1, 0.0)) < worst_key(pickup(40, 2.0))


def test_the_auction_draft_names_the_price_and_the_fate_of_each_pick(season: Season):
    card = draft(season)
    assert card.draft_type == "auction"
    assert [(t.player.name, t.price, t.fate) for t in card.steals] == [
        ("Chris Olave", 3, "traded"), ("Stefon Diggs", 1, "stayed"), ("Javonte Williams", 2, "traded")]
    assert [(t.player.name, t.price, t.fate) for t in card.busts] == [
        ("Malik Nabers", 48, "traded"), ("Tyreek Hill", 30, "traded"), ("Calvin Ridley", 19, "dropped")]


def test_the_draft_card_names_the_best_and_the_worst_draft_by_draft_grade(season: Season):
    card = draft(season)
    assert (card.best_draft.team.manager, card.best_draft.grade, card.best_draft.rank, card.best_draft.surplus) == (
        "wsh5022", "A", 1, 527.03)
    assert (card.worst_draft.team.manager, card.worst_draft.grade, card.worst_draft.rank,
            card.worst_draft.surplus) == ("steveekimm", "F", 12, -308.34)


def test_the_luck_card_of_the_league_has_the_2_luckiest_and_the_2_unluckiest_teams(season: Season):
    card = league_luck(season)
    assert card.teams == 12
    assert [(row.rank, row.team.team) for row in card.rows] == [
        (1, "Super Lamario Bros"), (2, "Lieutenant Dan's Legs"), (11, "Worst Chase Scenario"), (12, "Woody's World")]
    assert [row.score for row in card.rows] == [2.5, 3.5, 8.5, 9.25]


def test_the_luck_card_of_the_league_has_the_luck_score_of_each_team_in_rank_order(season: Season):
    card = league_luck(season)
    assert [row.rank for row in card.league] == list(range(1, 13))
    assert [row.score for row in card.league] == [2.5, 3.5, 4.0, 4.0, 5.75, 7.0, 7.75, 7.75, 8.25, 8.25, 8.5, 9.25]
    assert card.league[7].team.team == "To Infinity and Bijan"


def test_a_snake_draft_with_no_price_names_the_round_and_the_pick(sample: RawSeason):
    snake = sample.draft.model_copy(update={"type": "snake", "picks": [
        p.model_copy(update={"metadata": p.metadata.model_copy(update={"amount": None})}) for p in sample.draft.picks]})
    season = season_of(sample.model_copy(update={"draft": snake}))
    card = draft(season)
    assert card.draft_type == "snake"
    tiles = card.steals + card.busts
    assert tiles and all(t.price is None for t in tiles)
    by_id = {p.player_id: p for p in snake.picks}
    assert all(t.round == by_id[t.player.player_id].round for t in tiles)
    assert all(1 <= t.pick <= 12 and (t.round - 1) * 12 + t.pick == by_id[t.player.player_id].pick_no for t in tiles)
    line = card_lines(league_facts(season))[8]
    assert line.startswith("L9 The draft (snake)") and "round" in line and "$" not in line


def test_the_projections_card_has_the_surprises_and_the_letdowns(season: Season):
    card = projections(season)
    assert [(g.player.name, g.gap) for g in card.surprises] == [
        ("Seattle Seahawks", 59.88), ("Parker Washington", 51.54), ("Ryan Flournoy", 50.04)]
    assert [(g.player.name, g.gap) for g in card.letdowns] == [
        ("Lamar Jackson", -89.43), ("Baker Mayfield", -73.84), ("Jalen Hurts", -66.42)]


def test_the_trades_card_has_the_trade_of_the_year_and_the_most_lopsided_trade(season: Season):
    card = trades(season)
    assert card is not None
    assert card.count == 21
    assert [(s.team.manager, s.starter_points) for s in card.trade_of_the_year.sides] == [
        ("dkim475", 471.3), ("TeamJu", 348.7)]
    assert [(s.team.manager, s.starter_points) for s in card.most_lopsided.sides] == [
        ("justinjjoo", 479.2), ("jkwak03", 109.3)]
    assert card.most_lopsided.gap == 369.9


def test_the_bottom_card_reads_last_place_from_the_toilet_bowl_final(season: Season):
    card = bottom(season, (50, 25))
    assert card is not None
    assert (card.last.manager, card.second_last.manager) == ("heyyitsjk", "bjpicard96")
    assert [(f.team.manager, f.amount) for f in card.fees] == [("heyyitsjk", 50), ("bjpicard96", 25)]
    assert [(g.week, g.place, g.won) for g in card.toilet_bowl] == [(16, None, False), (17, 11, False)]
    no_fees = bottom(season, None)
    assert no_fees is not None and no_fees.fees == []


def test_the_final_places_7_to_12_come_from_the_losers_bracket(season: Season):
    places = season.brackets.places(12)
    assert {season.teams[rid].manager: place for rid, place in places.items() if place >= 7} == {
        "dkim475": 7, "bkwon": 8, "markim93": 9, "DumpsterFiresRUs": 10, "bjpicard96": 11, "heyyitsjk": 12}


def test_each_place_game_names_the_place_that_its_winner_takes(season: Season):
    places = season.brackets.places(12)
    for kind in ("winners", "losers"):
        for game in (g for g in bracket_games(season, kind) if g.place is not None):
            for rid in (game.t1, game.t2):
                assert rid is not None
                mine = playoff_game(season, game, rid)
                assert mine.place is not None
                assert places[rid] == (mine.place if mine.won else mine.place + 1), (kind, game.week, rid)


def test_the_card_lines_give_one_line_per_card_in_deck_order(season: Season):
    lines = card_lines(league_facts(season, fees=(50, 25)))
    assert [line.split(" ")[0] for line in lines] == [*(f"L{n}" for n in range(1, 13)), "L14"]
    assert lines[-1] == ("L14 The luck of the league: 1st Super Lamario Bros (bkwon), 2nd Lieutenant Dan's Legs "
                         "(DumpsterFiresRUs), 11th Worst Chase Scenario (markim93), 12th Woody's World (dkim475).")
    assert lines[8].endswith("The best draft: To Infinity and Bijan (wsh5022), grade A, +527.03. The worst draft: "
                             "TOP HEAVY (steveekimm), grade F, -308.34.")
    assert "Tet2 Holiday (jkwak03), seed 3, week 17, Tet2 Holiday (jkwak03) beat Pukachu (tjhong0104) 143.92 to 80.04" \
        in lines[1]
    assert "the most points for are 1622.80 by Pukachu (tjhong0104)" in lines[2]


def test_the_card_lines_of_l4_and_l5_give_each_team_the_leaders_and_the_two_games(season: Season):
    lines = card_lines(league_facts(season, fees=(50, 25)))
    assert lines[3] == (
        "L4 Bad breaks: Woody's World 7, Mr. Steinfeld & Sons 6, Super Lamario Bros 6, Pukachu 5, toot toot 5, "
        "Worst Chase Scenario 5, Hooked on BoNix 4, Tet2 Holiday 4, To Infinity and Bijan 3, Lieutenant Dan's Legs 3, "
        "Lil Fridge 3, TOP HEAVY 2. The leader is Woody's World (dkim475) with 7. The worst is week 12, Pukachu "
        "(tjhong0104) lost to TOP HEAVY (steveekimm) 99.64 to 100.36 (one_score_loss, collapse, lost_as_favorite).")
    assert lines[4] == (
        "L5 Upsets: 33 upsets. The most upset wins: TOP HEAVY (steveekimm) with 6. The most upset losses as the "
        "favorite: Woody's World (dkim475) with 5. The biggest upset: week 9, Hooked on BoNix (bjpicard96) beat "
        "Woody's World (dkim475) 101.52 to 101.38, with projections of 93.33 to 123.27.")
