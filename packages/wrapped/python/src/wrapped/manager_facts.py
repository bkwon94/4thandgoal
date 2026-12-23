"""
The facts of the 15 cards of the deck of each manager of Wrapped: the season, the median game, the highs and lows, the
best performance, the close calls, what could have been, the luck, the bad breaks, the swing game, the draft, the
moves, the trades, ride or die, the playoffs, and the title. A card with no story for that manager is None and drops out of the deck.
GLOSSARY.md, "Wrapped", "Deck", and "Card".
"""
from collections import Counter
from collections.abc import Collection, Sequence
from decimal import Decimal
from statistics import mean, pstdev
from typing import Literal

from pydantic import BaseModel

from league.lineup import allowed_positions
from league.numbers import ordinal, r2
from league.parse import EMPTY_SLOT
from league.standings_table import season_records, standings_order, week_median
from midseason.lineups import best_score, lineup_choices
from wrapped.breaks import BadBreak, BreakCount, bad_breaks_by_team, break_key, losses
from wrapped.draft_grade import DraftGrade, GradedPick, draft_grades, starter_points
from wrapped.league_facts import (
    Pickup,
    PlayoffGame,
    TradeCard,
    bracket_games,
    complete_transactions,
    pickups,
    playoff_game,
    trade_cards,
    transaction_counts,
    worst_key,
)
from wrapped.luck import TeamLuck, luck_table
from wrapped.season import Player, Season, Team

NARROW = Decimal(10)
BLOWOUT = Decimal(20)
LIST_SIZE = 3
Bracket = Literal["winners", "losers"]
Line = Literal["playoffs", "bye"]
Records = dict[int, tuple[int, int, float, float]]


class WeekScore(BaseModel):
    """One head-to-head game of the team: the week, the opponent, both scores, and the median of the week."""
    week: int
    opponent: Team
    score: float
    opponent_score: float
    won: bool
    week_median: float


class MedianSplit(BaseModel):
    """The head-to-head record and the median record, which sum to the record in a season with the median game."""
    head_to_head_wins: int
    head_to_head_losses: int
    median_wins: int
    median_losses: int


class YourSeason(BaseModel):
    """M1: the record, the points, the seed, the final place, and the rank of points for over the regular season. A
    season with the median game splits the record."""
    wins: int
    losses: int
    points_for: float
    points_against: float
    seed: int
    final_place: int | None
    points_for_rank: int
    teams: int
    median: MedianSplit | None = None


class MedianWeek(BaseModel):
    """One week of the median card: the score, the week median, the head-to-head result, and the median result."""
    week: int
    score: float
    week_median: float
    won: bool
    median_won: bool


class MedianGame(BaseModel):
    """M15: the median record, the seed with the median game and without it, the lucky wins, the unlucky losses, and
    the week where the median game helped or hurt the most: the lucky win or the unlucky loss with the largest gap
    between the score and the week median."""
    wins: int
    losses: int
    head_to_head_wins: int
    head_to_head_losses: int
    seed: int
    seed_without: int
    lucky_wins: list[WeekScore]
    unlucky_losses: list[WeekScore]
    biggest: WeekScore | None
    weeks: list[MedianWeek]


class HighsAndLows(BaseModel):
    """M2: the best week and the worst week, with each score of the regular season."""
    best: WeekScore
    worst: WeekScore
    weeks: list[WeekScore]


class BestPerformance(BaseModel):
    """M3: the most starter points of one player in one week for the team, and the result of that game."""
    player: Player
    points: float
    game: WeekScore


class CloseCalls(BaseModel):
    """M4: the wins and the losses by a margin under 10 points, and by a margin of 20 points or more."""
    narrow_wins: int
    narrow_losses: int
    blowout_wins: int
    blowout_losses: int


class ScheduleRecord(BaseModel):
    """The record of the team with the schedule of another team."""
    of: Team
    wins: int
    losses: int


class Luck(TeamLuck):
    """M5: the luck rank with its 4 factors, and the record with the best and the worst schedule of another team."""
    best_schedule: ScheduleRecord
    worst_schedule: ScheduleRecord


class BadBreaks(BaseModel):
    """M6: each game with a bad break and the key of its kinds. The count is of losses, and one loss can be more than
    one kind. An early exit can sit in a win."""
    count: int
    key: list[BreakCount]
    breaks: list[BadBreak]


class SwingGame(BaseModel):
    """M7: the loss of the regular season whose flip moves the final seed the most, into the playoffs or into a bye."""
    game: WeekScore
    seed: int
    seed_if_won: int
    line: Line


class BenchSave(BaseModel):
    """A bench player who would have won a loss in place of one starter."""
    week: int
    opponent: Team
    margin: float
    bench: Player
    bench_points: float
    starter: Player | None
    starter_points: float


class WhatCouldHaveBeen(BaseModel):
    """M8: the record with the best lineup each week, the points on the bench, and the best bench save of a loss."""
    best_lineup_wins: int
    best_lineup_losses: int
    wins: int
    bench_points: float
    losses_won: int
    bench_save: BenchSave | None


class YourDraft(BaseModel):
    """M9: the draft grade, the draft rank, the draft surplus, and the 2 best and the 2 worst picks by pick surplus."""
    draft_type: str
    grade: str
    rank: int
    teams: int
    surplus: float
    best: list[GradedPick]
    worst: list[GradedPick]


class GotAway(BaseModel):
    """The drop that scored the most after it left: the starter points of the player for each other team after it."""
    player: Player
    week: int
    points_after: float
    teams: list[Team]


class YourMoves(BaseModel):
    """M10: the adds, the bids won and lost, the average winning bid, the three best and the three worst pickups, and
    the drop that scored the most after it left."""
    adds: int
    bids_won: int
    bids_lost: int
    average_bid: float | None
    best: list[Pickup]
    worst: list[Pickup]
    got_away: GotAway | None


class YourTrades(BaseModel):
    """M11: each trade of the team with the starter points of each side after it, and the trade that hurt the most:
    the trade where another side got the most starter points over the team."""
    trades: list[TradeCard]
    hurt: TradeCard | None
    hurt_gap: float | None


class RideOrDie(BaseModel):
    """M12: the player on the roster the most weeks, and the player with the most starter points for the team."""
    ride: Player
    weeks: int
    mvp: Player
    mvp_points: float


class YourPlayoffs(BaseModel):
    """M13: the bracket of the team, each game of it, the seed, and the final place."""
    bracket: Bracket | None
    games: list[PlayoffGame]
    seed: int
    final_place: int | None


class TeamValue(BaseModel):
    """The value of one team for the stat of a title."""
    roster_id: int
    value: float


class YourTitle(BaseModel):
    """M14: the one stat that sets the team most apart from the league, its label, its value, the league average, and
    the value of each team for that stat."""
    stat: str
    label: str
    value: float
    league_average: float
    league: list[TeamValue]
    rank: int
    luck_rank: int | None = None


class ManagerFacts(BaseModel):
    """The facts of the cards of the deck of one manager. A card with no story is None."""
    team: Team
    season: YourSeason
    median_game: MedianGame | None
    highs_and_lows: HighsAndLows
    best_performance: BestPerformance | None
    close_calls: CloseCalls
    luck: Luck
    bad_breaks: BadBreaks | None
    swing_game: SwingGame | None
    what_could_have_been: WhatCouldHaveBeen | None
    draft: YourDraft
    moves: YourMoves
    trades: YourTrades | None
    ride_or_die: RideOrDie
    playoffs: YourPlayoffs
    title: YourTitle

    def cards(self) -> list[str]:
        """The ids of the cards with a story, in the order of the deck."""
        return [card for card, field in CARDS.items() if getattr(self, field) is not None]


CARDS: dict[str, str] = {
    "M1": "season", "M15": "median_game", "M2": "highs_and_lows", "M3": "best_performance", "M4": "close_calls",
    "M8": "what_could_have_been", "M5": "luck", "M6": "bad_breaks", "M7": "swing_game", "M9": "draft",
    "M10": "moves", "M11": "trades", "M12": "ride_or_die", "M13": "playoffs", "M14": "title",
}


def _d(value: float) -> Decimal:
    return Decimal(str(value))


def records_of(season: Season) -> Records:
    return season_records(season.history, season.last_regular_week, median_game=season.settings.median_game)


def _opponent(season: Season, week: int, roster_id: int) -> int | None:
    return next((b if a == roster_id else a for a, b in season.history.weeks[week].pairs if roster_id in (a, b)),
                None)


def week_score(season: Season, week: int, roster_id: int) -> WeekScore | None:
    """The head-to-head game of the team in the week, or None with no game."""
    other = _opponent(season, week, roster_id)
    if other is None:
        return None
    past = season.history.weeks[week]
    return WeekScore(week=week, opponent=season.teams[other], score=past.scores[roster_id],
                     opponent_score=past.scores[other], won=_d(past.scores[roster_id]) > _d(past.scores[other]),
                     week_median=r2(float(week_median(past))))


def regular_games(season: Season, roster_id: int) -> list[WeekScore]:
    return [game for n in season.regular_weeks() if (game := week_score(season, n, roster_id)) is not None]


def your_season(season: Season, roster_id: int, records: Records, median: MedianGame | None = None) -> YourSeason:
    wins, lost, points_for, against = records[roster_id]
    split = None if median is None else MedianSplit(
        head_to_head_wins=median.head_to_head_wins, head_to_head_losses=median.head_to_head_losses,
        median_wins=median.wins, median_losses=median.losses)
    return YourSeason(wins=wins, losses=lost, points_for=points_for, points_against=against,
                      seed=season.seeds[roster_id],
                      final_place=season.brackets.places(season.settings.team_count).get(roster_id),
                      points_for_rank=1 + sum(r[2] > points_for for r in records.values()),
                      teams=season.settings.team_count, median=split)


def median_game(season: Season, roster_id: int, games: list[WeekScore]) -> MedianGame | None:
    """The median card of the team, or None in a season with no median game. The median of each week is exact, so a
    score is never compared to a rounded median."""
    if not season.settings.median_game:
        return None
    head_to_head = season_records(season.history, season.last_regular_week, median_game=False)
    medians = {g.week: week_median(season.history.weeks[g.week]) for g in games}
    above = [g for g in games if _d(g.score) > medians[g.week]]
    below = [g for g in games if _d(g.score) < medians[g.week]]
    lucky = [g for g in below if g.won]
    unlucky = [g for g in above if _d(g.score) < _d(g.opponent_score)]
    biggest = max([*lucky, *unlucky], key=lambda g: (abs(_d(g.score) - medians[g.week]), -g.week), default=None)
    wins, lost, _, _ = head_to_head[roster_id]
    return MedianGame(wins=len(above), losses=len(below), head_to_head_wins=wins, head_to_head_losses=lost,
                      seed=season.seeds[roster_id], seed_without=standings_order(head_to_head).index(roster_id) + 1,
                      lucky_wins=lucky, unlucky_losses=unlucky, biggest=biggest,
                      weeks=[MedianWeek(week=g.week, score=g.score, week_median=g.week_median, won=g.won,
                                        median_won=g in above) for g in games])


def highs_and_lows(season: Season, roster_id: int) -> HighsAndLows:
    games = regular_games(season, roster_id)
    return HighsAndLows(best=max(games, key=lambda g: (g.score, -g.week)),
                        worst=min(games, key=lambda g: (g.score, g.week)), weeks=games)


def best_performance(season: Season, roster_id: int) -> BestPerformance | None:
    """The most starter points of one player in one week of a game of the team, playoffs too."""
    best: BestPerformance | None = None
    for number in season.weeks():
        game = week_score(season, number, roster_id)
        if game is None:
            continue
        for pid in season.history.weeks[number].starters.get(roster_id, []):
            points = season.points(number, pid)
            if best is None or points > best.points:
                best = BestPerformance(player=season.player(pid), points=points, game=game)
    return best


def close_calls(games: list[WeekScore]) -> CloseCalls:
    """The narrow and the blowout games: a margin under 10 points is narrow, and a margin of 20 points or more is a
    blowout."""
    margins = [(_d(g.score) - _d(g.opponent_score)) for g in games]
    return CloseCalls(narrow_wins=sum(0 < m < NARROW for m in margins),
                      narrow_losses=sum(-NARROW < m < 0 for m in margins),
                      blowout_wins=sum(m >= BLOWOUT for m in margins),
                      blowout_losses=sum(m <= -BLOWOUT for m in margins))


def _schedule_wins(season: Season, roster_id: int, schedule_of: int) -> tuple[int, int]:
    """The record of the team with the opponents of another team. A week where that team meets this team pits this
    team against the other team itself."""
    wins = lost = 0
    for number in season.regular_weeks():
        other = _opponent(season, number, schedule_of)
        if other is None:
            continue
        other = schedule_of if other == roster_id else other
        mine, theirs = _d(season.history.weeks[number].scores[roster_id]), _d(season.history.weeks[number].scores[other])
        wins += mine > theirs
        lost += mine < theirs
    return wins, lost


def luck(season: Season, roster_id: int, table: dict[int, TeamLuck]) -> Luck:
    swaps = {other: _schedule_wins(season, roster_id, other) for other in season.teams if other != roster_id}
    best = max(swaps, key=lambda o: (swaps[o][0], -o))
    worst = min(swaps, key=lambda o: (swaps[o][0], o))
    return Luck(**table[roster_id].model_dump(),
                best_schedule=ScheduleRecord(of=season.teams[best], wins=swaps[best][0], losses=swaps[best][1]),
                worst_schedule=ScheduleRecord(of=season.teams[worst], wins=swaps[worst][0], losses=swaps[worst][1]))


def bad_breaks(breaks: list[BadBreak]) -> BadBreaks | None:
    return BadBreaks(count=len(losses(breaks)), key=break_key(breaks), breaks=breaks) if breaks else None


def seed_if_won(records: Records, roster_id: int, opponent: int) -> int:
    """The seed of the team with the loss to `opponent` flipped to a win, and the points as they were."""
    flipped = dict(records)
    wins, lost, points_for, against = records[roster_id]
    flipped[roster_id] = (wins + 1, lost - 1, points_for, against)
    wins, lost, points_for, against = records[opponent]
    flipped[opponent] = (wins - 1, lost + 1, points_for, against)
    return standings_order(flipped).index(roster_id) + 1


def crossed_line(season: Season, seed: int, flipped: int) -> Line | None:
    """The line that the flip moves the team across: into a bye, else into the playoffs, else None."""
    byes, spots = season.settings.bye_count, season.settings.playoff_spots
    if flipped <= byes < seed:
        return "bye"
    if flipped <= spots < seed:
        return "playoffs"
    return None


def shown_break(breaks: Sequence[BadBreak]) -> BadBreak | None:
    """The game that the bad breaks card shows: the collapse with the highest win chance and a line of kickoffs, or
    else the loss with the smallest margin, the earliest week first."""
    collapses = [b for b in breaks if b.collapse is not None and len(b.chances) > 1]
    if collapses:
        return max(collapses, key=lambda b: b.collapse.chance if b.collapse else 0)
    return min((b for b in breaks if not b.won), key=lambda b: (abs(b.margin), b.week), default=None)


def swing_game(season: Season, roster_id: int, records: Records, games: list[WeekScore],
               shown: Collection[int] = ()) -> SwingGame | None:
    """The loss whose flip moves the final seed the most, with the closest margin first on a tie. Only a flip into the
    playoffs or into a bye counts, so a team with no such loss has no swing game. A loss of a week in `shown`, the
    game that the bad breaks card shows, never counts."""
    seed = standings_order(records).index(roster_id) + 1
    found = []
    for game in (g for g in games if _d(g.score) < _d(g.opponent_score) and g.week not in shown):
        flipped = seed_if_won(records, roster_id, game.opponent.roster_id)
        line = crossed_line(season, seed, flipped)
        if line is not None:
            found.append(SwingGame(game=game, seed=seed, seed_if_won=flipped, line=line))
    if not found:
        return None
    return max(found, key=lambda s: (s.seed - s.seed_if_won, -(s.game.opponent_score - s.game.score), -s.game.week))


def _positions(season: Season) -> dict[str, str]:
    return {pid: entry["position"] for pid, entry in season.raw.players.items() if entry.get("position")}


def bench_save(season: Season, week: int, roster_id: int, margin: float) -> BenchSave | None:
    """The bench player who beats one starter of an open slot by the most, when the gap is more than the margin."""
    row = next(m for m in season.raw.weeks[week].matchups if m.roster_id == roster_id)
    positions = {**_positions(season), **season.history.weeks[week].positions}
    starters = list(zip(season.settings.roster_slots, row.starters or []))
    bench = [pid for pid in row.players or [] if pid not in (row.starters or [])]
    best: tuple[float, str, str] | None = None
    for pid in bench:
        for slot, starter in starters:
            if positions.get(pid) not in allowed_positions(slot):
                continue
            gain = season.points(week, pid) - season.points(week, starter)
            if gain > margin and (best is None or gain > best[0]):
                best = (gain, pid, starter)
    if best is None:
        return None
    _, pid, starter = best
    game = week_score(season, week, roster_id)
    assert game is not None
    return BenchSave(week=week, opponent=game.opponent, margin=margin, bench=season.player(pid),
                     bench_points=season.points(week, pid),
                     starter=None if starter == EMPTY_SLOT else season.player(starter),
                     starter_points=season.points(week, starter))


def what_could_have_been(season: Season, roster_id: int, games: list[WeekScore]) -> WhatCouldHaveBeen | None:
    """The record with the best lineup each week, by `best_score`. It needs a loss that the best lineup wins."""
    positions = _positions(season)
    slots = list(season.settings.roster_slots)
    team = next(t for t in lineup_choices(season.history, season.last_regular_week, season.names, slots,
                                          positions).teams if t.roster_id == roster_id)
    if not team.lost_with_better:
        return None
    best_wins = 0
    for game in games:
        past = season.history.weeks[game.week]
        best = max(best_score(past, roster_id, slots, positions), _d(game.score))
        best_wins += best > _d(game.opponent_score)
    saves = [save for lost in team.lost_with_better
             if (save := bench_save(season, lost.week, roster_id, lost.margin)) is not None]
    return WhatCouldHaveBeen(best_lineup_wins=best_wins, best_lineup_losses=len(games) - best_wins,
                             wins=sum(g.won for g in games), bench_points=team.bench_points,
                             losses_won=len(team.lost_with_better),
                             bench_save=max(saves, key=lambda s: (s.bench_points - s.starter_points - s.margin, -s.week),
                                            default=None))


def your_draft(season: Season, grade: DraftGrade) -> YourDraft:
    return YourDraft(draft_type=season.raw.draft.type, grade=grade.grade, rank=grade.rank, teams=grade.teams,
                     surplus=grade.surplus, best=grade.best, worst=grade.worst)


def got_away(season: Season, roster_id: int) -> GotAway | None:
    """The drop of the team whose player scored the most starter points for the other teams after it. A player who
    comes back to the team scores nothing for this count after his return."""
    found = []
    for row in complete_transactions(season):
        if row.type == "trade":
            continue
        for pid, rid in (row.drops or {}).items():
            if rid != roster_id:
                continue
            others = {other: starter_points(season, other, pid, row.leg) for other in season.teams if other != rid}
            total = r2(sum(others.values()))
            if total > 0:
                found.append(GotAway(player=season.player(pid), week=row.leg, points_after=total,
                                     teams=[season.teams[o] for o, points in others.items() if points > 0]))
    return max(found, key=lambda g: (g.points_after, -g.week), default=None)


def your_moves(season: Season, roster_id: int) -> YourMoves:
    rows = [t for week in season.raw.weeks.values() for t in week.transactions]
    adds = sum(1 for t in complete_transactions(season) if t.type in ("waiver", "free_agent")
               for rid in (t.adds or {}).values() if rid == roster_id)
    won = [t for t in rows if t.type == "waiver" and t.status == "complete" and roster_id in (t.adds or {}).values()]
    lost = [t for t in rows if t.type == "waiver" and t.status == "failed" and roster_id in t.roster_ids]
    mine = [p for p in pickups(season) if p.team.roster_id == roster_id]
    bids = [t.settings.waiver_bid or 0 for t in won if t.settings]
    return YourMoves(adds=adds, bids_won=len(won), bids_lost=len(lost),
                     average_bid=r2(mean(bids)) if bids else None,
                     best=sorted(mine, key=lambda p: (-p.starter_points, p.week))[:LIST_SIZE],
                     worst=sorted((p for p in mine if p.bid > 0), key=lambda p: (-worst_key(p), -p.bid, p.week))[
                         :LIST_SIZE],
                     got_away=got_away(season, roster_id))


def hurt_gap(card: TradeCard, roster_id: int) -> float:
    """How many more starter points the best other side got after the trade than the team got."""
    mine = next(s.starter_points for s in card.sides if s.team.roster_id == roster_id)
    return r2(max(s.starter_points for s in card.sides if s.team.roster_id != roster_id) - mine)


def your_trades(cards: list[TradeCard], roster_id: int) -> YourTrades | None:
    mine = [card for card in cards if any(s.team.roster_id == roster_id for s in card.sides)]
    if not mine:
        return None
    hurt = max((c for c in mine if hurt_gap(c, roster_id) > 0), key=lambda c: (hurt_gap(c, roster_id), -c.week),
               default=None)
    return YourTrades(trades=mine, hurt=hurt, hurt_gap=None if hurt is None else hurt_gap(hurt, roster_id))


def ride_or_die(season: Season, roster_id: int) -> RideOrDie:
    """The player in the roster of the matchups of the team the most weeks, and the most starter points."""
    weeks = Counter(pid for n in season.weeks() for pid in season.history.weeks[n].rosters.get(roster_id, []))
    started = {pid for n in season.weeks() for pid in season.history.weeks[n].starters.get(roster_id, [])}
    points = {pid: starter_points(season, roster_id, pid) for pid in started}
    ride = max(weeks, key=lambda p: (weeks[p], points.get(p, 0.0), p))
    mvp = max(points, key=lambda p: (points[p], p))
    return RideOrDie(ride=season.player(ride), weeks=weeks[ride], mvp=season.player(mvp), mvp_points=points[mvp])


def your_playoffs(season: Season, roster_id: int) -> YourPlayoffs:
    """Each bracket game of the team. A team plays in one bracket, the winners or the losers."""
    games: dict[Bracket, list[PlayoffGame]] = {
        kind: [playoff_game(season, g, roster_id) for g in bracket_games(season, kind) if roster_id in (g.t1, g.t2)]
        for kind in ("winners", "losers")}
    in_winners = any(roster_id in r.byes for r in season.brackets.winners) or games["winners"]
    bracket: Bracket | None = "winners" if in_winners else "losers" if games["losers"] else None
    return YourPlayoffs(bracket=bracket, games=games[bracket] if bracket else [], seed=season.seeds[roster_id],
                        final_place=season.brackets.places(season.settings.team_count).get(roster_id))


TITLES: dict[str, tuple[str | None, str | None]] = {
    "wins": ("The most wins", "The fewest wins"),
    "points_for": ("The most points for", "The fewest points for"),
    "points_against": ("The most points against", "The fewest points against"),
    "narrow_wins": ("The most narrow wins", None),
    "narrow_losses": ("The most narrow losses", None),
    "blowout_wins": ("The most blowout wins", None),
    "blowout_losses": ("The most blowout losses", None),
    "bad_breaks": ("The most bad breaks", "The fewest bad breaks"),
    "transactions": ("The most moves", "The fewest moves"),
    "trades": ("The most trades", None),
    "average_bid": ("The highest average winning bid", None),
    "bench_points": ("The most points on the bench", "The fewest points on the bench"),
    "luck": ("The unluckiest team", "The luckiest team"),
    "best_week": ("The highest week", None),
    "worst_week": (None, "The lowest week"),
}


def _title_stats(season: Season, cards: dict[int, dict], records: Records) -> dict[int, dict[str, float]]:
    """The stats of each team that a title can name. The luck is the luck score, so a high value is unlucky."""
    moves = transaction_counts(season)
    bench = {t.roster_id: t.bench_points for t in lineup_choices(
        season.history, season.last_regular_week, season.names, list(season.settings.roster_slots),
        _positions(season)).teams}
    stats = {}
    for rid, card in cards.items():
        calls: CloseCalls = card["close_calls"]
        highs: HighsAndLows = card["highs_and_lows"]
        breaks: BadBreaks | None = card["bad_breaks"]
        trades: YourTrades | None = card["trades"]
        stats[rid] = {
            "wins": records[rid][0], "points_for": records[rid][2], "points_against": records[rid][3],
            "narrow_wins": calls.narrow_wins, "narrow_losses": calls.narrow_losses,
            "blowout_wins": calls.blowout_wins, "blowout_losses": calls.blowout_losses,
            "bad_breaks": breaks.count if breaks else 0, "transactions": moves[rid],
            "trades": len(trades.trades) if trades else 0, "average_bid": card["moves"].average_bid or 0.0,
            "bench_points": bench[rid], "luck": card["luck"].score,
            "best_week": highs.best.score, "worst_week": highs.worst.score,
        }
    return stats


def _luck_rank(stats: dict[int, dict[str, float]], rid: int) -> int:
    """The luck rank: the luck score, the lowest first, then the fewer points against, then the lower roster id."""
    return sorted(stats, key=lambda r: (stats[r]["luck"], stats[r]["points_against"], r)).index(rid) + 1


def _rank(label: str, stats: dict[int, dict[str, float]], rid: int, stat: str) -> int:
    """The rank of the team in the direction of the label: 1 for the team that holds the extreme. The rank of a luck
    title follows the luck rank, so "The unluckiest team" is the last luck rank."""
    if stat == "luck":
        luck = _luck_rank(stats, rid)
        return luck if label == TITLES["luck"][1] else len(stats) + 1 - luck
    value = stats[rid][stat]
    high = label == TITLES[stat][0]
    return 1 + sum(1 for row in stats.values() if (row[stat] > value if high else row[stat] < value))


def _ranked(label: str, rank: int) -> str:
    """The label with the rank, such as "The 2nd most trades", when another team holds the extreme."""
    return label if rank == 1 else label.replace("The ", f"The {ordinal(rank)} ", 1)


def titles(stats: dict[int, dict[str, float]]) -> dict[int, YourTitle]:
    """One title for each team: the stat that sets it most apart from the league, by the standard score. Each stat
    and direction goes to one team, the team furthest out first."""
    candidates = []
    for stat, (high, low) in TITLES.items():
        values = [row[stat] for row in stats.values()]
        middle, spread = mean(values), pstdev(values) or 1.0
        for rid, row in stats.items():
            score = (row[stat] - middle) / spread
            label = high if score > 0 else low if score < 0 else None
            if label is not None:
                candidates.append((abs(score), rid, stat, label, r2(middle)))
    out: dict[int, YourTitle] = {}
    taken: set[str] = set()
    for _, rid, stat, label, average in sorted(candidates, key=lambda c: (-c[0], c[1], c[2])):
        if rid in out or label in taken:
            continue
        taken.add(label)
        rank = _rank(label, stats, rid, stat)
        out[rid] = YourTitle(stat=stat, label=_ranked(label, rank), value=stats[rid][stat], league_average=average,
                             league=[TeamValue(roster_id=r, value=stats[r][stat]) for r in sorted(stats)], rank=rank,
                             luck_rank=_luck_rank(stats, rid) if stat == "luck" else None)
    return out


def manager_facts(season: Season) -> dict[int, ManagerFacts]:
    """The facts of the deck of each manager, by roster."""
    records = records_of(season)
    breaks = bad_breaks_by_team(season)
    trades = trade_cards(season)
    lucks = luck_table(season)
    grades = draft_grades(season)
    cards: dict[int, dict] = {}
    for rid, team in season.teams.items():
        games = regular_games(season, rid)
        median = median_game(season, rid, games)
        mine = bad_breaks(breaks[rid])
        shown = shown_break(mine.breaks) if mine else None
        cards[rid] = {
            "team": team, "season": your_season(season, rid, records, median), "median_game": median,
            "highs_and_lows": highs_and_lows(season, rid),
            "best_performance": best_performance(season, rid), "close_calls": close_calls(games),
            "luck": luck(season, rid, lucks), "bad_breaks": mine,
            "swing_game": swing_game(season, rid, records, games, {shown.week} if shown else set()),
            "what_could_have_been": what_could_have_been(season, rid, games),
            "draft": your_draft(season, grades[rid]),
            "moves": your_moves(season, rid), "trades": your_trades(trades, rid),
            "ride_or_die": ride_or_die(season, rid), "playoffs": your_playoffs(season, rid)}
    won = titles(_title_stats(season, cards, records))
    return {rid: ManagerFacts(**card, title=won[rid]) for rid, card in cards.items()}


def manager_lines(facts: dict[int, ManagerFacts]) -> list[str]:
    """One line per manager: the record, the seed, the final place, the title, the luck rank, the draft grade with its
    rank, and the cards with a story. A season with the median game adds the head-to-head record, the median record,
    and the seed without the median game."""
    lines = []
    for f in facts.values():
        place = f"place {f.season.final_place}" if f.season.final_place else "no final place"
        m = f.median_game
        split = "" if m is None else (f", head-to-head {m.head_to_head_wins}-{m.head_to_head_losses}, median "
                                      f"{m.wins}-{m.losses}")
        without = "" if m is None else f", seed {m.seed_without} without the median game"
        lines.append(f"{f.team.manager} ({f.team.team}): {f.season.wins}-{f.season.losses}{split}, seed "
                     f"{f.season.seed}{without}, {place}, {f.title.label}, luck rank {f.luck.rank}, draft grade "
                     f"{f.draft.grade} ({ordinal(f.draft.rank)}). Cards: {' '.join(f.cards())}.")
    return lines
