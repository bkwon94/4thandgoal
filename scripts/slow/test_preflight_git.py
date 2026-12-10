"""
Tests scripts/preflight.py on a temp tracker in a git repo (AT-35). The test runs git, so it sits in scripts/slow/.
See ADR 0040.
"""
import os
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from test_preflight import PreflightTest  # noqa: E402


class PreflightOnGitTest(unittest.TestCase):
    setUp = PreflightTest.setUp
    run_preflight = PreflightTest.run_preflight

    def git(self, *args: str) -> None:
        # The commit hook sets GIT_DIR and GIT_INDEX_FILE, and a git call with them would write to the repo itself.
        env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *args], cwd=self.root, check=True,
                       capture_output=True, env=env)

    def test_a_spec_file_on_main_counts(self):
        (self.feature / "PRD.md").write_text("# Demo\n")
        (self.feature / "ACCEPTANCE.md").write_text("AT-1\n")
        self.git("init", "-q", "-b", "main")
        self.git("add", ".")
        self.git("commit", "-q", "-m", "spec")
        self.git("switch", "-q", "-c", "other")
        self.git("rm", "-q", "-r", ".scratch")
        self.git("commit", "-q", "-m", "drop")
        code, out = self.run_preflight("to-tickets", "demo")
        self.assertEqual(code, 0, out)
        self.assertIn("0 gaps.", out)


if __name__ == "__main__":
    unittest.main()
