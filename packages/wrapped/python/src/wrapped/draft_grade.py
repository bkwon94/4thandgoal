"""
The draft grade of each manager: the pick surplus of each pick against a least-squares line per position on the league
draft, the draft surplus, the draft rank, and the letter. GLOSSARY.md, "Draft grade".
"""
from collections import defaultdict
from collections.abc import Sequence
from decimal import Decimal
from statistics import mean

from pydantic import BaseModel

from league.numbers import r2
from wrapped.season import Player, Season, Team

SHOWN_PICKS = 2
GRADES = ((2, "A"), (5, "B"), (8, "C"), (10, "D"))


class PositionLine(BaseModel):
    """The starter points that a cost usually buys at one position: intercept plus slope times the cost."""
    position: str
    intercept: float
    slope: float
    picks: int


class GradedPick(BaseModel):
    """One pick: its starter points for the team that drafted him, the points that its cost usually buys, and the
    pick surplus. An auction pick has a price, and a snake pick has only its round and pick."""
    player: Player
    round: int
    pick: int
    price: int | None
    starter_points: float
    expected: float
    surplus: float


class DraftRank(BaseModel):
    """The draft of one manager: the draft surplus, the draft rank, and the grade."""
    team: Team
    rank: int
    teams: int
    grade: str
    surplus: float


class DraftGrade(DraftRank):
    """The draft of one manager with its 2 best and its 2 worst picks by pick surplus."""
    best: list[GradedPick]
    worst: list[GradedPick]


def _d(value: float) -> Decimal:
    return Decimal(str(value))


def starter_points(season: Season, roster_id: int, player_id: str, first: int = 1) -> float:
    """The points of the player as a starter of the roster from week `first` to the last week."""
    return r2(float(sum((_d(season.points(n, player_id)) for n in range(first, season.last_week + 1)
                         if player_id in season.history.weeks[n].starters.get(roster_id, [])), Decimal(0))))


def grade_of(rank: int) -> str:
    return next((grade for last, grade in GRADES if rank <= last), "F")


def position_line(position: str, points: Sequence[tuple[float, float]]) -> PositionLine:
    """The least-squares line of the points on the cost. A position with one cost takes the mean of its points."""
    xs, ys = [x for x, _ in points], [y for _, y in points]
    mx, my = mean(xs), mean(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    slope = 0.0 if sxx == 0 else sum((x - mx) * (y - my) for x, y in points) / sxx
    return PositionLine(position=position, intercept=my - slope * mx, slope=slope, picks=len(points))


def _cost(season: Season, pick) -> int:
    """The price of an auction pick, or the pick number of a snake pick."""
    if season.raw.draft.type == "auction":
        return int(pick.metadata.amount or 0)
    return pick.pick_no


def position_lines(season: Season) -> list[PositionLine]:
    by_position: dict[str, list[tuple[float, float]]] = defaultdict(list)
    for pick in season.raw.draft.picks:
        by_position[pick.metadata.position].append(
            (_cost(season, pick), starter_points(season, pick.roster_id, pick.player_id)))
    return [position_line(position, points) for position, points in sorted(by_position.items())]


def draft_grades(season: Season) -> dict[int, DraftGrade]:
    """The draft grade of each manager by roster. The draft rank orders the managers by the draft surplus, the highest
    first, then by the lower roster id."""
    raw = season.raw.draft
    lines = {line.position: line for line in position_lines(season)}
    picks: dict[int, list[GradedPick]] = {rid: [] for rid in season.teams}
    surplus: dict[int, float] = {rid: 0.0 for rid in season.teams}
    for pick in raw.picks:
        if pick.roster_id not in picks:
            continue
        line = lines[pick.metadata.position]
        points = starter_points(season, pick.roster_id, pick.player_id)
        expected = line.intercept + line.slope * _cost(season, pick)
        surplus[pick.roster_id] += points - expected
        picks[pick.roster_id].append(GradedPick(
            player=season.player(pick.player_id), round=pick.round,
            pick=pick.pick_no - (pick.round - 1) * raw.settings.teams,
            price=_cost(season, pick) if raw.type == "auction" else None, starter_points=points,
            expected=r2(expected), surplus=r2(points - expected)))
    order = sorted(picks, key=lambda rid: (-surplus[rid], rid))
    out = {}
    for rank, rid in enumerate(order, start=1):
        ranked = sorted(picks[rid], key=lambda p: (-p.surplus, p.round))
        out[rid] = DraftGrade(team=season.teams[rid], rank=rank, teams=len(order), grade=grade_of(rank),
                              surplus=r2(surplus[rid]), best=ranked[:SHOWN_PICKS],
                              worst=ranked[::-1][:SHOWN_PICKS])
    return out
