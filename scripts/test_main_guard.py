"""
Tests the guard of main in scripts/main_guard.py on real git repos in a temp folder.
"""
import ast
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from main_guard import PUBLISH_FOLDER, offenses

ROOT = Path(__file__).resolve().parent.parent
GUARD = ROOT / "scripts" / "main_guard.py"
PUBLISH_RULE = ROOT / "apps" / "pipeline" / "tests" / "test_rule_publish.py"


def clean_env(**extra: str) -> dict[str, str]:
    env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
    env.update(extra)
    return env


def publish_folders() -> list[str]:
    tree = ast.parse(PUBLISH_RULE.read_text())
    for node in tree.body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], "id", "") == "ALLOWED":
            return list(ast.literal_eval(node.value))
    raise AssertionError("test_rule_publish.py holds no ALLOWED list")


class TheStagedPathsOnMain(unittest.TestCase):
    def test_a_commit_of_only_the_publish_folders_passes(self):
        self.assertEqual(offenses("main", [folder + "week-13/page.json" for folder in publish_folders()]), [])

    def test_the_guard_permits_exactly_the_three_folders_of_the_publish_rule(self):
        names = {folder.split("/")[2] for folder in publish_folders()}
        guarded = set(re.search(r"\(([^)]*)\)", PUBLISH_FOLDER.pattern).group(1).split("|"))
        self.assertEqual(len(names), 3, names)
        self.assertEqual(guarded, names)

    def test_a_mixed_commit_names_only_the_path_outside(self):
        found = offenses("main", ["clients/cpc/published/2026/week-13/page.json", "AGENTS.md"])
        self.assertEqual(len(found), 1)
        self.assertTrue(found[0].startswith("AGENTS.md:1  main/guard"))

    def test_a_file_of_the_client_outside_a_season_folder_fails(self):
        self.assertEqual(len(offenses("main", ["clients/cpc/client.toml"])), 1)

    def test_a_commit_with_no_staged_path_fails(self):
        self.assertEqual(len(offenses("main", [])), 1)


class TheGuardOfMain(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.repo = Path(self.tmp.name)
        self.git("init", "-q", "-b", "main")

    def git(self, *args: str) -> None:
        subprocess.run(["git", *args], cwd=self.repo, check=True, capture_output=True, env=clean_env())

    def stage(self, *paths: str) -> None:
        for path in paths:
            file = self.repo / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text("x\n")
        self.git("add", *paths)

    def guard(self, **env: str) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, "-B", str(GUARD)], cwd=self.repo, capture_output=True, text=True, env=clean_env(**env),
        )

    def test_a_commit_on_main_fails_and_names_the_fix(self):
        self.stage("AGENTS.md")
        result = self.guard()
        self.assertEqual(result.returncode, 1)
        self.assertIn("AGENTS.md:1  main/guard", result.stdout)
        self.assertIn("make a branch", result.stdout)
        self.assertIn("open a PR", result.stdout)

    def test_no_variable_opens_the_guard(self):
        self.stage("AGENTS.md")
        self.assertEqual(self.guard(ALLOW_MAIN="1", CI="1", SKIP="main-guard").returncode, 1)

    def test_a_commit_on_a_branch_passes(self):
        self.git("symbolic-ref", "HEAD", "refs/heads/x")
        self.stage("AGENTS.md")
        result = self.guard()
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")


if __name__ == "__main__":
    unittest.main()
