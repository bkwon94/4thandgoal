"""
Tests the dry run of the Makefile of the pipeline. A target names no season by default, so a new season needs no edit.
"""
import subprocess
from pathlib import Path

PIPELINE = Path(__file__).resolve().parents[1]


def _dry_run(*args: str) -> str:
    run = subprocess.run(["make", "-n", "-C", str(PIPELINE), *args], capture_output=True, text=True, check=True)
    return run.stdout


def test_a_target_with_no_season_passes_no_season_flag():
    out = _dry_run("facts", "CLIENT=cpc", "WEEK=13")
    assert "cornerstone facts --client cpc --week 13" in out
    assert "--season" not in out


def test_a_target_with_a_season_passes_it():
    assert "cornerstone facts --client cpc --season 2026 --week 13" in _dry_run("facts", "CLIENT=cpc", "WEEK=13",
                                                                                   "SEASON=2026")


def test_the_sim_fixtures_target_names_no_season():
    out = _dry_run("sim-fixtures")
    assert "cornerstone sim-fixtures --client cpc --out" in out
    assert "--season" not in out
