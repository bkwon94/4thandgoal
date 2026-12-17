"""
Tests the Merge sweep of scripts/queue.py for a task that 4ag:fix takes. Its key line names the PR, `<folder>/pr/<n>`.
"""
import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
# WARNING: The stdlib has a queue module, so a plain import of queue loads the wrong module; load the script by path.
_spec = importlib.util.spec_from_file_location("queue_script", HERE / "queue.py")
queue_script = importlib.util.module_from_spec(_spec)
sys.modules["queue_script"] = queue_script
_spec.loader.exec_module(queue_script)

BUGS = "6j2Gq9xBugsSect01"
TASK = {"id": "6j2Gr9FixTask01", "content": "Pick owner is wrong", "labels": [], "sectionId": BUGS,
        "description": "4ag: bugs/pr/50\nIt shows the first owner."}
OTHER = {**TASK, "id": "6j2Gr9FixTask02", "content": "Score is late", "description": "4ag: bugs/pr/51"}
WAIT = {"id": "6j2Gr9FixWait01", "content": "Merge PR #50", "labels": ["ready-for-human"], "sectionId": BUGS,
        "description": "4ag: bugs/wait/merge-pr\nhttps://example.com/pull/50"}


class TheSweepOfAFixTask(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / ".scratch" / "bugs").mkdir(parents=True)
        self.queue = queue_script.Queue("p1", {"Bugs": BUGS}, [TASK, OTHER, WAIT], set())

    def test_a_merged_pr_completes_the_task_that_names_it_and_its_wait_task(self):
        self.assertEqual(queue_script.plan_sweep(self.root, self.queue, {50: "MERGED"}), [
            ["task", "complete", f"id:{TASK['id']}"],
            ["task", "complete", f"id:{WAIT['id']}"],
        ])

    def test_an_open_pr_completes_nothing(self):
        self.assertEqual(queue_script.plan_sweep(self.root, self.queue, {50: "OPEN"}), [])


if __name__ == "__main__":
    unittest.main()
