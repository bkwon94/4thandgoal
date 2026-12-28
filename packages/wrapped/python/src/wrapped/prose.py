"""
The text of each card of Wrapped. Each card is one prose block of the fact sheet of its deck: its facts come from the
league facts or from the facts of one manager, and the writer and the verifier of facts write and check it. The first
sentence of a card is its title. A card that fails twice takes its template text: its theme and its first fact.
GLOSSARY.md, "Wrapped", "Deck", and "Card".
"""
import re
from collections.abc import Callable, Collection, Sequence
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any, NamedTuple

from pydantic import BaseModel

from facts.tokens import Nums, fact
from facts.verifier import (
    NUMBER_WORDS,
    SENTENCE_NUMBER_LIMIT,
    number_count,
    remove_names,
    whole_word,
    write_and_verify,
)
from facts.writer import ClaudeCall
from league.claude_errors import WriterError
from league.models import Blurb, Chapter, Fact, FactSheet, VerifyResult, WriterOut
from wrapped.breaks import BadBreak, BreakCount
from wrapped.draft_grade import DraftRank, GradedPick
from wrapped.league_facts import DraftTile, LeagueFacts, Pickup, PlayoffGame, ProjectionGap, TradeCard
from wrapped.manager_facts import ManagerFacts, WeekScore
from wrapped.published import Card, Deck, DeckRun, Wrapped, WrittenCard
from wrapped.season import Player, Team

PROMPTS = Path(__file__).parent / "prompts"
PROMPT_FILES = ("vocabulary.md", "voice.md", "notes.md")
TITLE_WORDS = 6
CHART_ROWS = 2
TEXT_WORDS = 30
SHORT_TEXT_WORDS = 14
SHORT_TEXT_CARDS = frozenset({"L4", "L5", "L9", "L14", "M5", "M9", "M15"})
EVERYONE = "Wins if you played everyone"
MIN_SENTENCES = 2
MAX_SENTENCES = 5
MAX_REACTIONS = 2
SEASON_FACT = "S.season"
CLAUSE_END = re.compile(r"(?<=[.;])\s+(?=[A-Z])")
CLOCK = re.compile(r"\b\d{1,2}:\d{2}\b")
KICKOFF = re.compile(r"\bkickoff\b", re.IGNORECASE)
DECK_WORKERS = 3
FATES = {"stayed": "He stayed with the team.", "traded": "He was traded away.", "dropped": "He was dropped."}
STAT_NAMES = {
    "wins": "wins", "points_for": "points for", "points_against": "points against", "narrow_wins": "narrow wins",
    "narrow_losses": "narrow losses", "blowout_wins": "blowout wins", "blowout_losses": "blowout losses",
    "bad_breaks": "bad breaks", "transactions": "transactions", "trades": "trades",
    "average_bid": "dollars as the average winning bid", "bench_points": "points on the bench",
    "luck": "as its luck score, the mean of its 4 luck factor ranks", "best_week": "points in the highest week",
    "worst_week": "points in the lowest week",
}


class CardFacts(NamedTuple):
    """The facts of one card: its id, its theme, its facts with the template fact first, and its data."""
    id: str
    theme: str
    facts: list[Fact]
    data: Any


def _names(players: Sequence[Player]) -> str:
    names = [p.name for p in players]
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1] if names else "no one"


def _list(items: Sequence[str]) -> str:
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1] if items else "nothing"


def _dump(value: BaseModel | Sequence[BaseModel]) -> Any:
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json")
    return [item.model_dump(mode="json") for item in value]


def _percent(chance: float) -> float:
    return round(chance * 100, 1)


def _kickoff(n: Nums, at: datetime) -> str:
    hour = at.hour % 12 or 12
    return f"{at.strftime('%A')} {n.text(f'{hour}:{at.minute:02d}')} {'pm' if at.hour >= 12 else 'am'}"


def _game(n: Nums, week: int, team: Team, opponent: Team, score: float, opponent_score: float, won: bool) -> str:
    verb = "beat" if won else "lost to"
    return f"In week {n(week)}, {team.team} {verb} {opponent.team} {n(score)} to {n(opponent_score)}."


def _week_fact(fid: str, team: Team, game: WeekScore, lead: str = "") -> Fact:
    n = Nums(totals=True)
    text = _game(n, game.week, team, game.opponent, game.score, game.opponent_score, game.won)
    return fact(fid, f"{lead}{text}", n, [team.team, game.opponent.team], [])


def season_fact(season: int, league_name: str, regular_weeks: int, weeks: int) -> Fact:
    n = Nums()
    return fact(SEASON_FACT, f"These cards tell the {n(season)} season of {league_name}: a regular season of "
                             f"{n(regular_weeks)} weeks, and {n(weeks)} weeks with the playoffs.", n, [], [])


def break_facts(prefix: str, brk: BadBreak) -> list[Fact]:
    """The facts of one bad break: the game first, then one fact for each kind."""
    team, opponent = brk.team.team, brk.opponent.team
    teams = [team, opponent]
    facts = [_week_fact(prefix, brk.team, WeekScore(week=brk.week, opponent=brk.opponent, score=brk.score,
                                                     opponent_score=brk.opponent_score, won=brk.won,
                                                     week_median=brk.week_median))]
    if "one_score_loss" in brk.kinds:
        n = Nums(totals=True)
        facts.append(fact(f"{prefix}.margin", f"In week {n(brk.week)}, {team} lost that game by {n(abs(brk.margin))}.", n, teams, []))
    if brk.collapse is not None:
        c = brk.collapse
        n = Nums(totals=True)
        facts.append(fact(f"{prefix}.collapse",
                          f"At the {_kickoff(n, c.kickoff)} kickoff, {team} led by {n(c.lead)}, with a "
                          f"{n(_percent(c.chance))}% win chance. {team} still lost.", n, teams, []))
        n = Nums(totals=True)
        facts.append(fact(f"{prefix}.left",
                          f"Left to play for {team} at that kickoff: {_names(c.left)}, projected for "
                          f"{n(c.left_projection)}. Left to play for {opponent}: {_names(c.opponent_left)}, projected "
                          f"for {n(c.opponent_left_projection)}.", n, teams,
                          [p.name for p in [*c.left, *c.opponent_left]]))
    if "lost_as_favorite" in brk.kinds:
        n = Nums(totals=True)
        facts.append(fact(f"{prefix}.upset",
                          f"In week {n(brk.week)}, {team} was the favorite, projected for {n(brk.projection)} to "
                          f"{n(brk.opponent_projection)}, and lost in an upset.", n, teams, []))
    if "above_median_loss" in brk.kinds:
        n = Nums(totals=True)
        facts.append(fact(f"{prefix}.median",
                          f"In week {n(brk.week)}, {team} scored {n(brk.score)}, above the week median of "
                          f"{n(brk.week_median)}, and still lost.",
                          n, teams, []))
    if brk.lost_starters:
        n = Nums(totals=True)
        lines = []
        for starter in brk.lost_starters:
            if starter.player.player_id == starter.cause.player_id and starter.snap_share is not None:
                lines.append(f"{starter.player.name} left early: he played {n(_percent(starter.snap_share))}% of the "
                             f"snaps and scored {n(starter.points)} against a projection of {n(starter.projection)}.")
            else:
                lines.append(f"{starter.player.name}, of the same NFL team as {starter.cause.name}, scored "
                             f"{n(starter.points)} against a projection of {n(starter.projection)}.")
        lines.append(f"{team} lost {n(brk.points_lost)} points against those projections.")
        facts.append(fact(f"{prefix}.exit", " ".join(lines), n, teams,
                          sorted({p.name for s in brk.lost_starters for p in (s.player, s.cause)})))
    return facts


def key_fact(fid: str, team: Team, key: Sequence[BreakCount]) -> Fact:
    n = Nums(totals=True)
    kinds = "; ".join(f"{n.text(count.label.lower())}: {n(count.count)}" for count in key)
    return fact(fid, f"The bad breaks of {team.team} by kind: {kinds}.", n, [team.team], [])


def pickup_fact(fid: str, pickup: Pickup) -> Fact:
    n = Nums(totals=True)
    team, player = pickup.team.team, pickup.player.name
    price = f"for ${n(pickup.bid)}" if pickup.bid else "as a free agent"
    text = f"{team} added {player}, {pickup.player.position}, in week {n(pickup.week)} {price}."
    if pickup.dollars_per_point is None:
        text += f" He never started for {team}."
    else:
        text += f" He scored {n(pickup.starter_points)} starter points for {team} in {n(pickup.starts)} starts"
        text += f", ${n(pickup.dollars_per_point)} a point." if pickup.bid else "."
    return fact(fid, text, n, [team], [player])


def _cost(n: Nums, price: int | None, round_: int, pick: int) -> str:
    return f"for ${n(price)}" if price is not None else f"in round {n(round_)}, pick {n(pick)}"


def draft_tile_fact(fid: str, label: str, tile: DraftTile) -> Fact:
    n = Nums(totals=True)
    pos = tile.player.position
    text = (f"{label}: {tile.team.team} drafted {tile.player.name} {_cost(n, tile.price, tile.round, tile.pick)}. He was "
            f"{n.text(f'{pos}{tile.cost_rank}')} by price and {n.text(f'{pos}{tile.points_rank}')} by points, with "
            f"{n(tile.points)} points. {FATES[tile.fate]}")
    return fact(fid, text, n, [tile.team.team], [tile.player.name])


def _buys(price: int | None) -> str:
    return "that price usually buys" if price is not None else "that draft spot usually buys"


def _tenth(x: float) -> float:
    """The value with one decimal, as a pick row of the draft card shows it."""
    return float(Decimal(str(x)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def pick_fact(fid: str, label: str, team: Team, pick: GradedPick) -> Fact:
    n = Nums(totals=True)
    side = "more" if pick.surplus >= 0 else "fewer"
    text = (f"{label}: {team.team} drafted {pick.player.name} {_cost(n, pick.price, pick.round, pick.pick)}. He scored "
            f"{n(_tenth(pick.starter_points))} starter points for {team.team}, {n(_tenth(abs(pick.surplus)))} {side} than "
            f"{_buys(pick.price)} in this league.")
    return fact(fid, text, n, [team.team], [pick.player.name])


def draft_rank_fact(fid: str, label: str, draft: DraftRank, auction: bool) -> Fact:
    n = Nums(totals=True)
    side = "more" if draft.surplus >= 0 else "fewer"
    spots = "their prices" if auction else "their draft spots"
    text = (f"{label}: {draft.team.team} got the draft grade {draft.grade}, {n.ord(draft.rank)} of {n(draft.teams)}. "
            f"Its picks scored {n(abs(draft.surplus))} {side} starter points than {spots} usually buy in this league.")
    return fact(fid, text, n, [draft.team.team], [])


def gap_fact(fid: str, gap: ProjectionGap) -> Fact:
    n = Nums(totals=True)
    side = "above" if gap.gap >= 0 else "below"
    text = (f"{gap.player.name} scored {n(gap.points)} points in {n(gap.games)} games, {n(abs(gap.gap))} {side} the "
            f"sum of his weekly projections, {n(gap.projection)}.")
    return fact(fid, text, n, [], [gap.player.name])


def trade_fact(fid: str, label: str, card: TradeCard) -> Fact:
    n = Nums(totals=True)
    sides = []
    for side in card.sides:
        got = [g.player.name for g in side.got]
        if side.picks:
            got.append(f"{n(side.picks)} draft pick{'s' if side.picks != 1 else ''}")
        if side.dollars:
            got.append(f"${n(side.dollars)} of waiver budget")
        sides.append(f"{side.team.team} got {_list(got)} and {n(side.starter_points)} starter points from them after it")
    text = f"{label}, in week {n(card.week)}: " + "; ".join(sides) + "."
    return fact(fid, text, n, [s.team.team for s in card.sides], [g.player.name for s in card.sides for g in s.got])


def playoff_fact(fid: str, team: Team, game: PlayoffGame, losers: bool) -> Fact:
    """A game of the toilet bowl that is not a place game sends the team with the lower score on toward last place."""
    n = Nums(totals=True)
    if game.place is not None:
        text = _game(n, game.week, team, game.opponent, game.score, game.opponent_score, game.won)
        text += f" It was the game for {n.ord(game.place)} place."
    elif losers:
        verb = "beat" if game.won else "lost to"
        lower = game.opponent if game.won else team
        text = (f"In week {n(game.week)} of the toilet bowl, {team.team} {verb} {game.opponent.team} {n(game.score)} "
                f"to {n(game.opponent_score)}. {lower.team} went on toward last place.")
    else:
        text = _game(n, game.week, team, game.opponent, game.score, game.opponent_score, game.won)
    return fact(fid, text, n, [team.team, game.opponent.team], [])


def _l1(f: LeagueFacts) -> CardFacts:
    s = f.numbers
    facts = []
    n = Nums(totals=True)
    facts.append(fact("L1.games", f"The league played {n(s.games)} games: {n(s.regular_games)} in the regular season "
                                  f"and {n(s.playoff_games)} in the playoffs.", n, [], []))
    n = Nums(totals=True)
    facts.append(fact("L1.points", f"The teams scored {n(s.total_points)} points in all.", n, [], []))
    n = Nums(totals=True)
    facts.append(fact("L1.moves", f"The managers made {n(s.transactions)} transactions, and {n(s.trades)} of them "
                                  f"were trades.", n, [], []))
    n = Nums(totals=True)
    facts.append(fact("L1.bids", f"The managers won {n(s.bids_won)} waiver bids for ${n(s.dollars_won)} and lost "
                                 f"{n(s.bids_lost)}. They bid ${n(s.dollars_bid)} in all.", n, [], []))
    return CardFacts("L1", "The season in numbers", facts, _dump(s))


def _l2(f: LeagueFacts, managers: dict[int, ManagerFacts]) -> CardFacts | None:
    c = f.champion
    if c is None:
        return None
    team = c.team.team
    n = Nums(totals=True)
    facts = [fact("L2.champion", f"{team} won the title as the {n.ord(c.seed)} seed.", n, [team], [])]
    record = managers[c.team.roster_id].season
    n = Nums(totals=True)
    facts.append(fact("L2.record", f"{team} went {n.record(record.wins, record.losses)} in the regular season."
                      + (" It had a bye in the first round." if c.bye else ""), n, [team], []))
    for game in c.games:
        if game.week != c.final.week:
            facts.append(playoff_fact(f"L2.round{game.round}", c.team, game, False))
    n = Nums(totals=True)
    final = c.final
    facts.append(fact("L2.final", f"In the final in week {n(final.week)}, {final.winner.team} beat {final.loser.team} "
                                  f"{n(final.winner_score)} to {n(final.loser_score)}, by {n(final.margin)}.",
                      n, [final.winner.team, final.loser.team], []))
    return CardFacts("L2", "The champion", facts, _dump(c))


def _l3(f: LeagueFacts) -> CardFacts:
    p = f.points
    facts = []
    for fid, row, words in (("L3.most_for", p.most_for, "scored the most points"),
                            ("L3.least_for", p.least_for, "scored the fewest points"),
                            ("L3.most_against", p.most_against, "had the most points scored against it")):
        n = Nums(totals=True)
        facts.append(fact(fid, f"{row.team.team} {words} in the regular season, {n(row.points)}.", n,
                          [row.team.team], []))
    return CardFacts("L3", "Points", facts, _dump(p))


def _l4(f: LeagueFacts) -> CardFacts | None:
    """The hero is the leader, so its count leads, and the worst bad break of the season comes after it."""
    b = f.bad_breaks
    if b is None:
        return None
    n = Nums(totals=True)
    facts = [fact("L4.most", f"{b.team.team} had {n(b.count)} bad breaks, the most in the league.", n,
                  [b.team.team], []),
             key_fact("L4.key", b.team, b.key)]
    worst = break_facts("L4.worst", b.worst)
    first = worst[0]
    worst[0] = first.model_copy(update={"text": f"The worst bad break of the season: {first.text}"})
    return CardFacts("L4", "Bad breaks", [*facts, *worst], _dump(b))


def _l5(f: LeagueFacts) -> CardFacts | None:
    """Rule 13 of the notes allows the word upset only with a fact whose id holds `.upset`, so each fact holds it."""
    u = f.upsets
    if u is None:
        return None
    n = Nums(totals=True)
    facts = [fact("L5.upset.count", f"The regular season had {n(u.count)} upsets, wins by the team with the smaller "
                                    f"projection.", n, [], [])]
    n = Nums(totals=True)
    facts.append(fact("L5.upset.wins", f"{u.wins.team.team} won {n(u.wins.count)} games as the underdog, the most "
                                       f"upset wins in the league.", n, [u.wins.team.team], []))
    n = Nums(totals=True)
    facts.append(fact("L5.upset.losses", f"{u.losses.team.team} lost {n(u.losses.count)} games as the favorite, the "
                                         f"most upset losses in the league.", n, [u.losses.team.team], []))
    big = u.biggest
    teams = [big.underdog.team, big.favorite.team]
    n = Nums(totals=True)
    facts.append(fact("L5.upset", f"In week {n(big.week)}, {big.underdog.team} beat {big.favorite.team} "
                                  f"{n(big.score)} to {n(big.opponent_score)}, the biggest upset of the year.",
                      n, teams, []))
    n = Nums(totals=True)
    facts.append(fact("L5.upset.gap", f"{big.favorite.team} was projected for {n(big.favorite_projection)} and "
                                      f"{big.underdog.team} for {n(big.underdog_projection)}, a gap of {n(big.gap)}.",
                      n, teams, []))
    return CardFacts("L5", "Upsets", facts, _dump(u))


def _l6(f: LeagueFacts) -> CardFacts:
    facts = []
    for fid, game, label in (("L6.closest", f.margins.closest, "The closest game"),
                             ("L6.biggest", f.margins.biggest, "The biggest blowout")):
        n = Nums(totals=True)
        facts.append(fact(fid, f"{label}: in week {n(game.week)}, {game.winner.team} beat {game.loser.team} "
                               f"{n(game.winner_score)} to {n(game.loser_score)}, by {n(game.margin)}.",
                          n, [game.winner.team, game.loser.team], []))
    return CardFacts("L6", "Closest game, biggest blowout", facts, _dump(f.margins))


def _l7(f: LeagueFacts) -> CardFacts:
    b = f.busiest
    n = Nums(totals=True)
    facts = [fact("L7.transactions", f"{b.most_transactions.team.team} made the most transactions, "
                                     f"{n(b.most_transactions.count)}.", n, [b.most_transactions.team.team], [])]
    n = Nums(totals=True)
    facts.append(fact("L7.trades", f"{b.most_trades.team.team} made the most trades, {n(b.most_trades.count)}.", n,
                      [b.most_trades.team.team], []))
    bid = b.biggest_bid
    n = Nums(totals=True)
    facts.append(fact("L7.bid", f"The biggest winning bid: {bid.team.team} paid ${n(bid.bid)} for {bid.player.name} "
                                f"in week {n(bid.week)}.", n, [bid.team.team], [bid.player.name]))
    return CardFacts("L7", "The busiest managers", facts, _dump(b))


def _l8(f: LeagueFacts) -> CardFacts:
    w = f.waiver_wire
    facts = [pickup_fact(f"L8.best.{i}", p) for i, p in enumerate(w.best, start=1)]
    facts += [pickup_fact(f"L8.worst.{i}", p) for i, p in enumerate(w.worst, start=1)]
    labels = ["The best pickup by starter points", "The worst pickup by dollars per starter point"]
    if w.best:
        facts[0] = facts[0].model_copy(update={"text": f"{labels[0]}: {facts[0].text}"})
    if w.worst:
        first = len(w.best)
        facts[first] = facts[first].model_copy(update={"text": f"{labels[1]}: {facts[first].text}"})
    return CardFacts("L8", "The waiver wire", facts, _dump(w))


def _l9(f: LeagueFacts) -> CardFacts:
    d = f.draft
    facts = [draft_tile_fact("L9.steal.1", "A steal", t) for t in d.steals[:1]]
    facts += [draft_tile_fact("L9.bust.1", "A bust", t) for t in d.busts[:1]]
    auction = d.draft_type == "auction"
    facts += [draft_rank_fact("L9.best_draft", "The best draft", d.best_draft, auction),
              draft_rank_fact("L9.worst_draft", "The worst draft", d.worst_draft, auction)]
    return CardFacts("L9", "The draft", facts, _dump(d))


def _l10(f: LeagueFacts) -> CardFacts:
    p = f.projections
    facts = [gap_fact(f"L10.surprise.{i}", g) for i, g in enumerate(p.surprises[:CHART_ROWS], start=1)]
    facts += [gap_fact(f"L10.letdown.{i}", g) for i, g in enumerate(p.letdowns[:CHART_ROWS], start=1)]
    return CardFacts("L10", "Surprises and letdowns", facts, _dump(p))


def _l11(f: LeagueFacts) -> CardFacts | None:
    t = f.trades
    if t is None:
        return None
    n = Nums(totals=True)
    facts = [fact("L11.count", f"The league made {n(t.count)} trades.", n, [], []),
             trade_fact("L11.year", "The trade of the year by starter points after it", t.trade_of_the_year)]
    return CardFacts("L11", "Trades", facts, _dump(t))


def _l12(f: LeagueFacts, teams: int) -> CardFacts | None:
    b = f.bottom
    if b is None:
        return None
    n = Nums(totals=True)
    facts = [fact("L12.last", f"{b.last.team} finished last, in {n.ord(teams)} place.", n, [b.last.team], [])]
    n = Nums(totals=True)
    facts.append(fact("L12.second_last", f"{b.second_last.team} finished {n.ord(teams - 1)}.", n,
                      [b.second_last.team], []))
    facts += [playoff_fact(f"L12.bowl.{i}", b.last, g, True) for i, g in enumerate(b.toilet_bowl, start=1)]
    for i, fee in enumerate(b.fees, start=1):
        n = Nums(totals=True)
        facts.append(fact(f"L12.fee.{i}", f"{fee.team.team} owes a fee of ${n(fee.amount)}.", n, [fee.team.team], []))
    return CardFacts("L12", "The bottom", facts, _dump(b))


def _l13(managers: dict[int, ManagerFacts]) -> CardFacts:
    """The text leads in to the titles, and the data holds the title of each manager."""
    n = Nums(totals=True)
    facts = [fact("L13.titles", f"Each of the {n(len(managers))} managers takes one title: the stat that set the team "
                                f"furthest from the league average.", n, [], [])]
    data = [{"team": m.team.model_dump(mode="json"), "title": m.title.label} for _, m in sorted(managers.items())]
    return CardFacts("L13", "The awards", facts, data)


def _l14(f: LeagueFacts) -> CardFacts:
    """The luckiest team leads, so the template text names it."""
    luck = f.luck
    facts = []
    for row in luck.rows:
        n = Nums(totals=True)
        lucky = "luckiest" if row.rank <= luck.teams // 2 else "unluckiest"
        place = row.rank if lucky == "luckiest" else luck.teams + 1 - row.rank
        which = f"the {n.ord(place)} {lucky} team" if place > 1 else f"the {lucky} team"
        facts.append(fact(f"L14.rank.{row.rank}", f"{row.team.team} was {which} in the league, {n.ord(row.rank)} of "
                                                  f"{n(luck.teams)} in the luck rank.", n, [row.team.team], []))
    n = Nums(totals=True)
    facts.append(fact("L14.factors", f"The luck rank orders the {n(luck.teams)} teams by {n(4)} factors: points "
                                     f"against, the scores of the opponents against their projections, the starts "
                                     f"under projection, and the wins if you played everyone.", n, [], []))
    return CardFacts("L14", "The luck of the league", facts, _dump(luck))


def league_cards(f: LeagueFacts, managers: dict[int, ManagerFacts]) -> list[CardFacts]:
    """The cards of the league deck with a story in the season, in the order of the deck."""
    cards = [_l1(f), _l2(f, managers), _l3(f), _l4(f), _l5(f), _l6(f), _l7(f), _l8(f), _l9(f), _l10(f), _l11(f),
             _l12(f, len(managers)), _l14(f), _l13(managers)]
    return [card for card in cards if card is not None]


def _m1(m: ManagerFacts) -> CardFacts:
    s, t = m.season, m.team.team
    n = Nums(totals=True)
    facts = [fact("M1.record", f"{t} went {n.record(s.wins, s.losses)} in the regular season, the {n.ord(s.seed)} seed.",
                  n, [t], [])]
    n = Nums(totals=True)
    facts.append(fact("M1.points", f"{t} scored {n(s.points_for)} points, {n.ord(s.points_for_rank)} of {n(s.teams)} "
                                   f"in points for.", n, [t], []))
    n = Nums(totals=True)
    place = f"finished {n.ord(s.final_place)} of {n(s.teams)}" if s.final_place else "has no final place"
    facts.append(fact("M1.place", f"{t} {place}.", n, [t], []))
    if s.median is not None:
        n = Nums(totals=True)
        facts.append(fact("M1.median", f"{t} went {n.record(s.median.head_to_head_wins, s.median.head_to_head_losses)} "
                                       f"head-to-head and {n.record(s.median.median_wins, s.median.median_losses)} "
                                       f"in the median games.", n, [t], []))
    return CardFacts("M1", "Your season", facts, _dump(s))


def _m15(m: ManagerFacts) -> CardFacts | None:
    """In an unlucky loss the median game helped: it gave a win in a lost week. In a lucky win it hurt: it took a win
    from a won week."""
    g, t = m.median_game, m.team.team
    if g is None:
        return None
    n = Nums(totals=True)
    facts = [fact("M15.record", f"{t} went {n.record(g.wins, g.losses)} in the median games, against the week median, "
                                f"and {n.record(g.head_to_head_wins, g.head_to_head_losses)} head-to-head.",
                  n, [t], [])]
    n = Nums(totals=True)
    if g.seed == g.seed_without:
        seed = f"{t} was the {n.ord(g.seed)} seed, the same seed it would have had without the median game."
    else:
        seed = (f"{t} was the {n.ord(g.seed)} seed. Without the median game, it would have been the "
                f"{n.ord(g.seed_without)} seed.")
    facts.append(fact("M15.seed", seed, n, [t], []))
    n = Nums(totals=True)
    lucky, unlucky = len(g.lucky_wins), len(g.unlucky_losses)
    facts.append(fact("M15.split", f"{t} had {n(lucky)} lucky {'win' if lucky == 1 else 'wins'}, head-to-head wins "
                                   f"with a score under the week median, and {n(unlucky)} unlucky "
                                   f"{'loss' if unlucky == 1 else 'losses'}, head-to-head losses with a score over it.",
                      n, [t], []))
    if g.biggest is not None:
        b = g.biggest
        n = Nums(totals=True)
        if b.won:
            text = (f"The median game hurt {t} the most in week {n(b.week)}: {t} beat {b.opponent.team} with "
                    f"{n(b.score)}, under the week median of {n(b.week_median)}, so it lost the median game.")
        else:
            text = (f"The median game helped {t} the most in week {n(b.week)}: {t} lost to {b.opponent.team} with "
                    f"{n(b.score)}, over the week median of {n(b.week_median)}, so it won the median game.")
        facts.append(fact("M15.week", text, n, [t, b.opponent.team], []))
    return CardFacts("M15", "The median game", facts, _dump(g))


def _m2(m: ManagerFacts) -> CardFacts:
    h, t = m.highs_and_lows, m.team
    facts = [_week_fact("M2.best", t, h.best, "The highest week: "),
             _week_fact("M2.worst", t, h.worst, "The lowest week: ")]
    n = Nums(totals=True)
    weeks = ", ".join(f"week {n(g.week)} {n(g.score)}" for g in h.weeks)
    facts.append(fact("M2.weeks", f"The scores of {t.team} each week: {weeks}.", n, [t.team], []))
    return CardFacts("M2", "Highs and lows", facts, _dump(h))


def _m3(m: ManagerFacts) -> CardFacts | None:
    b = m.best_performance
    if b is None:
        return None
    t = m.team.team
    n = Nums(totals=True)
    facts = [fact("M3.best", f"{b.player.name} scored {n(b.points)} for {t} in week {n(b.game.week)}, the most by one "
                             f"player for {t} this season.", n, [t], [b.player.name]),
             _week_fact("M3.game", m.team, b.game)]
    return CardFacts("M3", "Best performance", facts, _dump(b))


def _games(count: int) -> str:
    return "game" if count == 1 else "games"


def _m4(m: ManagerFacts) -> CardFacts:
    c, t = m.close_calls, m.team.team
    n = Nums(totals=True)
    facts = [fact("M4.narrow", f"{t} won {n(c.narrow_wins)} {_games(c.narrow_wins)} and lost {n(c.narrow_losses)} "
                               f"by less than {n(10)} points.", n, [t], [])]
    n = Nums(totals=True)
    facts.append(fact("M4.blowout", f"{t} won {n(c.blowout_wins)} {_games(c.blowout_wins)} and lost "
                                    f"{n(c.blowout_losses)} by {n(20)} points or more.", n, [t], []))
    return CardFacts("M4", "Close calls", facts, _dump(c))


def _m5(m: ManagerFacts) -> CardFacts:
    """The wins if you played everyone lead, so the text and its template say them. Each factor names its rank from 1,
    the luckiest, and the schedules of other teams come last."""
    lk, t = m.luck, m.team.team

    def ranked(rank: int) -> str:
        return f"the {n.ord(rank)} luckiest of {n(lk.teams)}" if rank > 1 else f"the luckiest of {n(lk.teams)}"

    n = Nums(totals=True)
    facts = [fact("M5.everyone", f"{t} won {n(lk.wins)}. {EVERYONE}: {n(lk.all_play_wins)}.", n, [t], [])]
    n = Nums(totals=True)
    facts.append(fact("M5.rank", f"{t} was {n.ord(lk.rank)} of {n(lk.teams)} in the luck rank, from {n(4)} factors.",
                      n, [t], []))
    n = Nums(totals=True)
    facts.append(fact("M5.against", f"{t} had {n(lk.points_against)} points scored against it, "
                                    f"{ranked(lk.points_against_rank)}.", n, [t], []))
    n = Nums(totals=True)
    side = "under" if lk.opponents_over_projection < 0 else "over"
    facts.append(fact("M5.opponents", f"The opponents of {t} scored {n(abs(lk.opponents_over_projection))} points "
                                      f"{side} their projections in all, {ranked(lk.opponents_rank)}.", n, [t], []))
    n = Nums(totals=True)
    facts.append(fact("M5.starts", f"{n(lk.starts_under)} of the {n(lk.starts)} starts of {t} scored under their "
                                   f"projection, {ranked(lk.starts_rank)}.", n, [t], []))
    n = Nums(totals=True)
    facts.append(fact("M5.schedule", f"By its scores each week, {t} earned {n(lk.all_play_wins)} wins against "
                                     f"everyone, and it won {n(lk.wins)} head-to-head. That gap was "
                                     f"{ranked(lk.schedule_rank)}.", n, [t], []))
    for fid, row, words in (("M5.best", lk.best_schedule, "the best"), ("M5.worst", lk.worst_schedule, "the worst")):
        n = Nums(totals=True)
        facts.append(fact(fid, f"With the schedule of {row.of.team}, {t} would have gone {n.record(row.wins, row.losses)}, "
                               f"{words} record with the schedule of another team.", n, [t, row.of.team], []))
    return CardFacts("M5", "Your luck", facts, _dump(lk))


def _m6(m: ManagerFacts) -> CardFacts | None:
    b, t = m.bad_breaks, m.team
    if b is None:
        return None
    n = Nums(totals=True)
    facts = [fact("M6.count", f"{t.team} had {n(b.count)} bad breaks.", n, [t.team], []), key_fact("M6.key", t, b.key)]
    for brk in b.breaks:
        facts += break_facts(f"M6.w{brk.week}", brk)
    return CardFacts("M6", "Bad breaks", facts, _dump(b))


def _m7(m: ManagerFacts) -> CardFacts | None:
    s, t = m.swing_game, m.team
    if s is None:
        return None
    n = Nums(totals=True)
    line = "into the playoffs" if s.line == "playoffs" else "into a bye"
    facts = [_week_fact("M7.swing", t, s.game),
             fact("M7.swing.seed", f"A win in that game would have made {t.team} the {n.ord(s.seed_if_won)} seed, not "
                                   f"the {n.ord(s.seed)}, and moved it {line}.", n, [t.team], [])]
    return CardFacts("M7", "The swing game", facts, _dump(s))


def _m8(m: ManagerFacts) -> CardFacts | None:
    w, t = m.what_could_have_been, m.team
    if w is None:
        return None
    n = Nums(totals=True)
    facts = [fact("M8.record", f"With the best lineup each week, {t.team} would have gone "
                               f"{n.record(w.best_lineup_wins, w.best_lineup_losses)}, not {n.record(m.season.wins, m.season.losses)}.",
                  n, [t.team], [])]
    n = Nums(totals=True)
    facts.append(fact("M8.bench", f"{t.team} left {n(w.bench_points)} points on the bench in the regular season.",
                      n, [t.team], []))
    n = Nums(totals=True)
    facts.append(fact("M8.losses", f"The best lineup would have won {n(w.losses_won)} of the losses of {t.team}.",
                      n, [t.team], []))
    if w.bench_save is not None:
        save = w.bench_save
        n = Nums(totals=True)
        starter = (f"{save.starter.name} scored {n(save.starter_points)} as a starter"
                   if save.starter is not None else f"an empty slot scored {n(0)}")
        facts.append(fact("M8.save", f"In week {n(save.week)}, {t.team} lost to {save.opponent.team} by "
                                     f"{n(save.margin)}. {save.bench.name} scored {n(save.bench_points)} on the bench, "
                                     f"and {starter}.", n, [t.team, save.opponent.team],
                          [save.bench.name, *([save.starter.name] if save.starter else [])]))
    return CardFacts("M8", "What could have been", facts, _dump(w))


def _m9(m: ManagerFacts) -> CardFacts:
    d, t = m.draft, m.team
    rank = DraftRank(team=t, rank=d.rank, teams=d.teams, grade=d.grade, surplus=d.surplus)
    facts = [draft_rank_fact("M9.grade", "The draft", rank, d.draft_type == "auction")]
    facts += [pick_fact(f"M9.best.{i}", "A top pick", t, p) for i, p in enumerate(d.best, start=1)]
    facts += [pick_fact(f"M9.worst.{i}", "A pick that missed", t, p) for i, p in enumerate(d.worst, start=1)]
    return CardFacts("M9", "Your draft", facts, _dump(d))


def _m10(m: ManagerFacts) -> CardFacts:
    v, t = m.moves, m.team.team
    n = Nums(totals=True)
    facts = [fact("M10.adds", f"{t} made {n(v.adds)} adds, won {n(v.bids_won)} waiver bids, and lost {n(v.bids_lost)}.",
                  n, [t], [])]
    if v.average_bid is not None:
        n = Nums(totals=True)
        facts.append(fact("M10.average", f"The average winning bid of {t} was ${n(v.average_bid)}.", n, [t], []))
    facts += [pickup_fact("M10.best.1", p) for p in v.best[:1]]
    if v.got_away is None:
        facts += [pickup_fact("M10.worst.1", p) for p in v.worst[:1]]
    if v.got_away is not None:
        g = v.got_away
        n = Nums(totals=True)
        facts.append(fact("M10.got_away", f"{t} dropped {g.player.name} in week {n(g.week)}. After the drop, he scored "
                                          f"{n(g.points_after)} starter points for {_list([x.team for x in g.teams])}.",
                          n, [t, *(x.team for x in g.teams)], [g.player.name]))
    return CardFacts("M10", "Your moves", facts, _dump(v))


def _m11(m: ManagerFacts) -> CardFacts | None:
    tr, t = m.trades, m.team.team
    if tr is None:
        return None
    n = Nums(totals=True)
    facts = [fact("M11.count", f"{t} made {n(len(tr.trades))} trade{'s' if len(tr.trades) != 1 else ''}.", n, [t], [])]
    shown = tr.hurt or max(tr.trades, key=lambda card: card.total)
    facts.append(trade_fact("M11.trade.1", "A trade", shown))
    if tr.hurt is not None and tr.hurt_gap is not None:
        n = Nums(totals=True)
        facts.append(fact("M11.hurt", f"The trade that hurt {t} the most was in week {n(tr.hurt.week)}: another side "
                                      f"got {n(tr.hurt_gap)} more starter points after it.", n, [t], []))
    return CardFacts("M11", "Your trades", facts, _dump(tr))


def _m12(m: ManagerFacts) -> CardFacts:
    r, t = m.ride_or_die, m.team.team
    n = Nums(totals=True)
    facts = [fact("M12.ride", f"{r.ride.name} was on the roster of {t} for {n(r.weeks)} weeks, the most of any player.",
                  n, [t], [r.ride.name])]
    n = Nums(totals=True)
    facts.append(fact("M12.mvp", f"{r.mvp.name} scored {n(r.mvp_points)} starter points for {t}, the most on the team.",
                      n, [t], [r.mvp.name]))
    return CardFacts("M12", "Ride or die", facts, _dump(r))


def _m13(m: ManagerFacts) -> CardFacts:
    p, t = m.playoffs, m.team
    n = Nums(totals=True)
    where = {"winners": "played in the playoffs", "losers": "played in the toilet bowl", None: "played in no bracket"}
    facts = [fact("M13.bracket", f"{t.team} was the {n.ord(p.seed)} seed and {where[p.bracket]}.", n, [t.team], [])]
    facts += [playoff_fact(f"M13.game.{i}", t, g, p.bracket == "losers") for i, g in enumerate(p.games, start=1)]
    if p.final_place is not None:
        n = Nums(totals=True)
        facts.append(fact("M13.place", f"{t.team} finished {n.ord(p.final_place)}.", n, [t.team], []))
    return CardFacts("M13", "Your playoffs", facts, _dump(p))


def _m14(m: ManagerFacts) -> CardFacts:
    """The title of the team: the stat that sets it most apart from the league, then the season around it. The facts
    never name the award, so the line says what the award means in the voice."""
    s, title, t = m.season, m.title, m.team.team
    n = Nums(totals=True)
    rank = f"{n.ord(title.rank)} " if title.rank > 1 else ""
    award = title.label.split(" ", 2 if title.rank > 1 else 1)[-1]
    if title.stat == "luck" and title.luck_rank is not None:
        facts = [fact("M14.stat", f"{t} was {n.ord(title.luck_rank)} of {n(s.teams)} in the luck rank, the "
                                  f"{rank}{award} in the league. No stat of {t} stood further from the league "
                                  f"average.", n, [t], [])]
    else:
        facts = [fact("M14.stat", f"{t} had {n(title.value)} {STAT_NAMES[title.stat]}, the {rank}{award} in the "
                                  f"league, against a league average of {n(title.league_average)}. No stat of {t} "
                                  f"stood further from the league average.", n, [t], [])]
    n = Nums(totals=True)
    place = f"finished {n.ord(s.final_place)} of {n(s.teams)}" if s.final_place else "has no final place"
    facts.append(fact("M14.season", f"{t} went {n.record(s.wins, s.losses)} in the regular season, the "
                                    f"{n.ord(s.seed)} seed, and {place}.", n, [t], []))
    return CardFacts("M14", "Your title", facts, _dump(title))


MANAGER_CARDS: dict[str, Callable[[ManagerFacts], CardFacts | None]] = {
    "M1": _m1, "M15": _m15, "M2": _m2, "M3": _m3, "M4": _m4, "M5": _m5, "M6": _m6, "M7": _m7, "M8": _m8, "M9": _m9, "M10": _m10,
    "M11": _m11, "M12": _m12, "M13": _m13, "M14": _m14,
}


def manager_cards(m: ManagerFacts) -> list[CardFacts]:
    """The cards of the deck of one manager with a story, in the order of the deck."""
    return [card for card_id in m.cards() if (card := MANAGER_CARDS[card_id](m)) is not None]


def text_words(card_id: str) -> int:
    """The word limit of the text of a card. A card whose visual fills the card keeps its text to 2 lines on a phone."""
    return SHORT_TEXT_WORDS if card_id in SHORT_TEXT_CARDS else TEXT_WORDS


def deck_sheet(cards: Sequence[CardFacts], season: Fact) -> FactSheet:
    """The fact sheet of one deck: one prose block per card, and the season fact in each block."""
    facts = {season.id: season}
    chapters = []
    for card in cards:
        facts |= {f.id: f for f in card.facts}
        chapters.append(Chapter(
            key=card.id, title=card.theme, fact_ids=[*(f.id for f in card.facts), season.id],
            scope_teams=sorted({t for f in card.facts for t in f.teams}),
            scope_players=sorted({p for f in card.facts for p in f.players}),
            min_sentences=MIN_SENTENCES, max_sentences=MAX_SENTENCES, max_reactions=MAX_REACTIONS,
            max_words=TITLE_WORDS + SHORT_TEXT_WORDS if card.id in SHORT_TEXT_CARDS else None))
    return FactSheet(facts=facts, chapters=chapters)


def deck_terms(team: Team | None) -> list[str]:
    """The line of the writer and the verifier that names the reader of the deck."""
    if team is None:
        return ["This card is in the league deck. It speaks to the whole league, so it says no \"you\"."]
    return [(f"This card is in the deck of the manager of {team.team}. The reader is that manager: \"you\" and "
             f"\"your\" mean {team.team}. Name {team.team} at most once in a card.")]


def clock_failures(out: WriterOut) -> list[str]:
    """A clock time never stands alone: a title holds none, and a sentence of the text with one names its kickoff."""
    title, *text = out.sentences
    failures = [f"[0] the title has the clock time {clock}; say what happened, and put the time in the text with its "
                f"kickoff" for clock in CLOCK.findall(title.text)]
    for index, sentence in enumerate(text, start=1):
        if not KICKOFF.search(sentence.text):
            failures += [f"[{index}] the clock time {clock} stands alone; say which kickoff it is, such as "
                         f"\"at the Sunday 4:25 pm kickoff\"" for clock in CLOCK.findall(sentence.text)]
    return failures


def award_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """The title of the card of your title says what the award means, so it never repeats the award name."""
    if card is None or card.id != "M14":
        return []
    label = card.data["label"]
    name = re.sub(r"^the ", "", label.lower())
    if name not in out.sentences[0].text.lower():
        return []
    return [(f"[0] the title repeats the award name \"{label}\"; say what the award means for this team, in your "
             f"own words")]


def number_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """Each sentence of the text holds at most 2 numbers. A digit in the name of a team or a player is no number."""
    names = sorted({name for f in card.facts for name in [*f.teams, *f.players]}) if card else []
    counts = ((index, number_count(remove_names(s.text, names))) for index, s in enumerate(out.sentences))
    return [f"[{index}] the sentence holds {count} numbers; the limit is {SENTENCE_NUMBER_LIMIT}"
            for index, count in counts if count > SENTENCE_NUMBER_LIMIT]


def banned_words() -> list[str]:
    """The comma list of the heading "## Banned words" of the vocabulary of Wrapped."""
    text = (PROMPTS / "vocabulary.md").read_text(encoding="utf-8")
    line = text.split("## Banned words", 1)[1].strip().splitlines()[0]
    return [word.strip().rstrip(".") for word in line.split(":", 1)[1].split(",")]


def banned_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """No sentence holds a banned word. A name of the facts, such as a player named Brian, is no banned word."""
    names = sorted({name for f in card.facts for name in [*f.teams, *f.players]}) if card else []
    return [f"[{index}] banned word '{word}'" for index, sentence in enumerate(out.sentences)
            for word in banned_words() if whole_word(word, remove_names(sentence.text, names))]


def number_word_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """Each number is written as digits: a number word such as "two" fails unless a fact of the card holds it."""
    facts = " ".join(f.text for f in card.facts) if card else ""
    return [f"[{index}] the number word '{match.group(0)}' is not in the facts; write the number as digits"
            for index, sentence in enumerate(out.sentences) for word in NUMBER_WORDS
            if not whole_word(word, facts)
            for match in [re.search(rf"\b{word}\b", sentence.text, re.IGNORECASE)] if match]


TIME_SPANS = ["all year", "all season", "the whole season", "start to finish", "wire to wire", "all along"]


def time_span_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """No sentence gives a length of time, such as "all year", that no fact of the card gives (rule 18)."""
    facts = " ".join(f.text for f in card.facts) if card else ""
    return [f"[{index}] the length of time '{span}' is in no fact; say only what the facts give"
            for index, sentence in enumerate(out.sentences) for span in TIME_SPANS
            if whole_word(span, sentence.text) and not whole_word(span, facts)]


def _title_key(title: str) -> str:
    return title.strip().rstrip(".").lower()


def title_failures(out: WriterOut, titles: Sequence[str]) -> list[str]:
    """Two cards of one deck never share a title: the title fails when a card before it in the deck holds it, in any
    case."""
    title = out.sentences[0].text
    if _title_key(title) not in {_title_key(held) for held in titles}:
        return []
    return [f"[0] the title \"{title}\" is the title of a card before it in the deck; write a title of its own"]


def phrase_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """The text of the luck card says the Schedule luck in the words of its fact."""
    if card is None or card.id != "M5" or any(EVERYONE in s.text for s in out.sentences[1:]):
        return []
    return [f'[1] the text does not say "{EVERYONE}"; say it with the wins of M5.everyone']


def count_failures(out: WriterOut, card: CardFacts | None) -> list[str]:
    """The text of the upsets card gives the count of upsets of the season, and cites its fact."""
    if card is None or card.id != "L5" or any("L5.upset.count" in s.fact_ids for s in out.sentences[1:]):
        return []
    return ["[1] the text does not give the count of upsets; cite L5.upset.count"]


def card_failures(out: WriterOut, card: CardFacts | None = None, titles: Sequence[str] = ()) -> list[str]:
    """The word limits of a card: a title of 6 words or fewer, then a text within `text_words`. Then the clock rule,
    the award rule, the limit of numbers in a sentence, the banned words, the number words, the lengths of time, and
    the titles of the cards before it in the deck."""
    if not out.sentences:
        return ["[0] the card has no sentence; write the title, then the text"]
    failures = []
    title = len(out.sentences[0].text.split())
    text = sum(len(s.text.split()) for s in out.sentences[1:])
    if title > TITLE_WORDS:
        failures.append(f"[0] the title has {title} words; the limit is {TITLE_WORDS}")
    limit = text_words(card.id) if card else TEXT_WORDS
    if text > limit:
        failures.append(f"[1] the text has {text} words; the limit is {limit}")
    return (failures + phrase_failures(out, card) + count_failures(out, card) + clock_failures(out) + award_failures(out, card) + number_failures(out, card)
            + banned_failures(out, card) + number_word_failures(out, card) + time_span_failures(out, card)
            + title_failures(out, titles))


def card_call(call: ClaudeCall, sizes: list[int], card: CardFacts, titles: Sequence[str] = ()) -> ClaudeCall:
    """The call of one card: it keeps the size in characters of each prompt. `titles` holds the titles of the cards
    before it in the deck. A card that breaks a check of
    `card_failures` goes back to the writer once with the failures. A second break fails the attempt, so the writer
    gets the failures as feedback for its next attempt."""
    def checked(system: str, user: str, output_model: type[BaseModel]) -> BaseModel:
        sizes.append(len(system) + len(user))
        out = call(system, user, output_model)
        if not isinstance(out, WriterOut) or not (failures := card_failures(out, card, titles)):
            return out
        out = call(system, f"{user}\n\n## Fix these failures of your last answer\n\n" + "\n".join(failures),
                   output_model)
        if isinstance(out, WriterOut) and (failures := card_failures(out, card, titles)):
            raise WriterError("; ".join(failures))
        return out
    return checked


def template_card(card: CardFacts) -> Card:
    """The template text of a card: its theme as the title, and its first fact, cut to its first sentences or clauses
    that fit."""
    limit = text_words(card.id)
    words: list[str] = []
    for part in CLAUSE_END.split(card.facts[0].text):
        more = part.split()
        if words and len(words) + len(more) > limit:
            break
        words += more
    text = " ".join(words[:limit]).rstrip(";.,:") + "."
    return Card(id=card.id, title=card.theme, text=text, template=True, data=card.data)


def _written(card: CardFacts, blurb: Blurb, results: list[VerifyResult], sheet: FactSheet) -> WrittenCard:
    if blurb.fallback:
        return WrittenCard(card=template_card(card), cited=[card.facts[0].text], results=results)
    title, *text = blurb.sentences
    cited = list(dict.fromkeys(fid for s in blurb.sentences for fid in s.fact_ids))
    return WrittenCard(card=Card(id=card.id, title=title.text.strip().rstrip("."), text=" ".join(s.text for s in text),
                                 template=False, data=card.data),
                       cited=[sheet.facts[fid].text for fid in cited if fid in sheet.facts], results=results)


def write_deck(team: Team | None, cards: Sequence[CardFacts], season: Fact, call: ClaudeCall) -> DeckRun:
    """Write and check each card of one deck in order. A card that fails twice takes its template text. Each card
    gets the titles of the cards before it, so no two cards share a title."""
    sheet = deck_sheet(cards, season)
    chapters = {chapter.key: chapter for chapter in sheet.chapters}
    sizes: list[int] = []
    written = []
    for card in cards:
        titles = [each.card.title for each in written]
        blurb, results = write_and_verify(chapters[card.id], sheet, card_call(call, sizes, card, titles),
                                          prompts_dir=PROMPTS,
                                          terms=deck_terms(team), files=PROMPT_FILES, rules_dir=PROMPTS)
        written.append(_written(card, blurb, results, sheet))
    return DeckRun(team=team, cards=written, largest_prompt=max(sizes, default=0))


def _season_of(league: LeagueFacts, managers: dict[int, ManagerFacts]) -> Fact:
    return season_fact(league.season, league.league_name, league.numbers.regular_games * 2 // len(managers),
                       league.last_week)


def write_decks(league: LeagueFacts, managers: dict[int, ManagerFacts], call: ClaudeCall, *,
                workers: int = DECK_WORKERS) -> tuple[DeckRun, list[DeckRun]]:
    """The league deck and the deck of each manager, by roster. `workers` decks write at one time."""
    season = _season_of(league, managers)
    jobs: list[tuple[Team | None, list[CardFacts]]] = [(None, league_cards(league, managers))]
    jobs += [(m.team, manager_cards(m)) for _, m in sorted(managers.items())]
    with ThreadPoolExecutor(max_workers=workers) as pool:
        runs = list(pool.map(lambda job: write_deck(job[0], job[1], season, call), jobs))
    return runs[0], runs[1:]


def _without_new_nulls(published: Any, data: Any) -> Any:
    """The data without each field that the published data lacks and that holds None: a new empty field tells no new
    story."""
    if isinstance(published, dict) and isinstance(data, dict):
        return {key: value for key, value in data.items() if key in published or value is not None}
    return data


def changed_cards(cards: Sequence[CardFacts], deck: Deck, also: Collection[str] = ()) -> set[str]:
    """The ids of the cards to write again: a card that the published deck lacks, a card whose data differs from the
    published card, and each card of `also`. A new field that holds None is no difference."""
    published = {card.id: card.data for card in deck.cards}
    return {card.id for card in cards if card.id in also or card.id not in published
            or published[card.id] != _without_new_nulls(published[card.id], card.data)}


def rewrite_deck(deck: Deck, cards: Sequence[CardFacts], season: Fact, call: ClaudeCall,
                 ids: Collection[str]) -> DeckRun:
    """Write again each card of `ids` of a published deck, and keep the title and the text of each other card. The
    cards come from the facts, so a card with no story drops out and a new card joins. Each written card gets the
    titles of the other cards of the deck, so no two cards share a title."""
    sheet = deck_sheet(cards, season)
    chapters = {chapter.key: chapter for chapter in sheet.chapters}
    published = {card.id: card for card in deck.cards}
    kept = {card.id: WrittenCard(card=published[card.id].model_copy(update={"data": card.data}), cited=[], results=[])
            for card in cards if card.id not in ids and card.id in published}
    sizes: list[int] = []
    written: list[WrittenCard] = []
    for card in cards:
        if card.id in kept:
            written.append(kept[card.id])
            continue
        titles = [each.card.title for each in [*written, *kept.values()]]
        blurb, results = write_and_verify(chapters[card.id], sheet, card_call(call, sizes, card, titles),
                                          prompts_dir=PROMPTS,
                                          terms=deck_terms(deck.team), files=PROMPT_FILES, rules_dir=PROMPTS)
        written.append(_written(card, blurb, results, sheet))
    return DeckRun(team=deck.team, cards=written, largest_prompt=max(sizes, default=0))


def rewrite_decks(published: Wrapped, league: LeagueFacts, managers: dict[int, ManagerFacts], call: ClaudeCall,
                  also: Collection[str] = ()) -> tuple[DeckRun, list[DeckRun]]:
    """Each deck of a published Wrapped, with only its changed cards written again. See `changed_cards`."""
    season = _season_of(league, managers)
    jobs = [(published.league, league_cards(league, managers))]
    jobs += [(deck, manager_cards(managers[deck.team.roster_id])) for deck in published.managers if deck.team]
    runs = [rewrite_deck(deck, cards, season, call, changed_cards(cards, deck, also)) for deck, cards in jobs]
    return runs[0], runs[1:]
