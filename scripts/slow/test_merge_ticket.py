"""
Tests scripts/merge_ticket.py: the merge of one Ticket branch into its Spec branch. Each case builds a real git repo in
a temp folder, with the Spec branch in the main checkout, a ticket worktree, and a Makefile whose check-fast fails when the file broken exists.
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

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import merge_ticket  # noqa: E402

# A commit hook sets GIT_INDEX_FILE and GIT_DIR. The test repo drops them, so its commands never touch the real index.
GIT_ENV = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")},
           "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
TICKET = ".scratch/demo/issues/01-thing.md"


def git(cwd: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=cwd, env=GIT_ENV, check=True, capture_output=True, text=True).stdout.strip()


def commit_file(cwd: Path, name: str, text: str) -> None:
    (cwd / name).parent.mkdir(parents=True, exist_ok=True)
    (cwd / name).write_text(text)
    git(cwd, "add", name)
    git(cwd, "commit", "-q", "-m", f"add {name}")


class MergeTicketTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        # One base repo for all cases. It has no worktree, so a plain copy of the folder is a full repo.
        cls.base_tmp = tempfile.TemporaryDirectory()
        cls.base = Path(cls.base_tmp.name) / "repo"
        cls.base.mkdir()
        git(cls.base, "init", "-q", "-b", "main")
        commit_file(cls.base, "Makefile", "check-fast:\n\t@test ! -e broken || (echo check failed; exit 1)\n")
        git(cls.base, "checkout", "-q", "-b", "demo")
        commit_file(cls.base, TICKET, "# 01: Thing\n\n**Status:** ready-for-agent\n")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.base_tmp.cleanup()

    def setUp(self) -> None:
        # The script runs in this process, so it gets the clean git environment and the temp repo as its folder.
        self.saved = (dict(os.environ), os.getcwd())
        os.environ.clear()
        os.environ.update(GIT_ENV)
        self.tmp = tempfile.TemporaryDirectory()
        self.main = Path(self.tmp.name) / "repo"
        shutil.copytree(self.base, self.main)
        self.spec = self.main

    def tearDown(self) -> None:
        os.environ.clear()
        os.environ.update(self.saved[0])
        os.chdir(self.saved[1])
        self.tmp.cleanup()

    def ticket_branch(self, branch: str, name: str, text: str = "x\n") -> Path:
        tree = self.main / ".claude/worktrees" / branch
        git(self.main, "worktree", "add", "-q", "-b", branch, str(tree), "demo")
        commit_file(tree, name, text)
        return tree

    def merge(self, *args: str) -> subprocess.CompletedProcess:
        os.chdir(self.spec)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = merge_ticket.main([*args, "--dry-run"])
        return subprocess.CompletedProcess(args, code, out.getvalue(), "")

    def status(self) -> str:
        return next(line for line in (self.spec / TICKET).read_text().splitlines() if "Status:" in line)

    def test_green_merge_sets_the_ticket_in_review_and_removes_the_worktree(self) -> None:
        tree = self.ticket_branch("demo-01", "feature.txt")
        run = self.merge("demo-01")
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        self.assertEqual(self.status(), "**Status:** in-review")
        self.assertEqual(git(self.spec, "log", "-1", "--format=%s"), "Mark demo 01 in-review")
        self.assertTrue((self.spec / "feature.txt").exists())
        self.assertIn(f"queue.py push {TICKET}", run.stdout)
        self.assertFalse(tree.exists())
        self.assertEqual(git(self.main, "branch", "--list", "demo-01"), "")

    def test_red_merge_resets_the_spec_branch_and_keeps_the_status(self) -> None:
        self.ticket_branch("demo-01", "broken")
        before = git(self.spec, "rev-parse", "HEAD")
        run = self.merge("demo-01")
        self.assertEqual(run.returncode, 1)
        self.assertIn("check failed", run.stdout)
        self.assertEqual(git(self.spec, "rev-parse", "HEAD"), before)
        self.assertEqual(self.status(), "**Status:** ready-for-agent")
        self.assertNotEqual(git(self.main, "branch", "--list", "demo-01"), "")

    def test_fix_branch_merges_with_no_status_change(self) -> None:
        self.ticket_branch("demo-fix-a", "fix.txt")
        run = self.merge("demo-fix-a")
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        self.assertEqual(self.status(), "**Status:** ready-for-agent")
        self.assertTrue((self.spec / "fix.txt").exists())
        self.assertNotIn("queue.py", run.stdout)
        self.assertEqual(git(self.main, "branch", "--list", "demo-fix-a"), "")

    def test_conflict_stops_and_names_the_head_before_the_merge(self) -> None:
        self.ticket_branch("demo-01", "same.txt", "ticket\n")
        commit_file(self.spec, "same.txt", "spec\n")
        before = git(self.spec, "rev-parse", "HEAD")
        run = self.merge("demo-01")
        self.assertEqual(run.returncode, 1)
        self.assertIn(f"--head {before}", run.stdout)
        git(self.spec, "checkout", "--theirs", "same.txt")
        git(self.spec, "commit", "-q", "-a", "--no-edit")
        resumed = self.merge("demo-01", "--head", before)
        self.assertEqual(resumed.returncode, 0, resumed.stdout + resumed.stderr)
        self.assertEqual(self.status(), "**Status:** in-review")

    def test_an_uncommitted_edit_stops_before_the_merge_and_stays(self) -> None:
        self.ticket_branch("demo-01", "Makefile", "check-fast:\n\t@true\n")
        (self.spec / "Makefile").write_text("my edit\n")
        before = git(self.spec, "rev-parse", "HEAD")
        run = self.merge("demo-01")
        self.assertEqual(run.returncode, 1)
        self.assertIn("The Spec worktree has uncommitted changes", run.stdout)
        self.assertEqual((self.spec / "Makefile").read_text(), "my edit\n")
        self.assertEqual(git(self.spec, "rev-parse", "HEAD"), before)

    def test_a_failed_merge_with_no_merge_head_stops_with_no_reset(self) -> None:
        self.ticket_branch("demo-01", "new.txt", "ticket\n")
        (self.spec / "new.txt").write_text("my file\n")
        run = self.merge("demo-01")
        self.assertEqual(run.returncode, 1)
        self.assertIn("The merge failed, and the Spec branch is unchanged.", run.stdout)
        self.assertNotIn("is back at", run.stdout)
        self.assertEqual((self.spec / "new.txt").read_text(), "my file\n")


if __name__ == "__main__":
    unittest.main()
