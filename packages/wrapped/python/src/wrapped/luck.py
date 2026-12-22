"""
The luck rank of each team over the regular season: four factors, each ranked from 1, the luckiest, and the mean of
the four ranks. GLOSSARY.md, "Luck rank".
"""
from dataclasses import dataclass
from decimal import Decimal
from fractions import Fraction

from pydantic import BaseModel

from league.numbers import r2
from league.parse import EMPTY_SLOT
from wrapped.breaks import projection
from wrapped.season import Season

FACTORS = 4


class TeamLuck(BaseModel):
    """The luck of one team: each factor with its rank, the luck score, and the luck rank. The factors are the points
    against, the opponent points against projection, the own starts under projection, and the Schedule luck, the
    head-to-head wins against the All-play wins."""
    rank: int
    teams: int
    score: float
    points_against: float
    points_against_rank: int
    opponents_over_projection: float
    opponents_rank: int
    starts_under: int
    starts: int
    starts_rank: int
    wins: int
    all_play_wins: float
    schedule_rank: int


@dataclass
class _Factors:
    points_against: Decimal = Decimal(0)
    over: Decimal = Decimal(0)
    under: int = 0
    starts: int = 0
    wins: int = 0
    all_play: Fraction = Fraction(0)


def _d(value: float) -> Decimal:
    return Decimal(str(value))


def _factors(season: Season, roster_id: int) -> _Factors:
    f = _Factors()
    for number in season.regular_weeks():
        past = season.history.weeks[number]
        other = next((b if a == roster_id else a for a, b in past.pairs if roster_id in (a, b)), None)
        if other is None:
            continue
        mine, theirs = _d(past.scores[roster_id]), _d(past.scores[other])
        f.points_against += theirs
        f.over += theirs - projection(season, number, other)
        for pid in past.starters.get(roster_id, []):
            if pid == EMPTY_SLOT:
                continue
            f.starts += 1
            f.under += _d(season.points(number, pid)) < _d(past.projections.get(pid, 0.0))
        others = [_d(score) for rid, score in past.scores.items() if rid != roster_id]
        f.all_play += Fraction(2 * sum(mine > x for x in others) + sum(mine == x for x in others), 2 * len(others))
        f.wins += mine > theirs
    return f


def _ranks(values: dict[int, Decimal | Fraction | int]) -> dict[int, int]:
    """The rank of each value from 1, the lowest. Equal values share the better rank."""
    return {rid: 1 + sum(other < value for other in values.values()) for rid, value in values.items()}


def luck_table(season: Season) -> dict[int, TeamLuck]:
    """The luck of each team by roster. A tie of the luck score goes to the team with fewer points against, then to
    the lower roster id."""
    factors = {rid: _factors(season, rid) for rid in season.teams}
    against = _ranks({rid: f.points_against for rid, f in factors.items()})
    over = _ranks({rid: f.over for rid, f in factors.items()})
    under = _ranks({rid: f.under for rid, f in factors.items()})
    schedule = _ranks({rid: f.all_play - f.wins for rid, f in factors.items()})
    score = {rid: Fraction(against[rid] + over[rid] + under[rid] + schedule[rid], FACTORS) for rid in factors}
    order = sorted(factors, key=lambda rid: (score[rid], factors[rid].points_against, rid))
    return {rid: TeamLuck(rank=order.index(rid) + 1, teams=len(order), score=float(score[rid]),
                          points_against=r2(float(f.points_against)), points_against_rank=against[rid],
                          opponents_over_projection=r2(float(f.over)), opponents_rank=over[rid],
                          starts_under=f.under, starts=f.starts, starts_rank=under[rid], wins=f.wins,
                          all_play_wins=r2(float(f.all_play)), schedule_rank=schedule[rid])
            for rid, f in factors.items()}
