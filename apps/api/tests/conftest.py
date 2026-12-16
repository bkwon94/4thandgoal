"""
Shared pytest fixtures for the API tests. They come from the pipeline tests, with the recorded week 6 data.
The API serves the same league data as the pipeline, so its tests read the same fixture files.
"""
import importlib.util
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from cornerstone_api import trades_closed

PIPELINE_TESTS = Path(__file__).resolve().parents[2] / "pipeline" / "tests"
sys.path.insert(0, str(PIPELINE_TESTS))

# WARNING: pytest already loads this file as module conftest; load the pipeline conftest under another name, or the two modules clash.
_spec = importlib.util.spec_from_file_location("pipeline_conftest", PIPELINE_TESTS / "conftest.py")
assert _spec is not None and _spec.loader is not None
_pipeline = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_pipeline)

chart_week6 = _pipeline.chart_week6
chart_week9 = _pipeline.chart_week9
pacer_clock = _pipeline.pacer_clock
fixture_history_root = _pipeline.fixture_history_root
fixture_nflverse_dir = _pipeline.fixture_nflverse_dir
fixture_raw_dir = _pipeline.fixture_raw_dir
strip_trend_numbers = _pipeline.strip_trend_numbers
pytest_configure = _pipeline.pytest_configure
pytest_collection_modifyitems = _pipeline.pytest_collection_modifyitems


BEFORE_THE_LOCK = datetime(2026, 10, 19, 12, 0, tzinfo=ZoneInfo("America/New_York"))


@pytest.fixture(autouse=True)
def clock_before_the_lock(monkeypatch):
    monkeypatch.setattr(trades_closed, "wall_clock", lambda: BEFORE_THE_LOCK)
