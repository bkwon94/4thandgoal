"""
Tests the rule of scripts/git_env_rule.py with Python files in a scratch folder, and with the files of the repo.
A git call that keeps the GIT_* variables of a commit hook acts on the repo of the hook.
"""
import subprocess
import tempfile
import unittest
from pathlib import Path

from git_env import clean_env
from git_env_rule import check_git_env

ROOT = Path(__file__).resolve().parent.parent
# scripts/tracker_files.py at 6e95fcbe^: its own filter dropped only 3 GIT_* variables.
TRACKER_FILES_BEFORE_6E95FCBE = '''import os
import subprocess


def tracked(root):
    env = {key: value for key, value in os.environ.items() if key not in {"GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"}}
    paths = subprocess.run(["git", "ls-files", ".scratch", "docs/agents/state.md"], cwd=root, check=True,
                           capture_output=True, text=True, env=env).stdout.splitlines()
'''


class TheGitEnvRule(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)
        subprocess.run(["git", "init", "-q", str(self.root)], check=True, env=clean_env())

    def write(self, name: str, text: str) -> None:
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def test_the_tracker_reader_before_6e95fcbe_fails_and_names_the_fix(self):
        self.write("scripts/tracker_files.py", TRACKER_FILES_BEFORE_6E95FCBE)
        self.assertEqual(check_git_env(self.root), [
            "scripts/tracker_files.py:7  This git call keeps the hook env. Pass env=git_env.clean_env()."])

    def test_a_git_call_with_no_env_fails(self):
        self.write("scripts/a.py", 'import subprocess\nsubprocess.check_output(["git", "init"])\n')
        self.assertEqual(len(check_git_env(self.root)), 1)

    def test_a_git_call_with_the_owner_env_passes(self):
        self.write("scripts/a.py", 'import subprocess\nfrom git_env import clean_env\n'
                                   'subprocess.run(["git", "init"], env=clean_env())\n')
        self.assertEqual(check_git_env(self.root), [])

    def test_a_name_that_holds_the_owner_env_passes_in_its_file_and_in_an_importer(self):
        self.write("scripts/a.py", 'import subprocess\nfrom git_env import clean_env\n'
                                   'GIT_ENV = clean_env(GIT_AUTHOR_NAME="t")\n'
                                   'subprocess.run(["git", "init"], env=GIT_ENV)\n')
        self.write("scripts/b.py", 'import subprocess\nfrom a import GIT_ENV\n'
                                   'subprocess.run(["git", "init"], env=GIT_ENV)\n')
        self.assertEqual(check_git_env(self.root), [])

    def test_a_kept_file_passes(self):
        self.write("scripts/changed_apps.py", 'import subprocess\nsubprocess.run(["git", "diff", "--cached"])\n')
        self.assertEqual(check_git_env(self.root), [])

    def test_a_copy_of_the_filter_fails(self):
        self.write("scripts/a.py", 'import os\ndef _clean_git_env():\n    return dict(os.environ)\n')
        self.assertEqual(check_git_env(self.root), [
            "scripts/a.py:2  This copy of the git env filter can drift. Delete it and use git_env.clean_env()."])

    def test_a_pipeline_test_names_its_copy_in_the_fix(self):
        self.write("apps/pipeline/tests/test_a.py", 'import subprocess\nsubprocess.run(["git", "init"])\n')
        self.assertEqual(check_git_env(self.root), [
            "apps/pipeline/tests/test_a.py:2  This git call keeps the hook env. Pass env=rule_report.clean_git_env()."])

    def test_a_copy_that_drops_only_some_variables_fails(self):
        self.write("apps/pipeline/tests/rule_report.py", 'import os\ndef clean_git_env():\n'
                                                         '    return {k: v for k, v in os.environ.items() if k != "GIT_DIR"}\n')
        self.assertEqual(len(check_git_env(self.root)), 1)

    def test_a_file_that_git_ignores_passes(self):
        self.write(".gitignore", ".venv-api-evidence/\n")
        self.write(".venv-api-evidence/lib/a.py", 'import subprocess\nsubprocess.run(["git", "init"])\n')
        self.assertEqual(check_git_env(self.root), [])

    def test_the_files_of_the_repo_pass(self):
        self.assertEqual(check_git_env(ROOT), [])


if __name__ == "__main__":
    unittest.main()
