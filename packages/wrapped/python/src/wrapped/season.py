"""
One season of a league, read live at build time and kept in memory: the raw season, its history, its teams, the seeds,
and both brackets. Wrapped keeps no copy of the raw data. ADR 0050.
"""
from pydantic import BaseModel

from league.bracket import bracket_rounds
from league.history import player_points
from league.league_settings import LeagueSettings
from league.models import Brackets, History
from league.parse import parse_bracket, parse_past_week, team_name
from league.provider.raw import RawSeason
from league.provider.sleeper import league_settings
from league.standings_table import season_records, standings_order


class Team(BaseModel):
    """One roster of the league: its team name and the display name of its manager."""
    roster_id: int
    team: str
    manager: str


class Season(BaseModel):
    """The season of one league. The history holds each scored week, and a playoff week pairs each team by the game
    of its bracket. `last_week` is the last scored week, and `complete` is true when Sleeper ended the season."""
    year: int
    league_name: str
    complete: bool
    settings: LeagueSettings
    raw: RawSeason
    history: History
    teams: dict[int, Team]
    seeds: dict[int, int]
    brackets: Brackets

    @property
    def last_week(self) -> int:
        return self.history.week

    @property
    def last_regular_week(self) -> int:
        return min(self.settings.last_regular_week, self.last_week)

    @property
    def names(self) -> dict[int, str]:
        return {rid: team.team for rid, team in self.teams.items()}

    def regular_weeks(self) -> range:
        return range(1, self.last_regular_week + 1)

    def weeks(self) -> range:
        return range(1, self.last_week + 1)

    def points(self, week: int, player_id: str) -> float:
        """The points of a player in a week in the league scoring: his roster points, else his stat line."""
        past = self.history.weeks.get(week)
        return (player_points(past, player_id) or 0.0) if past is not None else 0.0


def _teams(raw: RawSeason) -> dict[int, Team]:
    users = {user.user_id: user for user in raw.users}
    return {roster.roster_id: Team(roster_id=roster.roster_id, team=team_name(users[roster.owner_id]),
                                   manager=users[roster.owner_id].display_name)
            for roster in raw.rosters if roster.owner_id in users}


def season_of(raw: RawSeason) -> Season:
    """The season of the raw data. The seeds follow the standings of the regular season, as Sleeper seeds them."""
    settings = league_settings(raw.league)
    points_key = settings.points_key
    weeks = {number: parse_past_week(week, number, points_key) for number, week in sorted(raw.weeks.items())}
    last_week = max(weeks)
    last_regular = min(settings.last_regular_week, last_week)
    regular = History(week=last_regular, weeks={n: w for n, w in weeks.items() if n <= last_regular})
    seeds = {rid: place for place, rid in enumerate(
        standings_order(season_records(regular, last_regular, median_game=settings.median_game)), start=1)}
    scores = {n: weeks[n].scores for n in weeks if n > settings.last_regular_week}
    first = settings.last_regular_week + 1
    brackets = Brackets(
        winners=bracket_rounds(parse_bracket(raw.winners_bracket), "winners", seeds=seeds, scores=scores,
                               first_week=first, reseed=settings.reseed),
        losers=bracket_rounds(parse_bracket(raw.losers_bracket), "losers", seeds=seeds, scores=scores,
                              first_week=first, reseed=settings.reseed))
    for number in range(first, last_week + 1):
        weeks[number] = weeks[number].model_copy(update={"pairs": sorted(
            (min(g.t1, g.t2), max(g.t1, g.t2)) for g in brackets.games(number) if g.t1 is not None and g.t2 is not None)})
    return Season(year=int(raw.league.season), league_name=raw.league.name, complete=raw.league.status == "complete",
                  settings=settings, raw=raw, history=History(week=last_week, weeks=weeks), teams=_teams(raw),
                  seeds=seeds, brackets=brackets)
