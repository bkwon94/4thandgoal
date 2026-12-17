"""
Imports each module of the wrapped package in the env of this member only.
The env holds only league, facts, midseason, and the listed libraries, so an import of an app or another package fails.
"""
import importlib
from pathlib import Path

import pytest

SRC = Path(__file__).resolve().parent.parent / "src" / "wrapped"
MODULES = sorted(f"wrapped.{path.stem}" for path in SRC.glob("*.py") if path.stem != "__init__")


@pytest.mark.parametrize("name", MODULES)
def test_each_module_imports_with_only_league_and_midseason(name):
    assert importlib.import_module(name)
