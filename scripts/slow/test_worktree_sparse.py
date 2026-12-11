"""
Tests the sparse add, the detached add, and the remove of scripts/worktree.py (AT-38, AT-39, AT-40). Each case builds a real git repo in a temp folder
and runs the script in this process. The cases run many git child processes, so they sit in scripts/slow/.
"""
import contextlib
import io
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import worktree  # noqa: E402
from git_env import clean_env  # noqa: E402

GIT_ENV = clean_env(GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t")


def git(cwd: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=cwd, env=GIT_ENV, check=True, capture_output=True, text=True).stdout.strip()


class WorktreeRunTest(unittest.TestCase):
    def setUp(self) -> None:
        self.saved = (dict(os.environ), os.getcwd())
        os.environ.clear()
        os.environ.update(GIT_ENV)
        self.tmp = tempfile.TemporaryDirectory()
        self.main = Path(self.tmp.name).resolve() / "repo"
        self.main.mkdir()
        git(self.main, "init", "-q", "-b", "main")
        (self.main / ".gitignore").write_text("node_modules/\n.next/\n.claude/worktrees/\n")
        git(self.main, "add", ".gitignore")
        git(self.main, "commit", "-q", "-m", "a")

    def tearDown(self) -> None:
        os.environ.clear()
        os.environ.update(self.saved[0])
        os.chdir(self.saved[1])
        self.tmp.cleanup()

    def run_script(self, cwd: Path, *args: str) -> tuple[int, str]:
        os.chdir(cwd)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = worktree.main(list(args))
        return code, out.getvalue()

    def commit_evidence(self) -> None:
        for path in (".scratch/own/evidence/AT-1/shot.png", ".scratch/other/evidence/AT-1/shot.png", ".scratch/other/PRD.md"):
            (self.main / path).parent.mkdir(parents=True, exist_ok=True)
            (self.main / path).write_text("x\n")
        git(self.main, "add", ".scratch")
        git(self.main, "commit", "-q", "-m", "evidence")

    def test_a_ticket_worktree_holds_the_evidence_of_its_own_feature_only(self) -> None:
        self.commit_evidence()
        code, out = self.run_script(self.main, "own-01", "main")
        tree = self.main / ".claude/worktrees/own-01"
        self.assertEqual(code, 0, out)
        self.assertTrue((tree / ".scratch/own/evidence/AT-1/shot.png").is_file())
        self.assertTrue((tree / ".scratch/other/PRD.md").is_file())
        self.assertFalse((tree / ".scratch/other/evidence").exists())
        self.assertEqual(git(tree, "status", "--porcelain"), "")
        self.assertTrue((self.main / ".scratch/other/evidence/AT-1/shot.png").is_file())

    def test_a_section_worktree_holds_the_evidence_of_its_own_feature_and_its_sections_only(self) -> None:
        for path in (".scratch/own/pr-2/evidence/AT-1/shot.png", ".scratch/other/pr-1/evidence/AT-1/shot.png"):
            (self.main / path).parent.mkdir(parents=True, exist_ok=True)
            (self.main / path).write_text("x\n")
        self.commit_evidence()
        code, out = self.run_script(self.main, "own-pr-2", "main")
        tree = self.main / ".claude/worktrees/own-pr-2"
        self.assertEqual(code, 0, out)
        self.assertTrue((tree / ".scratch/own/pr-2/evidence/AT-1/shot.png").is_file())
        self.assertTrue((tree / ".scratch/own/evidence/AT-1/shot.png").is_file())
        self.assertFalse((tree / ".scratch/other/pr-1/evidence").exists())
        self.assertFalse((tree / ".scratch/other/evidence").exists())

    def test_a_new_shot_of_its_own_feature_commits_in_the_sparse_worktree(self) -> None:
        self.commit_evidence()
        self.run_script(self.main, "own", "main")
        code, out = self.run_script(self.main / ".claude/worktrees/own", "own-fix-a", "own")
        tree = self.main / ".claude/worktrees/own-fix-a"
        self.assertEqual(code, 0, out)
        (tree / ".scratch/own/evidence/AT-2").mkdir()
        (tree / ".scratch/own/evidence/AT-2/shot.png").write_text("y\n")
        git(tree, "add", ".scratch/own/evidence/AT-2/shot.png")
        git(tree, "commit", "-q", "-m", "shot")
        self.assertFalse((tree / ".scratch/other/evidence").exists())
        main_sparse = subprocess.run(["git", "config", "--get", "core.sparseCheckout"], cwd=self.main, env=GIT_ENV)
        self.assertEqual(main_sparse.returncode, 1)

    def tree(self, name: str) -> Path:
        return self.main / ".claude/worktrees" / name

    def test_removes_each_worktree_of_the_run_with_its_installs_and_keeps_the_branches(self) -> None:
        for branch, base in (("own", "main"), ("own-01", "own"), ("own-fix-a", "own"), ("other-01", "main"),
                             ("owner", "main")):
            self.run_script(self.main, branch, base)
        for folder in ("node_modules", "apps/site/.next"):
            (self.tree("own-01") / folder).mkdir(parents=True)
            (self.tree("own-01") / folder / "file").write_text("x\n")
        code, out = self.run_script(self.main, "--remove", "own")
        self.assertEqual(code, 0, out)
        for gone in ("own", "own-01", "own-fix-a"):
            self.assertFalse(self.tree(gone).exists(), gone)
            self.assertNotIn(str(self.tree(gone)) + " ", git(self.main, "worktree", "list") + " ")
        self.assertTrue(self.tree("other-01").is_dir())
        self.assertTrue(self.tree("owner").is_dir())
        self.assertEqual(git(self.main, "branch", "--list", "own-01").strip(), "own-01")

    def test_a_worktree_with_work_that_no_commit_holds_stays_unless_forced(self) -> None:
        self.run_script(self.main, "own-01", "main")
        (self.tree("own-01") / "notes.py").write_text("x\n")
        code, out = self.run_script(self.main, "--remove", "own-01")
        self.assertEqual(code, 1, out)
        self.assertIn("--force", out)
        self.assertTrue((self.tree("own-01") / "notes.py").is_file())
        code, out = self.run_script(self.main, "--remove", "own-01", "--force")
        self.assertEqual(code, 0, out)
        self.assertFalse(self.tree("own-01").exists())

    def test_a_run_inside_the_worktree_leaves_it(self) -> None:
        self.run_script(self.main, "own", "main")
        code, out = self.run_script(self.tree("own"), "--remove", "own")
        self.assertEqual(code, 1, out)
        self.assertIn(str(self.main), out)
        self.assertTrue(self.tree("own").is_dir())

    def test_a_detached_worktree_sits_at_the_base_with_no_branch_and_goes_away_at_the_end(self) -> None:
        self.run_script(self.main, "own", "main")
        git(self.tree("own"), "commit", "-q", "--allow-empty", "-m", "ahead of main")
        code, out = self.run_script(self.main, "own-flags", "own", "--detach")
        self.assertEqual(code, 0, out)
        self.assertEqual(git(self.tree("own-flags"), "rev-parse", "HEAD"), git(self.main, "rev-parse", "own"))
        self.assertEqual(git(self.main, "branch", "--list", "own-flags"), "")
        self.assertEqual(self.run_script(self.main, "--remove", "own")[0], 0)
        self.assertFalse(self.tree("own-flags").exists())


if __name__ == "__main__":
    unittest.main()
