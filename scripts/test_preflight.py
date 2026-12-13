"""
Tests scripts/preflight.py from its command line on a temp tracker (AT-35, AT-36).
Each run has a PATH that holds only a link to `git`, and a QUEUE_TD_BIN with no `td`.
So the `gh` gap and each failed `td` call are real on each machine, wherever it installs `gh`.
The test that runs git sits in scripts/slow/test_preflight_git.py.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

PREFLIGHT = Path(__file__).resolve().parent / "preflight.py"
MAIN_RUNS = PREFLIGHT.parent / "fixtures" / "main_run"


class PreflightTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())
        self.no_td = tempfile.mkdtemp()
        self.only_git = tempfile.mkdtemp()
        os.symlink(shutil.which("git"), Path(self.only_git) / "git")
        self.feature = self.root / ".scratch" / "demo"
        self.feature.mkdir(parents=True)

    def run_preflight(self, *args: str) -> tuple[int, str]:
        env = {"PATH": self.only_git, "QUEUE_TD_BIN": self.no_td, "HOME": self.no_td}
        run = subprocess.run([sys.executable, str(PREFLIGHT), *args, "--root", str(self.root)],
                             capture_output=True, text=True, env=env, timeout=10)
        return run.returncode, run.stdout + run.stderr

    def test_build_names_the_missing_plan_file_and_its_skill(self):
        code, out = self.run_preflight("build", "demo")
        self.assertEqual(code, 1, out)
        self.assertIn("preflight/file: .scratch/demo/PLAN.md is missing. Stop. Fix: run 4ag:plan demo first.",
                      out.splitlines())
        self.assertLess(out.index("Merge sweep:"), out.index("preflight/file"))
    def test_a_skill_with_files_needs_the_slug_and_a_skill_that_calls_github_needs_gh(self):
        code, out = self.run_preflight("build")
        self.assertEqual(code, 1, out)
        self.assertIn("preflight/slug", out)
        self.assertIn("preflight/gh: gh is not on the PATH. Stop. Fix: install gh, then run gh auth login.", out)
        self.assertIn("2 gaps.", out)

    def test_the_merge_sweep_runs_first_and_a_failed_td_call_stops_nothing(self):
        code, out = self.run_preflight("plan", "demo", "--dry-run")
        self.assertEqual(code, 0, out)
        lines = out.splitlines()
        self.assertEqual(lines[0], "Merge sweep: python3 scripts/queue.py sweep --dry-run")
        self.assertRegex(out, r"warning: the queue sweep of each open Merge PR task failed: NO_TD")
        self.assertEqual(lines[-1], "0 gaps.")
        self.assertIn("warning: the check of the last run of Check on main failed", out)

    def test_a_red_main_stops_a_skill_and_offers_a_fix_run(self):
        code, out = self.run_preflight("plan", "--main-run", str(MAIN_RUNS / "red.json"))
        self.assertEqual(code, 1, out)
        self.assertIn("Job log: gh run view 48464378403 --log-failed", out)
        self.assertIn("preflight/red-main: main is red. Stop before the first step. "
                      "Fix: offer Brian a 4ag:fix run that starts from the job log above.", out)
        self.assertEqual(out.splitlines()[-1], "1 gap.")

    def test_a_red_main_only_warns_in_fix_so_its_run_can_fix_main(self):
        code, out = self.run_preflight("fix", "--main-run", str(MAIN_RUNS / "red.json"))
        self.assertIn("main is red: run 48464378403", out)
        self.assertIn("warning: main is red. 4ag:fix goes on, so its run can fix main.", out)
        self.assertNotIn("preflight/red-main", out)

    def test_a_green_main_goes_on(self):
        code, out = self.run_preflight("plan", "--main-run", str(MAIN_RUNS / "green.json"))
        self.assertEqual(code, 0, out)
        self.assertIn("main is green: run 48461878640", out)

    def test_a_job_that_launchctl_cannot_find_gives_a_warning_and_stops_nothing(self):
        code, out = self.run_preflight("plan", "--main-run", str(MAIN_RUNS / "green.json"))
        self.assertEqual(code, 0, out)
        self.assertIn("warning: the upkeep job is not loaded. It stops nothing. "
                      "Fix: run node scripts/upkeep.mjs install in the main checkout.", out.splitlines())



if __name__ == "__main__":
    unittest.main()
