"""
Read the rows of an nflverse CSV file and parse its values, with the team code map between nflverse and Sleeper.
The nflverse module and the nflverse_usage module both use these helpers.
"""
import csv
import gzip
from pathlib import Path


def _rows(path: Path):
    opener = gzip.open if path.suffix == ".gz" else open
    with opener(path, "rt", encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


def _number(text: str) -> float:
    return 0.0 if text in ("", "NA") else float(text)


NFLVERSE_TEAM = {"LAR": "LA"}


SLEEPER_TEAM = {nflverse: sleeper for sleeper, nflverse in NFLVERSE_TEAM.items()}


def _sleeper_team(code: str) -> str:
    return SLEEPER_TEAM.get(code, code)


def _yardline(text: str) -> float | None:
    return None if text in ("", "NA") else float(text)
