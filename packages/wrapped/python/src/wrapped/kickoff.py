"""
The kickoff of each NFL game of a season, from the nflverse schedule games.csv, read live at build time. Sleeper gives
only the date of a game, so the collapse of a bad break reads the kickoff from here.
"""
from datetime import datetime
from pathlib import Path

from league.nflverse import SCHEDULES_URL, cache_path, download, read_kickoffs

Kickoffs = dict[int, dict[str, datetime]]
NFL_REGULAR_WEEKS = 18


class NoSchedule(RuntimeError):
    """The nflverse schedule could not be read, and no saved copy exists."""


def season_kickoffs(schedule: Path, season: int) -> Kickoffs:
    """The kickoff of each regular-season game of `season` by week and Sleeper team code, in Eastern time."""
    return {week: kickoffs for week in range(1, NFL_REGULAR_WEEKS + 1)
            if (kickoffs := read_kickoffs(schedule, season, week))}


def fetch_kickoffs(cache_dir: Path, season: int) -> Kickoffs:
    """The kickoffs of `season` from the schedule of nflverse. The download is fresh when its copy is a day old."""
    path = download(SCHEDULES_URL, cache_path(cache_dir, SCHEDULES_URL, season))
    if path is None:
        raise NoSchedule(f"The nflverse schedule {SCHEDULES_URL} could not be read, so no kickoff is known.")
    return season_kickoffs(path, season)
