"""
The data snapshot the trade analyzer grades a proposed trade from, and the builder that loads it.
The builder reads saved raw Sleeper data, the saved history, trade values, and the returns file, with no network.
"""
import json
import logging
from collections.abc import Callable, Iterable
from datetime import datetime, timedelta
from decimal import Decimal
from itertools import pairwise
from pathlib import Path

from pydantic import BaseModel, PrivateAttr

from league.chart import chart_values_before
from league.client import Client
from league.history import load_saved_weeks, snap_share, target_share
from league.models import ChartValues, ExpectedPoints, History, Standing, Team, UsageShare, week_lines
from league.nflverse import TeamSchedule, gsis_id
from league.nflverse_team_stats import TeamOffense
from league.parse import parse_past_week, parse_week, player_name
from league.paths import returns_path
from league.points_allowed import PositionAllowed
from league.provider.raw import RawStatLine, RawWeek
from league.provider.sleeper import load_raw, read_fetch_time
from league.ranks import RANKED_POSITIONS, RankMeasure, in_pool, lineup_value, rank_table
from league.slow_sources import SlowSources
from league.standings_table import standings
from league.tunables import IN_PROGRESS_MINUTES

logger = logging.getLogger(__name__)

SLOW_SOURCES = ("schedules", "depth_charts", "id_map", "points_allowed", "injuries", "expected_points", "player_weeks")


class SnapshotPlayer(BaseModel):
    """What the analyzer shows of a rostered player or a free agent: the name, the position, and the NFL team."""

    player_id: str
    name: str
    position: str
    nfl_team: str | None
    injury_status: str | None = None


class KnownGames(BaseModel):
    """The week N games that the player stats read, as the as-of stamp counts them. GLOSSARY.md, "Known games"."""

    week: int
    games: int
    in_progress: int = 0
    pending: dict[str, int] = {}


class AsOf(BaseModel):
    """The stamps that say how fresh the snapshot is. The result shows them to the manager."""

    chart_week: int | None
    stats_through: int
    completed_through: int
    rosters_fetched: datetime | None
    known_games: KnownGames | None = None
    graded_at: datetime | None = None


class Snapshot(BaseModel):
    """Everything the grade reads. A slow source that is not loaded is None and is named in missing."""

    client: Client
    season: int
    week: int
    rosters: dict[int, list[str]]
    teams: dict[int, Team]
    standings: list[Standing]
    roster_positions: list[str]
    players: dict[str, SnapshotPlayer]
    chart: ChartValues | None
    sleeper_left: bool = False
    chart_before: ChartValues | None = None
    stats: History
    as_of: AsOf
    injuries: dict[str, dict[int, str]] | None = None
    practice: dict[str, dict[int, str]] | None = None
    schedules: dict[str, TeamSchedule] | None = None
    depth_charts: dict[str, dict[str, list[str]]] | None = None
    depth_chart_dt: datetime | None = None
    ahead_on_chart: dict[str, SnapshotPlayer] = {}
    id_map: dict[str, str] | None = None
    points_allowed: dict[str, dict[str, PositionAllowed]] | None = None
    expected: ExpectedPoints | None = None
    wopr: dict[str, dict[int, int]] | None = None
    team_stats: dict[str, TeamOffense] | None = None
    returns: dict[str, int] = {}
    out_for_season: set[str] = set()
    projections_ahead: dict[str, dict[int, float]] | None = None
    missing: list[str] = []
    stale: list[str] = []
    in_progress_teams: set[str] = set()
    free_agents: dict[str, list[SnapshotPlayer]] = {}
    rank_measure: RankMeasure = "season"
    _rank_table: dict[str, list[str]] | None = PrivateAttr(default=None)
    _position_ranks: dict[str, int] | None = PrivateAttr(default=None)
    _lineup_values: dict[str, Decimal] = PrivateAttr(default_factory=dict)
    _usage_shares: dict[str, tuple[UsageShare | None, UsageShare | None]] = PrivateAttr(default_factory=dict)
    _roster_reads: dict[int, object] = PrivateAttr(default_factory=dict)

    def rank_table(self) -> dict[str, list[str]]:
        """The player ids at each of QB, RB, WR, and TE in position rank order, first to last.

        The table builds once per snapshot, so the finder's thousand trades and every reader share one ranking.
        """
        if self._rank_table is None:
            self._rank_table = rank_table(self)
            self._position_ranks = {pid: rank for players in self._rank_table.values()
                                    for rank, pid in enumerate(players, start=1)}
        return self._rank_table

    def position_rank(self, player_id: str) -> int | None:
        """The player's position rank, or None for a K, a DEF, or a player outside the rank pool."""
        self.rank_table()
        assert self._position_ranks is not None
        return self._position_ranks.get(player_id)

    def lineup_value(self, player_id: str) -> Decimal:
        """The points per game the player counts for in a best lineup, built once per player per snapshot."""
        if player_id not in self._lineup_values:
            self._lineup_values[player_id] = lineup_value(self, player_id)
        return self._lineup_values[player_id]

    def usage_shares(self, player_id: str) -> tuple[UsageShare | None, UsageShare | None]:
        """The snap share and the target share of the player through the player stat bound, built once per player."""
        if player_id not in self._usage_shares:
            through = self.as_of.stats_through
            self._usage_shares[player_id] = (snap_share(self.stats, player_id, through),
                                             target_share(self.stats, player_id, through))
        return self._usage_shares[player_id]

    def roster_read(self, roster_id: int, build: Callable[["Snapshot", list[str]], object]) -> object:
        """The read of the roster as it is now, built once per roster by `build`.

        The Measures own the read, and the Measures import this module, so the caller passes the build.
        """
        if roster_id not in self._roster_reads:
            self._roster_reads[roster_id] = build(self, self.rosters[roster_id])
        return self._roster_reads[roster_id]

    def best_free_agent(self, positions: Iterable[str]) -> tuple[SnapshotPlayer, int] | None:
        """The free agent at any of `positions` with the most lineup value, and his rank at his own position.

        A free agent with no stat line has no rank, so he is never the best. At one position, the most lineup value is
        the best position rank. The rank, then the player id, breaks a tie of lineup values.
        None when no free agent at the positions has a rank.
        """
        ranked = [(player, rank) for position in positions for player in self.free_agents.get(position, [])
                  if (rank := self.position_rank(player.player_id)) is not None]
        if not ranked:
            return None
        return min(ranked, key=lambda each: (-lineup_value(self, each[0].player_id), each[1], each[0].player_id))

    def model_copy(self, *, update: dict | None = None, deep: bool = False) -> "Snapshot":
        """A copy with no rank table and no cached reads, so a copy with new rosters, returns, or stats reads its own
        data."""
        copy = super().model_copy(update=update, deep=deep)
        copy._rank_table = None
        copy._position_ranks = None
        copy._lineup_values = {}
        copy._usage_shares = {}
        copy._roster_reads = {}
        return copy


def _games_with_a_stat_line(stats: list[RawStatLine]) -> int:
    """The count of distinct games with a stat line of a player who played. A line of an inactive player has no gp."""
    return len({row.game_id for row in stats if row.game_id and row.stats.get("gp", 0) > 0})


def _teams_in_progress(stats: list[RawStatLine], kickoffs: dict[str, datetime], now: datetime) -> dict[str, str]:
    """The game id of each NFL team with a played line whose game is in progress at `now`. GLOSSARY.md, "In progress".

    A game is in progress when `now` is past its kickoff by less than IN_PROGRESS_MINUTES.
    A team with no kickoff has a game that counts as final.
    `now` must be an aware datetime, because the kickoffs carry the Eastern time zone.
    """
    length = timedelta(minutes=IN_PROGRESS_MINUTES)
    teams = {}
    for row in stats:
        team, kickoff = row.team, kickoffs.get(row.team or "")
        if (row.game_id and row.stats.get("gp", 0) > 0 and kickoff is not None
                and kickoff <= now < kickoff + length):
            teams[team] = row.game_id
    return teams


def _pending(stats: list[RawStatLine], week: int, wopr: dict[str, dict[int, int]] | None) -> dict[str, int]:
    """The game count of each pending count of the known games, GLOSSARY.md "Pending". A count of 0 is left out.

    A game is pending for snaps when no line of a player who played has the team snap count. Sleeper posts the
    snaps of a game together, and a final line can lack the player's own snaps because Sleeper leaves out a 0.
    A game is pending for usage when no player who played in it has a WOPR row for the week. A missing file is a
    missing source, not a pending count.
    The usage count is per game, but the WOPR window is per player. A WR who played with no row keeps a window
    that ends at N-1, even when a teammate's row keeps his game out of the count.
    """
    played = [row for row in stats if row.game_id and row.stats.get("gp", 0) > 0]
    games = {row.game_id for row in played}
    with_snaps = {row.game_id for row in played if "tm_off_snp" in row.stats}
    counts = {"snaps": len(games - with_snaps)}
    if wopr is not None:
        with_usage = {row.game_id for row in played if week in wopr.get(row.player_id, {})}
        counts["usage"] = len(games - with_usage)
    return {name: count for name, count in counts.items() if count > 0}


def _snapshot_player(pid: str, entry: dict) -> SnapshotPlayer:
    return SnapshotPlayer(
        player_id=pid,
        name=player_name(pid, entry),
        position=entry.get("position") or "?",
        nfl_team=entry.get("team"),
        injury_status=entry.get("injury_status"),
    )


def _free_agents(
        entries: dict[str, dict], rosters: dict[int, list[str]], positions: tuple[str, ...],
) -> dict[str, list[SnapshotPlayer]]:
    """The free agents at each of QB, RB, WR, and TE in player id order, by the waiver pool's rule.

    The saved path and the live path both build here from the raw players file, so a Saturday grade and the Tuesday
    build read the same free agents.
    """
    rostered = {pid for pids in rosters.values() for pid in pids}
    free_agents: dict[str, list[SnapshotPlayer]] = {position: [] for position in RANKED_POSITIONS}
    for pid, entry in sorted(entries.items()):
        if entry.get("position") in free_agents and in_pool(entry, rostered, pid, positions):
            free_agents[entry["position"]].append(_snapshot_player(pid, entry))
    return free_agents


def _ahead_on_chart(entries: dict[str, dict], slow: SlowSources | None) -> dict[str, SnapshotPlayer]:
    """The player directly ahead of each player on his NFL team's depth chart at his position, by Sleeper id.

    The depth chart lists gsis_ids. The Sleeper players file and the id map join them to Sleeper ids. A player on a
    chart of a team or a position that Sleeper does not give him is not on his own chart, so he has no entry.
    Empty with no depth chart.
    """
    if slow is None or slow.depth_charts is None:
        return {}
    id_map = slow.id_map or {}
    sleeper_of_gsis = {gsis: pid for pid, gsis in sorted(id_map.items())}
    for pid in sorted(entries):
        if (gsis := gsis_id(pid, entries, id_map)) is not None:
            sleeper_of_gsis.setdefault(gsis, pid)
    ahead: dict[str, SnapshotPlayer] = {}
    for team, positions in slow.depth_charts.items():
        for position, chart in positions.items():
            for first, second in pairwise(chart):
                pid, ahead_pid = sleeper_of_gsis.get(second), sleeper_of_gsis.get(first)
                entry = entries.get(pid or "") or {}
                if (pid is not None and ahead_pid is not None and entry.get("team") == team
                        and entry.get("position") == position):
                    ahead[pid] = _snapshot_player(ahead_pid, entries.get(ahead_pid) or {})
    return ahead


SEASON_MARK = "season"


def load_returns(path: Path) -> dict[str, int] | None:
    """The return week by player id, or None when the season has no returns file.

    A player marked `season` has no return week, so he is not here. load_out_for_season reads him.
    """
    if not path.exists():
        return None
    return {pid: int(week) for pid, week in json.loads(path.read_text(encoding="utf-8")).items()
            if week != SEASON_MARK}


def load_out_for_season(path: Path) -> set[str]:
    """The player ids the returns file marks `season`, or none when the season has no returns file."""
    if not path.exists():
        return set()
    return {pid for pid, week in json.loads(path.read_text(encoding="utf-8")).items() if week == SEASON_MARK}


def _projections_by_player(raw: RawWeek, week: int, points_key: str) -> dict[str, dict[int, float]] | None:
    """The projections at `points_key` of the raw week, and the weeks ahead, by player id and week. The fetch saved
    the weeks ahead at the same key.

    It is None when the raw data has no projections ahead.
    """
    if raw.projections_ahead is None:
        return None
    by_player: dict[str, dict[int, float]] = {}
    for item in raw.projections:
        points = item.stats.get(points_key)
        if points is not None:
            by_player.setdefault(item.player_id, {})[week] = float(points)
    for entry in raw.projections_ahead:
        for pid, points in entry.projections.items():
            by_player.setdefault(pid, {})[entry.week] = float(points)
    return by_player


def saved_chart_before(client: Client, week: int, raw: RawWeek, chart: ChartValues | None) -> ChartValues | None:
    """The trade values of the newest saved chart read of the weeks before `week`, for the superstar check.

    Only a week with no chart reads them, and a client with no chart reads none. A saved week and a live fetch both
    call it, so they grade the same.
    """
    if chart is not None or client.chart is None:
        return None
    league = parse_week(raw)
    return chart_values_before(client.nfl_dir, week, week_lines(league), chart=client.chart, season=league.season)


def load_snapshot(
        raw_dir: Path, history_root: Path, chart: ChartValues | None, slow: SlowSources | None = None, *,
        client: Client, chart_before: ChartValues | None = None) -> Snapshot:
    """The snapshot of the saved week in raw_dir. It reads only files, so it never calls the network.

    Without `slow`, the slow sources stay None and all of them are named as missing.
    """
    raw = load_raw(raw_dir)
    returns_file = returns_path(client.nfl_dir, int(raw.state.season))
    return build_snapshot(raw, history_root, chart, slow, read_fetch_time(raw_dir),
                          returns=load_returns(returns_file), out_for_season=load_out_for_season(returns_file),
                          client=client, chart_before=chart_before)


def week_snapshot(raw: RawWeek, history_root: Path, week: int, *, client: Client) -> Snapshot:
    """The snapshot the weekly build of week N reads: the league after week N, as the analyzer sees it in week N + 1.

    The bye facts read the position rank and the lineup value, and neither needs a chart or a slow source.
    """
    returns_file = returns_path(client.nfl_dir, int(raw.state.season))
    snapshot = build_snapshot(raw, history_root, None, trade_week=week + 1, returns=load_returns(returns_file),
                              out_for_season=load_out_for_season(returns_file), client=client)
    return snapshot.model_copy(update={"rank_measure": "recent"})


def build_snapshot(
        raw: RawWeek, history_root: Path, chart: ChartValues | None, slow: SlowSources | None = None,
        rosters_fetched: datetime | None = None, stale: list[str] | None = None,
        trade_week: int | None = None, returns: dict[str, int] | None = None,
        now: datetime | None = None, out_for_season: set[str] | None = None, *, client: Client,
        chart_before: ChartValues | None = None) -> Snapshot:
    """The snapshot of parsed raw data. A saved week and a live fetch both build it here, so they grade the same.

    `trade_week` is the week N of the proposed trade. Without it, N is the raw week, as for a saved week.
    A saved week passes no trade week and never counts its own games. Only the live path passes one, so only a
    fetch on a game day reads the known games of week N.
    `returns` is the hand-kept return week by player id. None means the season has no returns file.
    `out_for_season` is the set of players the same file marks `season`.
    `now` is the clock of the request. With the kickoffs of the slow sources, it tells the known games in progress.
    `chart_before` is the trade values of the newest saved chart read of the weeks before. Only a week with no
    chart keeps it, because only the superstar check reads it.
    `client` is the league of the raw data. The snapshot carries it, so its readers take the league sizes from it.
    """
    stats_lines = raw.stats
    raw = raw.model_copy(update={"stats": stats_lines or []})
    week = parse_week(raw, points_key=client.settings.points_key)
    stale = list(stale or [])
    graded_now = trade_week is not None
    trade_week = week.week if trade_week is None else trade_week
    through = trade_week - 1
    weeks = load_saved_weeks(history_root, through, client.settings.points_key)
    # WARNING: Sleeper still shows week N-1 on the Tuesday after the cutoff, so this raw copy replaces the saved week N-1.
    if week.week == through:
        weeks[through] = parse_past_week(raw, through, client.settings.points_key)
    completed_through = through if through in weeks else max(weeks, default=0)
    if completed_through < through and "history" not in stale:
        stale.append("history")
    stats_through = completed_through
    known_games = None
    in_progress: dict[str, str] = {}
    if graded_now and week.week == trade_week and completed_through == through:
        if stats_lines is None:
            if "stats" not in stale:
                stale.append("stats")
        else:
            games = _games_with_a_stat_line(stats_lines)
            if now is not None and slow is not None and slow.kickoffs:
                in_progress = _teams_in_progress(stats_lines, slow.kickoffs, now)
            known_games = KnownGames(week=trade_week, games=games, in_progress=len(set(in_progress.values())),
                                     pending=_pending(stats_lines, trade_week, slow.wopr if slow else None))
            if games > 0:
                weeks[trade_week] = parse_past_week(raw, trade_week, client.settings.points_key)
                stats_through = trade_week
    history = History(week=stats_through, weeks=weeks)
    rosters = {r.roster_id: list(r.players or []) for r in raw.rosters}
    entries = raw.players
    players = {pid: _snapshot_player(pid, entries.get(pid) or {}) for pids in rosters.values() for pid in pids}
    slow_missing = list(SLOW_SOURCES) if slow is None else list(slow.missing)
    missing = ([] if chart is not None else ["chart"]) + slow_missing + ([] if returns is not None else ["returns"])
    return Snapshot(
        client=client,
        season=week.season,
        week=trade_week,
        rosters=rosters,
        teams=week.teams,
        standings=standings(week.model_copy(update={"week": completed_through}),
                            history.model_copy(update={"week": completed_through}) if completed_through else None,
                            client=client),
        roster_positions=raw.league.roster_positions,
        players=players,
        chart=chart,
        chart_before=chart_before if chart is None else None,
        stats=history,
        as_of=AsOf(
            chart_week=chart.week if chart is not None else None,
            stats_through=stats_through,
            completed_through=completed_through,
            rosters_fetched=rosters_fetched,
            known_games=known_games,
            graded_at=now,
        ),
        schedules=slow.schedules if slow else None,
        depth_charts=slow.depth_charts if slow else None,
        depth_chart_dt=slow.depth_chart_dt if slow else None,
        ahead_on_chart=_ahead_on_chart(entries, slow),
        id_map=slow.id_map if slow else None,
        points_allowed=slow.points_allowed if slow else None,
        injuries=slow.injuries if slow else None,
        practice=slow.practice if slow else None,
        expected=slow.expected if slow else None,
        wopr=slow.wopr if slow else None,
        team_stats=slow.team_stats if slow else None,
        returns=returns or {},
        out_for_season=out_for_season or set(),
        projections_ahead=_projections_by_player(raw, week.week, client.settings.points_key),
        missing=missing,
        stale=stale,
        in_progress_teams=set(in_progress),
        free_agents=_free_agents(entries, rosters, client.settings.positions),
    )
