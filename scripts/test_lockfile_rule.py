"""
Tests the lock file rule of scripts/lockfile_rule.py on real git repos in a temp folder, and on the repo itself.
"""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from lockfile_rule import offenses

ROOT = Path(__file__).resolve().parent.parent
RULE_SCRIPT = ROOT / "scripts" / "lockfile_rule.py"
CLEAN_ENV = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}


class TheLockFileRule(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.repo = Path(self.tmp.name)
        subprocess.run(["git", "init", "-q"], cwd=self.repo, check=True, env=CLEAN_ENV)

    def track(self, *paths: str) -> None:
        for path in paths:
            file = self.repo / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text("x\n")
        subprocess.run(["git", "add", *paths], cwd=self.repo, check=True, env=CLEAN_ENV)

    def run_rule(self, root: Path) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, "-B", str(RULE_SCRIPT), str(root)], capture_output=True, text=True, env=CLEAN_ENV,
        )

    def test_the_two_root_lock_files_pass(self):
        self.track("uv.lock", "pnpm-lock.yaml")
        self.assertEqual(offenses(self.repo), [])

    def test_a_second_lock_file_is_an_offense_with_the_rule_and_the_fix(self):
        self.track("uv.lock", "pnpm-lock.yaml", "apps/site/pnpm-lock.yaml")
        result = self.run_rule(self.repo)
        self.assertEqual(result.returncode, 1)
        self.assertIn("1 offense.", result.stdout)
        self.assertIn("apps/site/pnpm-lock.yaml:1  lockfile/second", result.stdout)
        self.assertIn("Rule:", result.stdout)
        self.assertIn("Fix:", result.stdout)

    def test_a_lock_file_of_another_tool_is_an_offense(self):
        self.track("uv.lock", "pnpm-lock.yaml", "apps/site/bun.lock", "package-lock.json")
        self.assertEqual(len(offenses(self.repo)), 2)

    def test_an_untracked_lock_file_does_not_count(self):
        self.track("uv.lock", "pnpm-lock.yaml")
        (self.repo / "apps").mkdir()
        (self.repo / "apps" / "uv.lock").write_text("x\n")
        self.assertEqual(offenses(self.repo), [])

    def test_the_repo_passes(self):
        found = offenses(ROOT)
        self.assertEqual(found, [], "\n" + "\n".join(found))


if __name__ == "__main__":
    unittest.main()
