"""
Tests scripts/quick_file_rule.py from its command line and its module, on a temp tracker in a temp git repo, and on the tracked files
of this repo. AT-30 and AT-31.
"""
import unittest

import quick_file_rule
from tracker_fixture import TrackerCase

ITEM = """### {n}. An item

Done condition: it works.
Method: tdd
Red: pending
Green: pending
Test verdict: PASS
"""
QUICK = ("# A bug\n\nKind: bug\nStatus: done\nBranch: `bug-a-bug`.\n\n## Items\n\n{items}\n## Smoke\n\nSmoke: none.\n")
PATH = ".scratch/bugs/a-bug.md"


def quick(count: int) -> str:
    return QUICK.format(items="\n".join(ITEM.format(n=n) for n in range(1, count + 1)))


class TheQuickFileRule(TrackerCase, unittest.TestCase):
    rule = quick_file_rule
    script = "quick_file_rule.py"

    def setUp(self):
        super().setUp()
        self.files[PATH] = quick(2)

    def test_the_command_prints_the_offense_of_six_items_and_exits_1(self):
        self.files[PATH] = quick(6)
        result = self.run_command()
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn(f"{PATH}:1  quick/item-count", result.stdout)
        self.assertIn("has 6 items, and the limit is 5", result.stdout)

    def test_five_items_pass(self):
        self.files[PATH] = quick(5)
        self.assertEqual(self.report(), "")

    def test_six_items_are_one_offense_with_the_count_and_the_limit(self):
        self.files[PATH] = quick(6)
        self.assert_one_offense(f"{PATH}:1", "6 items", "limit is 5")

    def test_a_mixed_or_wrong_kind_is_an_offense(self):
        for kind in ("bug and quick-win", "quick-win", "feature"):
            self.files[PATH] = quick(2).replace("Kind: bug", f"Kind: {kind}")
            self.assert_one_offense(f"{PATH}:3", "quick/kind")

    def test_a_missing_kind_line_is_an_offense(self):
        self.files[PATH] = quick(2).replace("Kind: bug\n", "")
        self.assert_one_offense(f"{PATH}:1", "no Kind line")

    def test_a_quick_win_in_its_folder_passes(self):
        self.files[".scratch/quick-wins/a-win.md"] = quick(1).replace("Kind: bug", "Kind: quick-win")
        self.assertEqual(self.report(), "")

    def test_a_bad_test_verdict_value_is_an_offense(self):
        for value in ("passed", "PASS?", ""):
            self.files[PATH] = quick(2).replace("Test verdict: PASS", f"Test verdict: {value}", 1)
            self.assert_one_offense(f"{PATH}:15", "quick/verdict")

    def test_each_verdict_word_passes(self):
        for value in ("PASS", "FAIL a reason", "BLOCKED a reason", "pending", "none"):
            self.files[PATH] = quick(1).replace("Test verdict: PASS", f"Test verdict: {value}")
            self.assertEqual(self.report(), "", value)

    def test_a_file_in_a_subfolder_is_no_quick_file(self):
        self.files[".scratch/bugs/a-bug/notes.md"] = quick(9)
        self.assertEqual(self.report(), "")


if __name__ == "__main__":
    unittest.main()
