"""
Tests that PYTEST_SHARD splits the API tests, as it splits the pipeline tests. CI runs the API tests in 3 shard jobs.
"""
import os
import subprocess
import sys
from pathlib import Path

API = Path(__file__).resolve().parents[1]


def collected(shard: str | None) -> set[str]:
    env = {key: value for key, value in os.environ.items() if key != "PYTEST_SHARD"}
    if shard is not None:
        env["PYTEST_SHARD"] = shard
    command = [sys.executable, "-m", "pytest", "--collect-only", "-q", "-p", "no:xdist", "tests/test_caps.py"]
    output = subprocess.run(command, cwd=API, env=env, capture_output=True, text=True, check=True).stdout
    return {line for line in output.splitlines() if "::" in line}


def test_the_three_shards_split_the_tests_with_no_overlap_and_no_gap():
    whole, shards = collected(None), [collected(f"{shard}/3") for shard in (1, 2, 3)]
    assert len(whole) >= 3
    assert all(shards)
    assert sum(len(shard) for shard in shards) == len(whole)
    assert set().union(*shards) == whole
