"""
Tests the merge sweep of scripts/queue.py. Each plan reads git.
Each case runs git child processes, so the file uses more than 1 second of CPU time and sits in scripts/slow/.
The plans of the other subcommands are tested in scripts/test_queue.py.
"""
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from git_env import clean_env  # noqa: E402
from test_queue import (  # noqa: E402
    CLOSED,
    DECISION_01,
    DECISION_02,
    MERGED,
    OPEN,
    ROOT,
    SECTION_ZZ,
    TASK_01,
    TASK_02,
    TASK_03,
    WAITS,
    WAIT_16,
    WAIT_34,
    ZZ,
    queue,
    queue_script,
)


class TheMergeSweep(unittest.TestCase):
    """The root is a git repo whose branch main holds the throwaway feature, because the sweep reads main."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "repo"
        shutil.copytree(ROOT, self.root)

    def set_status(self, path: str, old: str, new: str) -> None:
        file = self.root / ZZ / path
        text = file.read_text()
        self.assertIn(f"**Status:** {old}", text)
        file.write_text(text.replace(f"**Status:** {old}", f"**Status:** {new}"))

    def commit_main(self) -> None:
        for args in (["init", "-q", "-b", "main"], ["add", "-A"],
                     ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "fixture"]):
            subprocess.run(["git", "-C", str(self.root), *args], check=True, env=clean_env())

    def sweep(self, states: dict[int, str]) -> list[list[str]]:
        return queue_script.plan_sweep(self.root, queue(**WAITS), states)

    def test_the_saved_gh_output_reads_as_each_state(self):
        self.assertEqual((MERGED, CLOSED, OPEN), ("MERGED", "CLOSED", "OPEN"))

    def test_the_sweep_reads_each_open_merge_pr_task(self):
        self.assertEqual(queue_script.merge_prs(queue(**WAITS)), [34, 16, 13])

    def test_a_merged_pr_completes_its_done_tickets_then_its_wait_task_and_a_closed_pr_gives_blocked(self):
        self.commit_main()
        self.assertEqual(self.sweep({34: MERGED, 16: CLOSED, 13: MERGED}), [
            ["task", "complete", TASK_03],
            ["task", "complete", WAIT_34],
            ["task", "update", WAIT_16, "--labels", "phone,blocked"],
        ])

    def test_an_open_pr_changes_nothing(self):
        self.commit_main()
        self.assertEqual(self.sweep({34: OPEN, 16: OPEN, 13: OPEN}), [])

    def test_a_ticket_done_only_off_main_keeps_its_task(self):
        self.commit_main()
        self.set_status("issues/02-zz-blocked.md", "blocked", "done")
        self.assertNotIn(["task", "complete", TASK_02], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))

    def test_the_section_is_archived_after_every_task_in_it_is_complete(self):
        self.set_status("issues/01-zz-ready.md", "ready-for-agent", "done")
        self.set_status("issues/02-zz-blocked.md", "blocked", "done")
        self.set_status("decisions/01-grill-zz-question.md", "open", "done")
        self.set_status("decisions/02-research-zz-question.md", "open", "done")
        self.commit_main()
        self.assertEqual(self.sweep({34: MERGED, 16: MERGED, 13: OPEN}), [
            ["task", "complete", TASK_01],
            ["task", "complete", TASK_02],
            ["task", "complete", TASK_03],
            ["task", "complete", DECISION_01],
            ["task", "complete", DECISION_02],
            ["task", "complete", WAIT_34],
            ["task", "complete", WAIT_16],
            ["section", "archive", SECTION_ZZ],
        ])

    def test_a_closed_pr_already_blocked_plans_nothing(self):
        self.commit_main()
        blocked = queue(**WAITS)
        next(task for task in blocked.tasks if task["content"] == "Merge PR #16")["labels"] = ["blocked", "phone"]
        self.assertEqual(queue_script.plan_sweep(self.root, blocked, {34: OPEN, 16: CLOSED, 13: OPEN}), [])

    def git(self, *args: str) -> None:
        subprocess.run(["git", "-C", str(self.root), *args], check=True, env=clean_env())

    def commit(self) -> None:
        self.git("add", "-A")
        self.git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "next")

    def test_the_sweep_reads_origin_main_when_it_exists(self):
        # Brian merged on GitHub: origin/main has 01 done, and the local main is one commit behind.
        self.commit_main()
        self.set_status("issues/01-zz-ready.md", "ready-for-agent", "done")
        self.commit()
        self.git("update-ref", "refs/remotes/origin/main", "HEAD")
        self.git("reset", "-q", "--hard", "HEAD~1")
        self.assertIn(["task", "complete", TASK_01], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))

    def test_the_sweep_reads_the_local_main_with_no_origin_main(self):
        self.commit_main()
        self.set_status("issues/01-zz-ready.md", "ready-for-agent", "done")
        self.commit()
        self.assertIn(["task", "complete", TASK_01], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))
        # An origin/main that is behind wins over the local main, so 01 keeps its task.
        self.git("update-ref", "refs/remotes/origin/main", "HEAD~1")
        self.assertNotIn(["task", "complete", TASK_01], self.sweep({34: MERGED, 16: OPEN, 13: OPEN}))

    def test_a_root_with_no_main_completes_no_ticket(self):
        self.assertEqual(self.sweep({34: MERGED, 16: OPEN, 13: OPEN}), [["task", "complete", WAIT_34]])
