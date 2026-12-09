"""
The shared fixture of the tracker Rule tests. Each case starts from one clean feature in the new shape and breaks one rule.
"""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GIT_ENV = {key: value for key, value in os.environ.items() if key not in {"GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"}}

MAP = """# Odds: map

App: both.
Spec branch: `odds`.

## DESTINATION

One spec.

## DECISIONS SO FAR

- The draw is level. `decisions/01-grill-the-draw.md`.

## NOT YET SPECIFIED

None.

## OUT OF SCOPE

None.
"""

DECISION = """# 01: How does the draw work?

Map: `.scratch/odds/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

The draw.

## Decision

Brian decided on 2026-12-08: the draw is level.
"""

PRD = """# Odds

Status: ready-for-agent
Date: 2026-12-08
Apps: both.
Spec branch: `odds`.
Source: the map.
Tickets: 01 to 02, in `issues/`.
"""

ACCEPTANCE = """# Odds: acceptance tests

## Tests

AT-1: The draw is level
Then: it is level.

AT-2: The spread holds
Then: it holds.

AT-3: Retired. The old odds
"""


def ticket(number: str, tests: str, blocked_by: str = "none", status: str = "ready-for-agent") -> str:
    return (f"# {number}: A ticket\n\nSpec: `.scratch/odds/PRD.md`. Acceptance tests {tests}.\n\n**App:** both\n\n"
            f"**What to build:** a thing.\n\n**Blocked by:** {blocked_by}\n\n**Status:** {status}\n\n- [ ] A box.\n")


STATE = "| Feature | App | Next ticket | Blocked by | Hold |\n| --- | --- | --- | --- | --- |\n"



class TrackerCase:
    """A mixin for a unittest.TestCase. A subclass sets rule to the module of its Rule test, and script to the file name of its command."""
    rule = None
    script = ""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.files = {
            ".scratch/odds/MAP.md": MAP,
            ".scratch/odds/decisions/01-grill-the-draw.md": DECISION,
            ".scratch/odds/PRD.md": PRD,
            ".scratch/odds/ACCEPTANCE.md": ACCEPTANCE,
            ".scratch/odds/issues/01-the-draw.md": ticket("01", "AT-1"),
            ".scratch/odds/issues/02-the-spread.md": ticket("02", "AT-2", blocked_by="01"),
            "docs/agents/state.md": STATE + "| `odds` | both | 01 The draw | none | |\n",
        }

    def report(self) -> str:
        return "\n".join(str(offense) for offense in type(self).rule.offenses(self.files))

    def assert_one_offense(self, *parts: str) -> str:
        out = self.report()
        self.assertEqual(out.count("Rule:"), 1, out)
        for part in parts:
            self.assertIn(part, out)
        return out

    def run_command(self) -> subprocess.CompletedProcess:
        root = Path(self.tmp.name)
        for path, text in self.files.items():
            (root / path).parent.mkdir(parents=True, exist_ok=True)
            (root / path).write_text(text)
        subprocess.run(["git", "init", "--quiet"], cwd=root, check=True, env=GIT_ENV)
        subprocess.run(["git", "add", "."], cwd=root, check=True, env=GIT_ENV)
        return subprocess.run([sys.executable, "-B", str(ROOT / "scripts" / self.script), str(root)],
                              capture_output=True, text=True, env=GIT_ENV)

    def test_a_clean_feature_passes(self):
        self.assertEqual(self.report(), "")

    def test_the_tracked_files_of_this_repo_pass(self):
        import tracker_files
        found = type(self).rule.offenses(tracker_files.tracked(ROOT))
        self.assertEqual(found, [], "\n" + "\n".join(map(str, found)))
