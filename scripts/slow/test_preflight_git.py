"""
Tests scripts/preflight.py on a temp tracker in a git repo (AT-35). The test runs git, so it sits in scripts/slow/.
See ADR 0040.
"""
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from git_env import clean_env  # noqa: E402
from test_preflight import make_tracker, run_preflight  # noqa: E402


class PreflightOnGitTest(unittest.TestCase):
    run_preflight = run_preflight

    def setUp(self):
        make_tracker(self)

    def git(self, *args: str) -> None:
        subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *args], cwd=self.root, check=True,
                       capture_output=True, env=clean_env())

    def test_a_plan_file_on_the_branch_of_the_feature_counts(self):
        (self.feature / "PLAN.md").write_text("# Demo\n")
        self.git("init", "-q", "-b", "demo")
        self.git("add", ".")
        self.git("commit", "-q", "-m", "plan")
        self.git("switch", "-q", "-c", "other")
        self.git("rm", "-q", "-r", ".scratch")
        self.git("commit", "-q", "-m", "drop")
        code, out = self.run_preflight("build", "demo")
        self.assertNotIn("preflight/file", out)
        self.assertIn("preflight/gh", out)


if __name__ == "__main__":
    unittest.main()
