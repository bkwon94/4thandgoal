"""
Tests scripts/preflight.py on a temp tracker (AT-35, AT-36): two runs of its command line, and its pure parts in process.
Each run has a PATH that holds only a link to `git`, and a QUEUE_TD_BIN with no `td`.
So the `gh` gap, the missing `launchctl`, and each failed `td` call are real on each machine, wherever it installs `gh`.
The test that runs git sits in scripts/slow/test_preflight_git.py.
"""
import contextlib
import io
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import preflight

PREFLIGHT = Path(__file__).resolve().parent / "preflight.py"
MAIN_RUNS = PREFLIGHT.parent / "fixtures" / "main_run"
RED_MAIN_GAP = ("preflight/red-main: main is red. Stop before the first step. "
                "Fix: offer Brian a 4ag:fix run that starts from the job log above.")


def make_tracker(test) -> None:
    test.root = Path(tempfile.mkdtemp())
    test.no_td = tempfile.mkdtemp()
    test.only_git = tempfile.mkdtemp()
    os.symlink(shutil.which("git"), Path(test.only_git) / "git")
    test.feature = test.root / ".scratch" / "demo"
    test.feature.mkdir(parents=True)


def run_preflight(test, *args: str) -> tuple[int, str]:
    env = {"PATH": test.only_git, "QUEUE_TD_BIN": test.no_td, "HOME": test.no_td}
    run = subprocess.run([sys.executable, str(PREFLIGHT), *args, "--root", str(test.root)],
                         capture_output=True, text=True, env=env, timeout=10)
    return run.returncode, run.stdout + run.stderr


def red_main_gaps(skill: str, fixture: str) -> tuple[list[str], str]:
    printed = io.StringIO()
    with contextlib.redirect_stdout(printed):
        gaps = preflight.red_main_gaps(Path.cwd(), skill, str(MAIN_RUNS / fixture))
    return gaps, printed.getvalue()


class PreflightTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        make_tracker(cls)
        cls.build_code, cls.build = run_preflight(cls, "build", "demo", "--main-run", str(MAIN_RUNS / "red.json"))
        cls.plan_code, cls.plan = run_preflight(cls, "plan", "demo", "--dry-run")

    def test_build_names_the_missing_plan_file_and_its_skill(self):
        self.assertEqual(self.build_code, 1, self.build)
        self.assertIn("preflight/file: .scratch/demo/PLAN.md is missing. Stop. Fix: run 4ag:plan demo first.",
                      self.build.splitlines())
        self.assertLess(self.build.index("Merge sweep:"), self.build.index("preflight/file"))

    def test_a_skill_with_files_needs_the_slug_and_a_skill_that_calls_github_needs_gh(self):
        self.assertIn("preflight/slug", "\n".join(preflight.file_gaps(self.root, None, preflight.SKILLS["build"], "build")))
        self.assertIn("preflight/gh: gh is not on the PATH. Stop. Fix: install gh, then run gh auth login.", self.build)
        self.assertEqual(self.build.splitlines()[-1], "3 gaps.")

    def test_the_merge_sweep_runs_first_and_a_failed_td_call_stops_nothing(self):
        self.assertEqual(self.plan_code, 0, self.plan)
        lines = self.plan.splitlines()
        self.assertEqual(lines[0], "Merge sweep: python3 scripts/queue.py sweep --dry-run")
        self.assertRegex(self.plan, r"warning: the queue sweep of each open Merge PR task failed: NO_TD")
        self.assertEqual(lines[-1], "0 gaps.")
        self.assertIn("warning: the check of the last run of Check on main failed", self.plan)

    def test_a_red_main_stops_a_skill_and_offers_a_fix_run(self):
        self.assertIn("Job log: gh run view 48464378403 --log-failed", self.build)
        self.assertIn(RED_MAIN_GAP, self.build.splitlines())
        gaps, printed = red_main_gaps("plan", "red.json")
        self.assertEqual(gaps, [RED_MAIN_GAP])
        self.assertIn("Job log: gh run view 48464378403 --log-failed", printed)

    def test_a_red_main_only_warns_in_fix_so_its_run_can_fix_main(self):
        gaps, printed = red_main_gaps("fix", "red.json")
        self.assertEqual(gaps, [])
        self.assertIn("main is red: run 48464378403", printed)
        self.assertIn("warning: main is red. 4ag:fix goes on, so its run can fix main.", printed)

    def test_a_green_main_goes_on(self):
        gaps, printed = red_main_gaps("plan", "green.json")
        self.assertEqual(gaps, [])
        self.assertIn("main is green: run 48461878640", printed)

    def test_a_job_that_launchctl_cannot_find_gives_a_warning_and_stops_nothing(self):
        self.assertEqual(self.plan_code, 0, self.plan)
        self.assertIn("warning: the upkeep job is not loaded. It stops nothing. "
                      "Fix: run node scripts/upkeep.mjs install in the main checkout.", self.plan.splitlines())

    def test_the_tally_names_one_gap_and_more_gaps(self):
        self.assertEqual(preflight.tally([]), "0 gaps.")
        self.assertEqual(preflight.tally([RED_MAIN_GAP]), "1 gap.")
        self.assertEqual(preflight.tally([RED_MAIN_GAP, RED_MAIN_GAP]), "2 gaps.")


if __name__ == "__main__":
    unittest.main()
