"""
Shared pytest setup for the wrapped package tests: the saved Sleeper sample of the finished cpc 2025 season, and the rule
modules of the pipeline tests, which use only the standard library.
"""
import sys
from pathlib import Path

import pytest

from league.provider.raw import RawSeason
from wrapped.season import Season, season_of

PIPELINE_TESTS = Path(__file__).resolve().parents[4] / "apps" / "pipeline" / "tests"
sys.path.insert(0, str(PIPELINE_TESTS))
SAMPLE = Path(__file__).resolve().parent / "fixtures" / "cpc-2025.json"


@pytest.fixture(scope="session")
def sample() -> RawSeason:
    return RawSeason.model_validate_json(SAMPLE.read_text(encoding="utf-8"))


@pytest.fixture(scope="session")
def season(sample: RawSeason) -> Season:
    return season_of(sample)
