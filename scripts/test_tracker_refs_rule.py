"""
Tests scripts/tracker_refs_rule.py from its command line and its module, on a temp tracker in a temp git repo, and on the tracked files
of this repo. AT-21 to AT-23.
"""
import unittest

import tracker_refs_rule
from tracker_fixture import STATE, TrackerCase, ticket


class TheTrackerRefsRule(TrackerCase, unittest.TestCase):
    rule = tracker_refs_rule
    script = "tracker_refs_rule.py"

    def test_the_command_prints_the_offense_of_a_temp_tracker_and_exits_1(self):
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "AT-2", blocked_by="07")
        result = self.run_command()
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn(".scratch/odds/issues/02-the-spread.md:9  tracker/blocked-by", result.stdout)

    def test_an_old_feature_and_a_closed_feature_pass_in_their_old_shape(self):
        self.files[".scratch/old/issues/3-fix.md"] = "# Fix\n\nBlocked by: 07\n\nStatus: ready-for-agent\n"
        self.files[".scratch/odds/issues/01-the-draw.md"] = ticket("01", "AT-1", blocked_by="09", status="done")
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "", status="wontfix")
        self.files["docs/agents/state.md"] = STATE
        self.assertEqual(self.report(), "")

    def test_a_blocked_by_number_with_no_ticket_is_an_offense(self):
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "AT-2", blocked_by="07")
        self.assert_one_offense(".scratch/odds/issues/02-the-spread.md:9", "07")

    def test_a_pr_number_and_a_date_on_the_blocked_by_line_are_no_ticket(self):
        blocked_by = "01, and the merge of PR #13 on 2026-11-10"
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "AT-2", blocked_by=blocked_by)
        self.assertEqual(self.report(), "")

    def test_a_bad_ticket_file_name_is_an_offense(self):
        self.files[".scratch/odds/issues/3-fix.md"] = ticket("3", "AT-2")
        self.assert_one_offense(".scratch/odds/issues/3-fix.md:1", "<NN>-<slug>.md")

    def test_a_state_row_that_skips_the_lowest_open_ticket_is_an_offense(self):
        self.files[".scratch/odds/issues/01-the-draw.md"] = ticket("01", "AT-1", status="done")
        self.files[".scratch/odds/issues/03-the-cap.md"] = ticket("03", "AT-2")
        self.files["docs/agents/state.md"] = STATE + "| `odds` | both | 03 The cap | none | |\n"
        self.assert_one_offense("docs/agents/state.md:3", "odds", "03", "02")

if __name__ == "__main__":
    unittest.main()
