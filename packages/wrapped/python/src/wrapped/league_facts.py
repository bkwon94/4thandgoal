"""
The facts of the 13 data cards of the league deck of Wrapped: the season in numbers, the champion, the points, the bad
breaks, the upsets, the margins, the busiest managers, the waiver wire, the draft, the projections, the trades, the
bottom, and the luck of the league. The awards card needs the titles of the managers, so it is not here. GLOSSARY.md, "Wrapped", "Deck", "Card".
"""
from collections import Counter
from collections.abc import Collection
from decimal import Decimal
from typing import Literal, NamedTuple

from pydantic import BaseModel

from league.history import scored_weeks
from league.models import BracketGame
from league.numbers import ordinal, r2
from league.provider.raw import RawTransaction
from midseason.draft import DraftPick, DraftRow, draft_value
from midseason.moves import stint
from midseason.records import head_to_head_games
from wrapped.breaks import BadBreak, BreakCount, bad_breaks_by_team, break_key, losses, projection
from wrapped.draft_grade import DraftRank, draft_grades
from wrapped.luck import luck_table
from wrapped.season import Player, Season, Team

Fate = Literal["stayed", "traded", "dropped"]
ADD_TYPES = ("waiver", "free_agent")
LIST_SIZE = 3


class Game(BaseModel):
    """One game with a winner: the week, both teams, both scores, and the margin."""
    week: int
    winner: Team
    loser: Team
    winner_score: float
    loser_score: float
    margin: float


class PlayoffGame(BaseModel):
    """One bracket game from the view of one team. `place` is the place that the winner of a place game takes, in
    either bracket: the game for 7th place sends its winner to 7th and the other team to 8th."""
    week: int
    round: int
    place: int | None
    opponent: Team
    score: float
    opponent_score: float
    won: bool


class SeasonNumbers(BaseModel):
    """L1: the games, the points of all games, the complete transactions, and the waiver dollars of the season."""
    games: int
    regular_games: int
    playoff_games: int
    total_points: float
    transactions: int
    trades: int
    bids_won: int
    bids_lost: int
    dollars_won: int
    dollars_bid: int


class Champion(BaseModel):
    """L2: the champion, its seed, its bye, each of its playoff games, and the final."""
    team: Team
    seed: int
    bye: bool
    games: list[PlayoffGame]
    final: Game


class TeamPoints(BaseModel):
    team: Team
    points: float


class Points(BaseModel):
    """L3: the most and the least points for, and the most points against, over the regular season."""
    most_for: TeamPoints
    least_for: TeamPoints
    most_against: TeamPoints


class TeamBreaks(BaseModel):
    """The losses with a bad break of one team, and all its losses of the regular season."""
    team: Team
    count: int
    losses: int


class BadBreaks(BaseModel):
    """L4: the count of bad breaks of each team, from high to low, then by the lower roster id. The leader has the
    most, then the fewer losses, then the lower roster id. The key holds the kinds of the leader, and the worst bad
    break of the season comes last. The count is of losses, and one loss can be more than one kind."""
    teams: list[TeamBreaks]
    team: Team
    count: int
    key: list[BreakCount]
    worst: BadBreak


class UpsetGame(BaseModel):
    """One upset from the view of one side: its week, the other team, and the gap of the starter projections."""
    week: int
    opponent: Team
    gap: float


class UpsetSide(BaseModel):
    team: Team
    count: int
    games: list[UpsetGame]


class BiggestUpset(BaseModel):
    """The upset with the largest gap of the starter projections."""
    week: int
    underdog: Team
    favorite: Team
    underdog_projection: float
    favorite_projection: float
    gap: float
    score: float
    opponent_score: float


class Upsets(BaseModel):
    """L5: the count of upsets of the regular season, the team with the most upset wins, the team with the most upset
    losses as the favorite, and the biggest upset. A tie on a side goes to the larger sum of the gaps, then to the
    lower roster id. When one team leads both sides, the side of the losses takes the next team."""
    count: int
    wins: UpsetSide
    losses: UpsetSide
    biggest: BiggestUpset


class Margins(BaseModel):
    """L6: the closest game and the biggest blowout of the season. The closest game is never the game of the upset or
    of the chart of the bad breaks card."""
    closest: Game
    biggest: Game


class TeamCount(BaseModel):
    team: Team
    count: int


class Bid(BaseModel):
    team: Team
    player: Player
    bid: int
    week: int


class Busiest(BaseModel):
    """L7: the largest Transaction count, the most trades, and the biggest winning bid."""
    most_transactions: TeamCount
    most_trades: TeamCount
    biggest_bid: Bid


class Pickup(BaseModel):
    """One add and the starter points of the player for the team that added him, from the week of the add until he
    left. `dollars_per_point` is None for a player who never started."""
    team: Team
    player: Player
    week: int
    bid: int
    starts: int
    starter_points: float
    dollars_per_point: float | None


class WaiverWire(BaseModel):
    """L8: the three best adds by starter points, and the three worst paid adds by dollars per starter point."""
    best: list[Pickup]
    worst: list[Pickup]


class DraftTile(BaseModel):
    """One steal or bust: the pick, its cost rank against its points rank at the position, and its fate."""
    team: Team
    player: Player
    round: int
    pick: int
    price: int | None
    cost_rank: int
    points: float
    points_rank: int
    fate: Fate

    def position_line(self) -> str:
        return f"{self.player.position}{self.cost_rank} by cost and {self.player.position}{self.points_rank} by points"


class Draft(BaseModel):
    """L9: the three steals, the three busts, and the best and the worst draft by draft grade. An auction shows the
    price, and a snake shows the round and pick."""
    draft_type: str
    steals: list[DraftTile]
    busts: list[DraftTile]
    best_draft: DraftRank
    worst_draft: DraftRank


class LuckRow(BaseModel):
    team: Team
    rank: int
    score: float


class LeagueLuck(BaseModel):
    """L14: the 2 luckiest and the 2 unluckiest teams by the luck rank, and each team with its luck score, in the order
    of the rank."""
    teams: int
    rows: list[LuckRow]
    league: list[LuckRow]


class ProjectionGap(BaseModel):
    player: Player
    points: float
    projection: float
    gap: float
    games: int


class Projections(BaseModel):
    """L10: the rostered players most above and most below the sum of their weekly projections, in the weeks played."""
    surprises: list[ProjectionGap]
    letdowns: list[ProjectionGap]


class TradeGot(BaseModel):
    player: Player
    starter_points: float


class TradeSide(BaseModel):
    team: Team
    got: list[TradeGot]
    picks: int
    dollars: int
    starter_points: float


class TradeCard(BaseModel):
    """One complete trade and the starter points of each side after it, through the last week."""
    week: int
    sides: list[TradeSide]
    total: float
    gap: float


class Trades(BaseModel):
    """L11: the count of trades, the trade with the most starter points after it, and the most lopsided trade."""
    count: int
    trade_of_the_year: TradeCard
    most_lopsided: TradeCard


class Fee(BaseModel):
    team: Team
    amount: int


class Bottom(BaseModel):
    """L12: last place, the team in 11th place, the toilet bowl games of last place, and the fees of the client."""
    last: Team
    second_last: Team
    toilet_bowl: list[PlayoffGame]
    fees: list[Fee]


class LeagueFacts(BaseModel):
    """The facts of the data cards of the league deck. A card with no story in the season is None."""
    season: int
    league_name: str
    last_week: int
    complete: bool
    numbers: SeasonNumbers
    champion: Champion | None
    points: Points
    bad_breaks: BadBreaks | None
    upsets: Upsets | None
    margins: Margins
    busiest: Busiest
    waiver_wire: WaiverWire
    draft: Draft
    projections: Projections
    trades: Trades | None
    bottom: Bottom | None
    luck: LeagueLuck


def complete_transactions(season: Season) -> list[RawTransaction]:
    """The complete transactions of the season, oldest first."""
    rows = [t for week in season.raw.weeks.values() for t in week.transactions if t.status == "complete"]
    return sorted(rows, key=lambda t: t.created)


def bracket_games(season: Season, kind: str) -> list[BracketGame]:
    rounds = season.brackets.winners if kind == "winners" else season.brackets.losers
    return [g for r in rounds for g in r.games if g.t1 is not None and g.t2 is not None and g.score1 is not None]


def _winner_place(season: Season, game: BracketGame) -> int | None:
    """The provider counts the places of the losers bracket from the bottom: its game 1 is the game for last place."""
    if game.place is None or game.kind == "winners":
        return game.place
    return season.settings.team_count - game.place


def playoff_game(season: Season, game: BracketGame, roster_id: int) -> PlayoffGame:
    mine, theirs = (game.score1, game.score2) if game.t1 == roster_id else (game.score2, game.score1)
    other = game.t2 if game.t1 == roster_id else game.t1
    assert other is not None and mine is not None and theirs is not None
    return PlayoffGame(week=game.week, round=game.round, place=_winner_place(season, game), opponent=season.teams[other],
                       score=mine,
                       opponent_score=theirs, won=mine > theirs)


def _game(season: Season, week: int, a: int, b: int) -> Game:
    scores = season.history.weeks[week].scores
    win, lose = (a, b) if scores[a] >= scores[b] else (b, a)
    return Game(week=week, winner=season.teams[win], loser=season.teams[lose], winner_score=scores[win],
                loser_score=scores[lose], margin=r2(float(Decimal(str(scores[win])) - Decimal(str(scores[lose])))))


def season_numbers(season: Season) -> SeasonNumbers:
    regular = [(n, pair) for n in season.regular_weeks() for pair in season.history.weeks[n].pairs]
    playoff = [(g.week, (g.t1, g.t2)) for kind in ("winners", "losers") for g in bracket_games(season, kind)]
    total = sum((Decimal(str(season.history.weeks[n].scores[rid])) for n, pair in [*regular, *playoff]
                 for rid in pair), Decimal(0))
    rows = [t for week in season.raw.weeks.values() for t in week.transactions]
    won = [t for t in rows if t.type == "waiver" and t.status == "complete"]
    lost = [t for t in rows if t.type == "waiver" and t.status == "failed"]
    return SeasonNumbers(
        games=len(regular) + len(playoff), regular_games=len(regular), playoff_games=len(playoff),
        total_points=r2(float(total)), transactions=sum(t.status == "complete" for t in rows),
        trades=sum(t.type == "trade" and t.status == "complete" for t in rows), bids_won=len(won),
        bids_lost=len(lost), dollars_won=sum(waiver_bid(t) for t in won), dollars_bid=sum(waiver_bid(t) for t in won + lost))


def waiver_bid(transaction: RawTransaction) -> int:
    return (transaction.settings.waiver_bid if transaction.settings else None) or 0


def playoff_games(season: Season, roster_id: int) -> list[PlayoffGame]:
    """Each played game of the team in the winners bracket. A team with a bye has no game in round 1."""
    return [playoff_game(season, g, roster_id) for g in bracket_games(season, "winners") if roster_id in (g.t1, g.t2)]


def has_bye(season: Season, roster_id: int) -> bool:
    return any(roster_id in r.byes for r in season.brackets.winners)


def champion(season: Season) -> Champion | None:
    """The winner of the final of the winners bracket, or None before the final has a result."""
    final = next((g for g in bracket_games(season, "winners") if g.place == 1), None)
    if final is None or final.goes_on is None or final.other is None:
        return None
    rid = final.goes_on
    return Champion(team=season.teams[rid], seed=season.seeds[rid], bye=has_bye(season, rid),
                    games=playoff_games(season, rid), final=_game(season, final.week, final.goes_on, final.other))


def _totals(season: Season) -> tuple[dict[int, Decimal], dict[int, Decimal]]:
    """The points for and the points against of each team over the head-to-head games of the regular season."""
    points_for: dict[int, Decimal] = {rid: Decimal(0) for rid in season.teams}
    against: dict[int, Decimal] = {rid: Decimal(0) for rid in season.teams}
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        for a, b in past.pairs:
            sa, sb = Decimal(str(past.scores[a])), Decimal(str(past.scores[b]))
            points_for[a] += sa
            points_for[b] += sb
            against[a] += sb
            against[b] += sa
    return points_for, against


def points(season: Season) -> Points:
    points_for, against = _totals(season)

    def entry(table: dict[int, Decimal], rid: int) -> TeamPoints:
        return TeamPoints(team=season.teams[rid], points=r2(float(table[rid])))

    return Points(most_for=entry(points_for, max(points_for, key=lambda r: (points_for[r], -r))),
                  least_for=entry(points_for, min(points_for, key=lambda r: (points_for[r], r))),
                  most_against=entry(against, max(against, key=lambda r: (against[r], -r))))


def regular_losses(season: Season) -> dict[int, int]:
    """The losses of each team in the head-to-head games of the regular season."""
    out = {rid: 0 for rid in season.teams}
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        for a, b in past.pairs:
            if past.scores[a] != past.scores[b]:
                out[a if past.scores[a] < past.scores[b] else b] += 1
    return out


def bad_breaks(season: Season) -> BadBreaks | None:
    """The losses with a bad break of each team, the leader, and the worst one: the loss with the most kinds, then the
    smallest margin, then the earliest week."""
    by_team = {rid: losses(breaks) for rid, breaks in bad_breaks_by_team(season).items()}
    every = [each for breaks in by_team.values() for each in breaks]
    if not every:
        return None
    lost = regular_losses(season)
    rows = [TeamBreaks(team=season.teams[rid], count=len(by_team[rid]), losses=lost[rid])
            for rid in sorted(by_team, key=lambda r: (-len(by_team[r]), r))]
    rid = min(by_team, key=lambda r: (-len(by_team[r]), lost[r], r))
    worst = min(every, key=lambda b: (-len(b.kinds), -b.margin, b.week))
    return BadBreaks(teams=rows, team=season.teams[rid], count=len(by_team[rid]), key=break_key(by_team[rid]),
                     worst=worst)


class _Found(NamedTuple):
    gap: Decimal
    week: int
    underdog: int
    favorite: int
    low: Decimal
    high: Decimal


def _found_upsets(season: Season) -> list[_Found]:
    """Each upset of the regular season in week order. GLOSSARY.md, "Favorite"."""
    found = []
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        for a, b in past.pairs:
            pa, pb = projection(season, number, a), projection(season, number, b)
            if pa == pb:
                continue
            favorite, underdog = (a, b) if pa > pb else (b, a)
            if past.scores[underdog] > past.scores[favorite]:
                found.append(_Found(abs(pa - pb), number, underdog, favorite, min(pa, pb), max(pa, pb)))
    return found


def upset_counts(season: Season) -> tuple[dict[int, list[UpsetGame]], dict[int, list[UpsetGame]]]:
    """The upset wins of each team as the underdog, and its upset losses as the favorite, in week order."""
    wins: dict[int, list[UpsetGame]] = {rid: [] for rid in season.teams}
    lost: dict[int, list[UpsetGame]] = {rid: [] for rid in season.teams}
    for f in _found_upsets(season):
        gap = r2(float(f.gap))
        wins[f.underdog].append(UpsetGame(week=f.week, opponent=season.teams[f.favorite], gap=gap))
        lost[f.favorite].append(UpsetGame(week=f.week, opponent=season.teams[f.underdog], gap=gap))
    return wins, lost


def _side_order(games: dict[int, list[UpsetGame]]) -> list[int]:
    def gaps(rid: int) -> Decimal:
        return sum((Decimal(str(g.gap)) for g in games[rid]), Decimal(0))
    return sorted(games, key=lambda r: (-len(games[r]), -gaps(r), r))


def upsets(season: Season) -> Upsets | None:
    found = _found_upsets(season)
    if not found:
        return None
    wins, lost = upset_counts(season)
    left = _side_order(wins)[0]
    right = next(rid for rid in _side_order(lost) if rid != left)
    big = max(found, key=lambda f: (f.gap, -f.week))
    scores = season.history.weeks[big.week].scores
    return Upsets(
        count=len(found),
        wins=UpsetSide(team=season.teams[left], count=len(wins[left]), games=wins[left]),
        losses=UpsetSide(team=season.teams[right], count=len(lost[right]), games=lost[right]),
        biggest=BiggestUpset(week=big.week, underdog=season.teams[big.underdog], favorite=season.teams[big.favorite],
                             underdog_projection=r2(float(big.low)), favorite_projection=r2(float(big.high)),
                             gap=r2(float(big.gap)), score=scores[big.underdog], opponent_score=scores[big.favorite]))


def margins(season: Season, shown: Collection[tuple[int, int]] = ()) -> Margins:
    """The closest game and the biggest blowout of all games of the season, the bracket games too. The closest game is
    never a game in `shown`, each as its week and the roster id of its winner, such as the game of the upset card or
    of the chart of the bad breaks card, so it takes the next closest then."""
    games = head_to_head_games(season.history, season.last_week, season.names)
    closest = min((g for g in games if (g.week, g.winner_roster_id) not in shown), key=lambda g: (g.margin, g.week))
    biggest = max(games, key=lambda g: (g.margin, -g.week))
    return Margins(closest=_game(season, closest.week, closest.winner_roster_id, closest.loser_roster_id),
                   biggest=_game(season, biggest.week, biggest.winner_roster_id, biggest.loser_roster_id))


def transaction_counts(season: Season) -> dict[int, int]:
    """The Transaction count of each team: each complete transaction that it took part in, a trade, an add, or a drop."""
    counts = Counter(rid for t in complete_transactions(season) for rid in set(t.roster_ids))
    return {rid: counts[rid] for rid in season.teams}


def busiest(season: Season) -> Busiest:
    counts = transaction_counts(season)
    trades = Counter(rid for t in complete_transactions(season) if t.type == "trade" for rid in set(t.roster_ids))
    most = max(counts, key=lambda r: (counts[r], -r))
    trader = max(season.teams, key=lambda r: (trades[r], -r))
    claim = max((t for t in complete_transactions(season) if t.type == "waiver" and t.adds),
                key=lambda t: (waiver_bid(t), -t.created))
    pid, rid = next(iter((claim.adds or {}).items()))
    return Busiest(most_transactions=TeamCount(team=season.teams[most], count=counts[most]),
                   most_trades=TeamCount(team=season.teams[trader], count=trades[trader]),
                   biggest_bid=Bid(team=season.teams[rid], player=season.player(pid), bid=waiver_bid(claim),
                                   week=claim.leg))


def pickups(season: Season) -> list[Pickup]:
    """Each add of the season with the starter points of its stint, from the week of the add to the last week. An add
    after the last game of the team has no week on its roster, so it is not a pickup."""
    out = []
    for row in complete_transactions(season):
        if row.type not in ADD_TYPES:
            continue
        for pid, rid in (row.adds or {}).items():
            run = stint(season.history, {}, pid, season.player(pid).position, rid, row.leg, season.last_week)
            if not run.weeks:
                continue
            bid = waiver_bid(row) if row.type == "waiver" else 0
            out.append(Pickup(team=season.teams[rid], player=season.player(pid), week=row.leg, bid=bid,
                              starts=run.starts, starter_points=run.points,
                              dollars_per_point=r2(bid / run.points) if run.points > 0 else None))
    return out


def worst_key(pickup: Pickup) -> float:
    """The dollars per starter point, with a player who never started at the full bid, as if he scored 1 point."""
    return pickup.bid / max(pickup.starter_points, 1.0)


def waiver_wire(season: Season) -> WaiverWire:
    adds = pickups(season)
    best = sorted(adds, key=lambda p: (-p.starter_points, p.week))[:LIST_SIZE]
    worst = sorted((p for p in adds if p.bid > 0), key=lambda p: (-worst_key(p), -p.bid, p.week))[:LIST_SIZE]
    return WaiverWire(best=best, worst=worst)


def fate(season: Season, player_id: str, roster_id: int) -> Fate:
    """What became of a drafted player: on the roster of the team in the last week, else how he last left it."""
    if player_id in season.history.weeks[season.last_week].rosters.get(roster_id, []):
        return "stayed"
    left = [t for t in complete_transactions(season) if (t.drops or {}).get(player_id) == roster_id]
    return "traded" if left and left[-1].type == "trade" else "dropped"


def draft_picks(season: Season) -> list[DraftPick]:
    """Each pick of the draft as the midseason rules read it."""
    return [DraftPick(player_id=p.player_id, name=f"{p.metadata.first_name} {p.metadata.last_name}",
                      position=p.metadata.position, roster_id=p.roster_id, pick_no=p.pick_no,
                      price=int(p.metadata.amount) if p.metadata.amount else None) for p in season.raw.draft.picks]


def pick_in_round(season: Season, pick_no: int, round_: int) -> int:
    return pick_no - (round_ - 1) * season.raw.draft.settings.teams


def draft(season: Season) -> Draft:
    raw = season.raw.draft
    picks = {pick.player_id: pick for pick in raw.picks}
    rows = draft_value(draft_picks(season), raw.type, season.history, season.last_week, season.names, None)

    def tile(row: DraftRow) -> DraftTile:
        pick = picks[row.player_id]
        return DraftTile(team=season.teams[row.roster_id], player=season.player(row.player_id), round=pick.round,
                         pick=pick_in_round(season, pick.pick_no, pick.round),
                         price=row.cost if raw.type == "auction" else None, cost_rank=row.cost_rank,
                         points=row.points, points_rank=row.points_rank,
                         fate=fate(season, row.player_id, row.roster_id))

    grades = sorted(draft_grades(season).values(), key=lambda g: g.rank)
    return Draft(draft_type=raw.type, steals=[tile(r) for r in rows.steals[:LIST_SIZE]],
                 busts=[tile(r) for r in rows.busts[:LIST_SIZE]],
                 best_draft=DraftRank(**grades[0].model_dump(include=set(DraftRank.model_fields))),
                 worst_draft=DraftRank(**grades[-1].model_dump(include=set(DraftRank.model_fields))))


def league_luck(season: Season) -> LeagueLuck:
    table = luck_table(season)
    ends = {1, 2, len(table) - 1, len(table)}
    league = sorted((LuckRow(team=season.teams[rid], rank=row.rank, score=row.score) for rid, row in table.items()),
                    key=lambda row: row.rank)
    return LeagueLuck(teams=len(table), rows=[row for row in league if row.rank in ends], league=league)


def projections(season: Season) -> Projections:
    """The gap of the season points of each rostered player against the sum of his projections of the weeks played."""
    rostered = {pid for n in season.weeks() for players in season.history.weeks[n].rosters.values() for pid in players}
    gaps = []
    for pid in rostered:
        played = scored_weeks(season.history, pid, season.last_week)
        if not played:
            continue
        scored = sum((Decimal(str(season.points(n, pid))) for n in played), Decimal(0))
        projected = sum((Decimal(str(season.history.weeks[n].projections.get(pid, 0.0))) for n in played), Decimal(0))
        gaps.append(ProjectionGap(player=season.player(pid), points=r2(float(scored)),
                                  projection=r2(float(projected)), gap=r2(float(scored - projected)),
                                  games=len(played)))
    ordered = sorted(gaps, key=lambda g: (-g.gap, g.player.player_id))
    return Projections(surprises=ordered[:LIST_SIZE], letdowns=ordered[::-1][:LIST_SIZE])


def trade_cards(season: Season) -> list[TradeCard]:
    """Each complete trade, oldest first, with the starter points of each player for the side that got him."""
    cards = []
    for row in (t for t in complete_transactions(season) if t.type == "trade"):
        sides = []
        for rid in row.roster_ids:
            got = [TradeGot(player=season.player(pid), starter_points=stint(
                season.history, {}, pid, season.player(pid).position, rid, row.leg, season.last_week).points)
                   for pid, to in (row.adds or {}).items() if to == rid]
            sides.append(TradeSide(
                team=season.teams[rid], got=got, picks=sum(p.get("owner_id") == rid for p in row.draft_picks or []),
                dollars=sum(int(b.get("amount", 0)) for b in row.waiver_budget or [] if b.get("receiver") == rid),
                starter_points=r2(sum(g.starter_points for g in got))))
        total = r2(sum(s.starter_points for s in sides))
        gap = r2(max(s.starter_points for s in sides) - min(s.starter_points for s in sides))
        cards.append(TradeCard(week=row.leg, sides=sides, total=total, gap=gap))
    return cards


def trades(season: Season) -> Trades | None:
    cards = trade_cards(season)
    if not cards:
        return None
    return Trades(count=len(cards), trade_of_the_year=max(cards, key=lambda c: (c.total, -c.week)),
                  most_lopsided=max(cards, key=lambda c: (c.gap, -c.week)))


def bottom(season: Season, fees: tuple[int, int] | None) -> Bottom | None:
    """Last place and 11th place from the final of the toilet bowl, where the lower score goes on."""
    places = season.brackets.places(season.settings.team_count)
    by_place = {place: rid for rid, place in places.items()}
    count = season.settings.team_count
    if count not in by_place or count - 1 not in by_place:
        return None
    last, second = by_place[count], by_place[count - 1]
    games = [playoff_game(season, g, last) for g in bracket_games(season, "losers") if last in (g.t1, g.t2)]
    owed = [] if fees is None else [Fee(team=season.teams[last], amount=fees[0]),
                                    Fee(team=season.teams[second], amount=fees[1])]
    return Bottom(last=season.teams[last], second_last=season.teams[second], toilet_bowl=games, fees=owed)


def league_facts(season: Season, *, fees: tuple[int, int] | None = None) -> LeagueFacts:
    """The facts of the data cards of the league deck. `fees` are the last place fee and the 11th place fee."""
    shown = upsets(season)
    breaks = bad_breaks(season)
    games: list[tuple[int, int]] = []
    if shown is not None:
        games.append((shown.biggest.week, shown.biggest.underdog.roster_id))
    if breaks is not None:
        games.append((breaks.worst.week, breaks.worst.opponent.roster_id))
    return LeagueFacts(
        season=season.year, league_name=season.league_name, last_week=season.last_week, complete=season.complete,
        numbers=season_numbers(season), champion=champion(season), points=points(season),
        bad_breaks=breaks, upsets=shown, margins=margins(season, games), busiest=busiest(season),
        waiver_wire=waiver_wire(season), draft=draft(season), projections=projections(season),
        trades=trades(season), bottom=bottom(season, fees), luck=league_luck(season))


def _who(team: Team) -> str:
    return f"{team.team} ({team.manager})"


def _game_line(game: Game) -> str:
    return (f"week {game.week}, {_who(game.winner)} beat {_who(game.loser)} {game.winner_score:.2f} to "
            f"{game.loser_score:.2f}")


def _cost(tile: DraftTile) -> str:
    return f"${tile.price}" if tile.price is not None else f"round {tile.round} pick {tile.pick}"


def _pickup(pickup: Pickup) -> str:
    rate = f"${pickup.dollars_per_point:.2f} a point" if pickup.dollars_per_point is not None else "never started"
    return (f"{pickup.player.name} to {_who(pickup.team)} in week {pickup.week} for ${pickup.bid}, "
            f"{pickup.starter_points:.2f} starter points, {rate}")


def _trade(card: TradeCard) -> str:
    sides = " vs ".join(f"{_who(s.team)} {s.starter_points:.2f}" for s in card.sides)
    return f"week {card.week}, {sides}"


def card_lines(facts: LeagueFacts) -> list[str]:
    """One line per data card of the league deck, with its main facts, in the order of the deck."""
    n = facts.numbers
    lines = [(f"L1 The season in numbers: {n.games} games, {n.total_points:.2f} points, {n.transactions} transactions, "
              f"{n.trades} trades, ${n.dollars_won} in {n.bids_won} won bids, ${n.dollars_bid} bid in all.")]
    lines.append("L2 The champion: " + (
        f"{_who(facts.champion.team)}, seed {facts.champion.seed}, {_game_line(facts.champion.final)}."
        if facts.champion else "no final result yet."))
    p = facts.points
    lines.append(f"L3 Points: the most points for are {p.most_for.points:.2f} by {_who(p.most_for.team)}. The least "
                 f"are {p.least_for.points:.2f} by {_who(p.least_for.team)}. The most points against are "
                 f"{p.most_against.points:.2f} by {_who(p.most_against.team)}.")
    b = facts.bad_breaks
    lines.append("L4 Bad breaks: " + (
        ", ".join(f"{row.team.team} {row.count}" for row in b.teams)
        + f". The leader is {_who(b.team)} with {b.count}. The worst is week {b.worst.week}, {_who(b.worst.team)} lost to "
        f"{_who(b.worst.opponent)} {b.worst.score:.2f} to {b.worst.opponent_score:.2f} "
        f"({', '.join(b.worst.kinds)})." if b else "none."))
    u = facts.upsets
    lines.append("L5 Upsets: " + (
        f"{u.count} upsets. The most upset wins: {_who(u.wins.team)} with {u.wins.count}. The most upset losses as the "
        f"favorite: {_who(u.losses.team)} with {u.losses.count}. The biggest upset: week {u.biggest.week}, "
        f"{_who(u.biggest.underdog)} beat {_who(u.biggest.favorite)} {u.biggest.score:.2f} to "
        f"{u.biggest.opponent_score:.2f}, with projections of {u.biggest.underdog_projection:.2f} to "
        f"{u.biggest.favorite_projection:.2f}." if u else "none."))
    lines.append(f"L6 The closest game: {_game_line(facts.margins.closest)}, by {facts.margins.closest.margin:.2f}. "
                 f"The biggest blowout: {_game_line(facts.margins.biggest)}, by {facts.margins.biggest.margin:.2f}.")
    busy = facts.busiest
    lines.append(f"L7 The busiest managers: the most transactions are {busy.most_transactions.count} by {_who(busy.most_transactions.team)}. "
                 f"The most trades are {busy.most_trades.count} by {_who(busy.most_trades.team)}. The biggest bid is "
                 f"${busy.biggest_bid.bid} by {_who(busy.biggest_bid.team)} for {busy.biggest_bid.player.name} in "
                 f"week {busy.biggest_bid.week}.")
    lines.append("L8 The waiver wire: best " + "; ".join(_pickup(x) for x in facts.waiver_wire.best)
                 + ". Worst " + "; ".join(_pickup(x) for x in facts.waiver_wire.worst) + ".")
    d = facts.draft
    lines.append(f"L9 The draft ({d.draft_type}): steals " + "; ".join(
        f"{t.player.name} {_cost(t)}, {t.position_line()}, {t.fate}" for t in d.steals) + ". Busts " + "; ".join(
        f"{t.player.name} {_cost(t)}, {t.position_line()}, {t.fate}" for t in d.busts) + ". "
        + f"The best draft: {_who(d.best_draft.team)}, grade {d.best_draft.grade}, {d.best_draft.surplus:+.2f}. "
        + f"The worst draft: {_who(d.worst_draft.team)}, grade {d.worst_draft.grade}, {d.worst_draft.surplus:+.2f}.")
    pr = facts.projections
    lines.append("L10 Surprises: " + "; ".join(f"{g.player.name} {g.gap:+.2f}" for g in pr.surprises)
                 + ". Letdowns: " + "; ".join(f"{g.player.name} {g.gap:+.2f}" for g in pr.letdowns) + ".")
    t = facts.trades
    lines.append("L11 Trades: " + (
        f"{t.count} trades. The trade of the year: {_trade(t.trade_of_the_year)}. The most lopsided: "
        f"{_trade(t.most_lopsided)}." if t else "no trade."))
    bt = facts.bottom
    lines.append("L12 The bottom: " + (
        f"last place is {_who(bt.last)}, and 11th place is {_who(bt.second_last)}."
        + "".join(f" {_who(fee.team)} owes ${fee.amount}." for fee in bt.fees) if bt else "no toilet bowl final yet."))
    lines.append("L14 The luck of the league: " + ", ".join(
        f"{ordinal(row.rank)} {_who(row.team)}" for row in facts.luck.rows) + ".")
    return lines
