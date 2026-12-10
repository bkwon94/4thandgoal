"""
Tests scripts/worktree.py: the add of the worktree of a Spec branch or a Ticket branch. Each case builds a real git repo
in a temp folder and runs the script in this process, from the main checkout or from a worktree.
"""
import contextlib
import io
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import worktree  # noqa: E402

# A commit hook sets GIT_INDEX_FILE and GIT_DIR. The test repo drops them, so its commands never touch the real index.
GIT_ENV = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")},
           "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}


def git(cwd: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=cwd, env=GIT_ENV, check=True, capture_output=True, text=True).stdout.strip()


class WorktreeTest(unittest.TestCase):
    def setUp(self) -> None:
        # The script runs in this process, so it gets the clean git environment and the temp repo as its folder.
        self.saved = (dict(os.environ), os.getcwd())
        os.environ.clear()
        os.environ.update(GIT_ENV)
        self.tmp = tempfile.TemporaryDirectory()
        self.main = Path(self.tmp.name).resolve() / "repo"
        self.main.mkdir()
        git(self.main, "init", "-q", "-b", "main")
        (self.main / "a.txt").write_text("a\n")
        git(self.main, "add", "a.txt")
        git(self.main, "commit", "-q", "-m", "a")

    def tearDown(self) -> None:
        os.environ.clear()
        os.environ.update(self.saved[0])
        os.chdir(self.saved[1])
        self.tmp.cleanup()

    def add(self, cwd: Path, *args: str) -> tuple[int, str]:
        os.chdir(cwd)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = worktree.main(list(args))
        return code, out.getvalue()

    def test_adds_the_branch_from_its_base_under_the_main_checkout(self) -> None:
        code, out = self.add(self.main, "demo", "main")
        tree = self.main / ".claude/worktrees/demo"
        self.assertEqual(code, 0, out)
        self.assertEqual(git(tree, "branch", "--show-current"), "demo")
        self.assertIn(str(tree), out)

    def test_adds_a_ticket_worktree_from_inside_the_spec_worktree(self) -> None:
        self.add(self.main, "demo", "main")
        code, out = self.add(self.main / ".claude/worktrees/demo", "demo-01", "demo")
        self.assertEqual(code, 0, out)
        self.assertEqual(git(self.main / ".claude/worktrees/demo-01", "branch", "--show-current"), "demo-01")

    def test_a_second_run_reuses_the_worktree(self) -> None:
        self.add(self.main, "demo", "main")
        code, out = self.add(self.main, "demo", "main")
        self.assertEqual(code, 0, out)
        self.assertIn(str(self.main / ".claude/worktrees/demo"), out)

    def test_an_existing_branch_with_no_worktree_keeps_its_commits(self) -> None:
        git(self.main, "branch", "demo")
        git(self.main, "commit", "-q", "--allow-empty", "-m", "only on main")
        code, out = self.add(self.main, "demo", "main")
        tree = self.main / ".claude/worktrees/demo"
        self.assertEqual(code, 0, out)
        self.assertNotEqual(git(tree, "rev-parse", "HEAD"), git(self.main, "rev-parse", "HEAD"))


if __name__ == "__main__":
    unittest.main()
