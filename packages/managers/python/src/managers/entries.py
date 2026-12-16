"""
The managers file entries: one entry per roster with the team and the record of the season to date.
Pure code over the saved history. The render module of this package writes the entries as managers.json.
"""
from pydantic import BaseModel

from league.models import Team
from league.parse import player_name
from league.season_inputs import SeasonInputs
from league.standings_table import season_records
from managers.grade import ManagerGrade, roster_grades
from managers.moves import Moves, roster_moves
from managers.players import BestAdd, TopPerformer, best_adds, top_performers
from managers.season import AwardCounts, Bench, SeasonWeek, award_counts, bench_points, season_weeks

MIN_WEEKS = 2


class ManagerTeam(BaseModel):
    """The team of an entry: the name, the owner, and the avatar URL, as the page teams carry them."""
    name: str
    owner: str
    avatar_url: str | None


class ManagerEntry(BaseModel):
    """One roster in the managers file. A later field goes at the end, so the keys that exist keep their meaning."""
    roster_id: int
    team: ManagerTeam
    wins: int
    losses: int
    points_for: float
    moves: Moves
    best_adds: list[BestAdd]
    top_performers: list[TopPerformer]
    weeks: list[SeasonWeek]
    bench: Bench | None
    awards: AwardCounts
    grade: ManagerGrade | None = None


def managers(
    inputs: SeasonInputs, teams: dict[int, Team], players: dict[str, dict] | None = None, *,
    roster_slots: list[str] | None = None, week_awards: dict[int, list[tuple[str, int]]] | None = None,
    median_game: bool = True,
) -> list[ManagerEntry]:
    """One entry per roster through the history week, in roster id order. With `median_game` off, no week of an
    entry holds a median, so the points line draws no median line, and the record counts one game a week."""
    history = inputs.history
    records = season_records(history, history.week, median_game=median_game)
    players = players or {}
    names = {pid: player_name(pid, entry) for pid, entry in players.items()}
    grades = roster_grades(inputs) if inputs.snapshot is not None and inputs.projections_ahead else {}
    return [
        ManagerEntry(
            roster_id=rid,
            team=ManagerTeam(name=teams[rid].name, owner=teams[rid].owner, avatar_url=teams[rid].avatar_url),
            wins=records[rid][0],
            losses=records[rid][1],
            points_for=records[rid][2],
            moves=roster_moves(history, rid, players),
            best_adds=best_adds(history, rid, players),
            top_performers=top_performers(history, rid, players),
            weeks=season_weeks(history, rid, median_game=median_game),
            bench=bench_points(history, rid, roster_slots, names) if roster_slots else None,
            awards=award_counts(week_awards or {}, rid, history.week),
            grade=grades.get(rid),
        )
        for rid in sorted(records)
    ]
