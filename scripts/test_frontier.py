"""
Tests scripts/frontier.py: the next tickets of a feature and the next decision ticket of a map. Each case writes the
header lines of real tickets in a temp tracker and runs the script in this process.
"""
import contextlib
import io
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frontier  # noqa: E402

# The Blocked by and Status lines of the tickets of fast-loop at commit e3d46541.
FAST_LOOP = {
    "01-one-select-rule": ("none", "ready-for-agent"),
    "02-site-paths": ("01.", "ready-for-agent"),
    "03-hook-select": ("02.", "ready-for-agent"),
    "04-sparse-ci": ("none", "ready-for-agent"),
    "05-diff-run": ("02, 04.", "ready-for-agent"),
    "06-python-shards": ("none", "ready-for-agent"),
    "07-browser-shards": ("none", "ready-for-agent"),
    "08-next-builds": ("none", "ready-for-agent"),
    "09-deploy-beside": ("04.", "ready-for-agent"),
    "10-red-main-stop": ("none", "ready-for-agent"),
    "11-heavy-run-lock": ("none", "ready-for-agent"),
    "12-light-runs": ("11.", "ready-for-agent"),
    "13-sparse-worktrees": ("none", "ready-for-agent"),
    "14-records": ("05, 09, 10, 11.", "ready-for-agent"),
    "15-ceilings": ("03, 05, 06, 07, 08, 09.", "ready-for-agent"),
}

# The Kind, Blocked by, and Status lines of the decision tickets of agent-text-checks at commit da0d2332.
DECISIONS = {
    "01-grill-destination": ("grill", "none", "done"),
    "02-prototype-quick-judge-reply": ("prototype", "none", "open"),
    "03-grill-main-commit-guard": ("grill", "none", "open"),
    "04-grill-where-each-rule-test-runs": ("grill", "none", "open"),
    "05-grill-order-with-fast-loop": ("grill", "none", "open"),
    "06-grill-final-candidate-list": ("grill", "02, 03, 04", "open"),
    "07-spec-adr-for-step-scripts": ("spec", "06", "open"),
    "08-spec-both-harnesses": ("spec", "06", "open"),
    "09-spec-byte-count-record": ("spec", "06", "open"),
}


class FrontierTest(unittest.TestCase):
    def setUp(self) -> None:
        self.cwd = os.getcwd()
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        os.chdir(self.root)

    def tearDown(self) -> None:
        os.chdir(self.cwd)
        self.tmp.cleanup()

    def ticket(self, name: str, blocked: str, status: str) -> None:
        path = self.root / ".scratch/demo/issues" / f"{name}.md"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f"# {name}\n\n**App:** both\n\n**Blocked by:** {blocked}\n\n**Status:** {status}\n\n- [ ] A box.\n")

    def decision(self, name: str, kind: str, blocked: str, status: str) -> None:
        path = self.root / ".scratch/demo/decisions" / f"{name}.md"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f"# {name}\n\n**Kind:** {kind}\n\n**Blocked by:** {blocked}\n\n**Status:** {status}\n")

    def run_script(self, *args: str) -> list[str]:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = frontier.main(list(args))
        self.assertEqual(code, 0, out.getvalue())
        return [Path(line).name for line in out.getvalue().splitlines()]

    def test_names_each_open_ticket_whose_blockers_are_done_for_fast_loop(self) -> None:
        for name, (blocked, status) in FAST_LOOP.items():
            self.ticket(name, blocked, status)
        names = self.run_script("demo")
        self.assertEqual([n[:2] for n in names], ["01", "04", "06", "07", "08", "10", "11", "13"])

    def test_an_in_review_blocker_clears_and_a_shut_ticket_stays_out(self) -> None:
        self.ticket("01-a", "none", "in-review")
        self.ticket("02-b", "01", "ready-for-agent")
        self.ticket("03-c", "none", "blocked")
        self.ticket("04-d", "03", "ready-for-agent")
        self.ticket("05-e", "none", "done")
        self.ticket("06-f", "09", "ready-for-agent")
        self.assertEqual(self.run_script("demo"), ["02-b.md"])

    def test_names_the_next_decision_ticket_of_the_map(self) -> None:
        for name, (kind, blocked, status) in DECISIONS.items():
            self.decision(name, kind, blocked, status)
        self.assertEqual(self.run_script("demo", "--decisions"), ["02-prototype-quick-judge-reply.md"])

    def test_a_spec_ticket_comes_after_each_other_ready_ticket(self) -> None:
        self.decision("01-spec-record", "spec", "none", "open")
        self.decision("02-grill-question", "grill", "none", "open")
        self.assertEqual(self.run_script("demo", "--decisions"), ["02-grill-question.md"])
        self.decision("02-grill-question", "grill", "none", "done")
        self.assertEqual(self.run_script("demo", "--decisions"), ["01-spec-record.md"])

    def test_prints_nothing_when_no_ticket_is_ready(self) -> None:
        self.ticket("01-a", "none", "in-review")
        self.decision("01-grill-question", "grill", "none", "done")
        self.assertEqual(self.run_script("demo"), [])
        self.assertEqual(self.run_script("demo", "--decisions"), [])


if __name__ == "__main__":
    unittest.main()
