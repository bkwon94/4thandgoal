"""
The bad breaks of a season, the facts of the bad-breaks card of each deck. A bad break is a loss by 2 points or less, a
collapse, a loss as the favorite, or a loss with a score above the median of the week. An early exit is a bad break
in any game, a win or a loss. They read the regular season. GLOSSARY.md, "Bad break", "Collapse", and "Early exit".
"""
import math
from collections import Counter
from collections.abc import Sequence
from datetime import datetime
from decimal import Decimal
from statistics import median
from typing import Literal

from pydantic import BaseModel

from league.numbers import r2
from wrapped.season import Player, Season, Team

BreakKind = Literal["one_score_loss", "collapse", "lost_as_favorite", "above_median_loss", "early_exit"]
BREAK_LABELS: dict[BreakKind, str] = {
    "one_score_loss": "Lost by 2 points or less",
    "collapse": "Lost after a win chance of 90% or more",
    "lost_as_favorite": "Lost as the favorite",
    "above_median_loss": "Lost with a score above the median",
    "early_exit": "Lost a starter to an early exit",
}
ONE_SCORE = Decimal(2)
COLLAPSE_CHANCE = 0.9
EARLY_EXIT_PROJECTION = 10.0
EARLY_EXIT_SNAP_SHARE = 0.25
EARLY_EXIT_POINTS = 5.0
KNOCK_ON_SHARE = 0.5


class WinChance(BaseModel):
    """The win chance of a team at one kickoff of its game: the lead, and the projections of the players of each team
    left to play."""
    chance: float
    kickoff: datetime
    lead: float
    left: list[Player]
    opponent_left: list[Player]
    left_projection: float
    opponent_left_projection: float


class KickoffChance(BaseModel):
    """The win chance of a team at one kickoff of its game, a point of the curve of a collapse."""
    kickoff: datetime
    chance: float


class LostStarter(BaseModel):
    """A starter of an early exit, or of its knock-on: a starter of the same NFL team in the same week who scored less
    than half of his projection. `cause` is the player of the early exit."""
    player: Player
    projection: float
    points: float
    snap_share: float | None
    cause: Player


class BadBreak(BaseModel):
    """One game of the regular season with at least one kind of bad break. A win can hold only an early exit.
    `points_lost` is the points of the lost starters under their projections."""
    week: int
    team: Team
    opponent: Team
    won: bool
    score: float
    opponent_score: float
    margin: float
    projection: float
    opponent_projection: float
    week_median: float
    kinds: list[BreakKind]
    collapse: WinChance | None = None
    chances: list[KickoffChance] = []
    lost_starters: list[LostStarter] = []
    points_lost: float = 0.0


class BreakCount(BaseModel):
    """One line of the key of the bad breaks: a kind, its plain label, and its count."""
    kind: BreakKind
    label: str
    count: int


def projection(season: Season, week: int, roster_id: int) -> Decimal:
    """The sum of the Sleeper projections of the starters of the roster in the week. GLOSSARY.md, "Favorite"."""
    past = season.history.weeks[week]
    return sum((Decimal(str(past.projections.get(pid, 0.0))) for pid in past.starters.get(roster_id, [])), Decimal(0))


def score_spread(season: Season) -> float:
    """The spread of a score around its projection, per square root of the projection, fitted on each starter with a
    projection in the regular season. A projection under 1 point counts as 1."""
    errors = []
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        for starters in past.starters.values():
            for pid in starters:
                projected = past.projections.get(pid) or 0.0
                if projected > 0:
                    errors.append((season.points(number, pid) - projected) ** 2 / max(projected, 1.0))
    return math.sqrt(sum(errors) / len(errors)) if errors else 0.0


def win_chance(lead: float, left: float, opponent_left: float, spread: float) -> float:
    """The chance that a team wins: its lead, then the projections left of each team, with a normal spread of the
    points left. With no player left to play, the lead decides."""
    sigma = spread * math.sqrt(left + opponent_left)
    edge = lead + left - opponent_left
    if sigma == 0:
        return 1.0 if edge > 0 else 0.0 if edge < 0 else 0.5
    return 0.5 * (1 + math.erf(edge / sigma / math.sqrt(2)))


def is_collapse(peak: WinChance | None) -> bool:
    return peak is not None and peak.chance >= COLLAPSE_CHANCE


def peak_win_chance(chances: Sequence[WinChance]) -> WinChance | None:
    """The highest win chance of the roster at a kickoff of the game after the first, or None with no such kickoff."""
    return max(chances[1:], key=lambda each: each.chance, default=None)


def win_chances(season: Season, week: int, roster_id: int, opponent: int, spread: float) -> list[WinChance]:
    """The win chance of the roster at each kickoff of the game, in time order. A starter with no known kickoff is out
    of the count."""
    past = season.history.weeks[week]

    def plays(rid: int) -> list[tuple[datetime, str]]:
        return [(kick, pid) for pid in past.starters.get(rid, []) if (kick := season.kickoff(week, pid)) is not None]

    mine, theirs = plays(roster_id), plays(opponent)
    chances = []
    for kickoff in sorted({kick for kick, _ in mine + theirs}):
        lead = (sum(Decimal(str(season.points(week, pid))) for kick, pid in mine if kick < kickoff)
                - sum(Decimal(str(season.points(week, pid))) for kick, pid in theirs if kick < kickoff))
        left = [pid for kick, pid in mine if kick >= kickoff]
        opponent_left = [pid for kick, pid in theirs if kick >= kickoff]
        left_projection = sum(past.projections.get(pid, 0.0) for pid in left)
        opponent_left_projection = sum(past.projections.get(pid, 0.0) for pid in opponent_left)
        chance = win_chance(float(lead), left_projection, opponent_left_projection, spread)
        chances.append(WinChance(chance=chance, kickoff=kickoff, lead=r2(float(lead)),
                                 left=[season.player(pid) for pid in left],
                                 opponent_left=[season.player(pid) for pid in opponent_left],
                                 left_projection=r2(left_projection),
                                 opponent_left_projection=r2(opponent_left_projection)))
    return chances


def snap_share(season: Season, week: int, player_id: str) -> float | None:
    """The share of the offensive snaps of his NFL team that the player played, or None with no snap count."""
    stats = season.history.weeks[week].stats.get(player_id) or {}
    snaps, team_snaps = stats.get("off_snp"), stats.get("tm_off_snp")
    return None if snaps is None or not team_snaps else snaps / team_snaps


def is_early_exit(projected: float, share: float | None, points: float) -> bool:
    """A starter with a projection of 10 or more who played less than 25% of the snaps and scored less than 5."""
    return (share is not None and projected >= EARLY_EXIT_PROJECTION and share < EARLY_EXIT_SNAP_SHARE
            and points < EARLY_EXIT_POINTS)


def lost_starters(season: Season, week: int) -> dict[int, list[LostStarter]]:
    """The starters of each roster lost to an early exit in the week: each early exit, and each knock-on of an early
    exit of any roster."""
    past = season.history.weeks[week]
    teams = season.nfl_teams.get(week, {})
    starters = [(rid, pid) for rid, players in past.starters.items() for pid in players]
    exits = {pid: share for _, pid in starters
             if is_early_exit(past.projections.get(pid, 0.0), share := snap_share(season, week, pid),
                              season.points(week, pid))}
    out: dict[int, list[LostStarter]] = {}
    for rid, pid in starters:
        projected, points = past.projections.get(pid, 0.0), season.points(week, pid)
        if pid in exits:
            cause = pid
        else:
            cause = next((exit_id for exit_id in exits if teams.get(exit_id) is not None
                          and teams.get(exit_id) == teams.get(pid) and points < projected * KNOCK_ON_SHARE), None)
            if cause is None:
                continue
        out.setdefault(rid, []).append(LostStarter(
            player=season.player(pid), projection=r2(projected), points=points,
            snap_share=None if pid not in exits else r2(exits[pid] or 0.0), cause=season.player(cause)))
    return out


def bad_breaks_by_team(season: Season) -> dict[int, list[BadBreak]]:
    """Each game of the regular season with at least one kind of bad break, by team."""
    spread = score_spread(season)
    out: dict[int, list[BadBreak]] = {rid: [] for rid in season.teams}
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        middle = Decimal(str(median(past.scores.values())))
        lost = lost_starters(season, number)
        for a, b in past.pairs:
            for rid, other in ((a, b), (b, a)):
                mine, theirs = Decimal(str(past.scores[rid])), Decimal(str(past.scores[other]))
                mine_projected, theirs_projected = projection(season, number, rid), projection(season, number, other)
                kinds: list[BreakKind] = []
                chances: list[WinChance] = []
                peak = None
                if mine < theirs:
                    chances = win_chances(season, number, rid, other, spread)
                    peak = peak_win_chance(chances)
                    if theirs - mine <= ONE_SCORE:
                        kinds.append("one_score_loss")
                    if is_collapse(peak):
                        kinds.append("collapse")
                    if mine_projected > theirs_projected:
                        kinds.append("lost_as_favorite")
                    if mine > middle:
                        kinds.append("above_median_loss")
                starters = lost.get(rid, [])
                if starters:
                    kinds.append("early_exit")
                if kinds:
                    out[rid].append(BadBreak(
                        week=number, team=season.teams[rid], opponent=season.teams[other], won=mine > theirs,
                        score=float(mine), opponent_score=float(theirs), margin=r2(float(mine - theirs)),
                        projection=r2(float(mine_projected)), opponent_projection=r2(float(theirs_projected)),
                        week_median=r2(float(middle)), kinds=kinds,
                        collapse=peak if "collapse" in kinds else None,
                        chances=[KickoffChance(kickoff=each.kickoff, chance=each.chance) for each in chances]
                        if "collapse" in kinds else [],
                        lost_starters=starters,
                        points_lost=r2(sum(s.projection - s.points for s in starters))))
    return out


def break_key(breaks: Sequence[BadBreak]) -> list[BreakCount]:
    counts = Counter(kind for each in breaks for kind in each.kinds)
    return [BreakCount(kind=kind, label=label, count=counts[kind]) for kind, label in BREAK_LABELS.items()
            if counts[kind]]


def losses(breaks: Sequence[BadBreak]) -> list[BadBreak]:
    """The losses of the bad breaks. The big number of a card counts them, and one loss can be more than one kind."""
    return [each for each in breaks if not each.won]
