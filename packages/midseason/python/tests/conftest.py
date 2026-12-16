"""
Shared pytest setup for the midseason package tests. The rule modules come from the pipeline tests.
The rule modules use only the standard library, so they import here with no pipeline code.
"""
import sys
from pathlib import Path

PIPELINE_TESTS = Path(__file__).resolve().parents[4] / "apps" / "pipeline" / "tests"
sys.path.insert(0, str(PIPELINE_TESTS))
