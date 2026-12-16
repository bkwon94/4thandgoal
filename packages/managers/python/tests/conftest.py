"""
Shared pytest setup for the managers package tests: the week 6 fixtures and the rule modules of the pipeline tests.
The rule modules use only the standard library, so they import here with no pipeline code. The root is the nearest
folder above this file that holds the pipeline tests, so the copy of the tests under mutants/ finds them too.
"""
import sys
from pathlib import Path

import pytest

PIPELINE_TESTS = next(folder / "apps" / "pipeline" / "tests" for folder in Path(__file__).resolve().parents
                      if (folder / "apps" / "pipeline" / "tests").is_dir())
sys.path.insert(0, str(PIPELINE_TESTS))


@pytest.fixture(scope="session")
def fixture_raw_dir() -> Path:
    return PIPELINE_TESTS / "fixtures" / "2026" / "week-06" / "raw"


@pytest.fixture(scope="session")
def fixture_history_root() -> Path:
    return PIPELINE_TESTS / "fixtures" / "2026" / "history"
