"""
The time of a fresh mutation run of the grade code. The marker "mutation" keeps the test out of the default run, as the run
takes seconds to minutes. Run it with "uv run --exact --package cpc-managers pytest -m mutation". JOBS=<n> in the env limits
the child processes of mutmut.
"""
import shutil
import subprocess
import time
from pathlib import Path

import pytest

PACKAGE = Path(__file__).resolve().parents[1]
LIMIT_SECONDS = 300


@pytest.mark.mutation
def test_a_fresh_mutation_run_ends_inside_the_limit():
    shutil.rmtree(PACKAGE / "mutants", ignore_errors=True)
    start = time.monotonic()
    subprocess.run(["make", "mutation"], cwd=PACKAGE, check=True, capture_output=True)
    assert time.monotonic() - start < LIMIT_SECONDS
