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

    def test_implement_names_the_missing_acceptance_file_and_its_skill(self):
        (self.feature / "PRD.md").write_text("# Demo\n")
        (self.feature / "issues").mkdir()
        (self.feature / "issues" / "01-a.md").write_text("# 01\n")
        code, out = self.run_preflight("implement", "demo")
        self.assertEqual(code, 1, out)
        self.assertIn("preflight/file: .scratch/demo/ACCEPTANCE.md is missing. Stop. Fix: run 4ag:to-acceptance demo first.",
                      out.splitlines())
        self.assertEqual(len([line for line in out.splitlines() if "ACCEPTANCE.md" in line]), 1, out)
        self.assertLess(out.index("Merge sweep:"), out.index("preflight/file"))

    def test_a_skill_with_files_needs_the_slug_and_a_skill_that_calls_github_needs_gh(self):
        code, out = self.run_preflight("implement")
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



if __name__ == "__main__":
    unittest.main()
