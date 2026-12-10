"""
Tests scripts/tracker_formats_rule.py from its command line and its module, on a temp tracker in a temp git repo, and on the tracked files
of this repo. AT-27 and AT-28.
"""
import unittest

import tracker_formats_rule
from tracker_fixture import PRD, TrackerCase, ticket


class TheTrackerFormatsRule(TrackerCase, unittest.TestCase):
    rule = tracker_formats_rule
    script = "tracker_formats_rule.py"

    def test_the_command_prints_the_offense_of_a_temp_tracker_and_exits_1(self):
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "AT-1", blocked_by="01")
        result = self.run_command()
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn(".scratch/odds/ACCEPTANCE.md:8  tracker/test-ticket", result.stdout)

    def test_an_acceptance_test_with_no_ticket_is_an_offense(self):
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "AT-1", blocked_by="01")
        self.assert_one_offense(".scratch/odds/ACCEPTANCE.md:8", "AT-2")

    def test_a_range_of_tests_on_a_spec_line_covers_each_test(self):
        self.files[".scratch/odds/issues/01-the-draw.md"] = ticket("01", "AT-1 to AT-2")
        self.files[".scratch/odds/issues/02-the-spread.md"] = ticket("02", "AT-1", blocked_by="01")
        self.assertEqual(self.report(), "")

    def test_a_ticket_with_a_missing_header_line_is_an_offense(self):
        text = ticket("02", "AT-2", blocked_by="01").replace("**Blocked by:** 01\n\n", "")
        self.files[".scratch/odds/issues/02-the-spread.md"] = text
        self.assert_one_offense(".scratch/odds/issues/02-the-spread.md:1", "**Blocked by:**")

    def test_a_spec_with_a_missing_header_line_is_an_offense(self):
        self.files[".scratch/odds/PRD.md"] = PRD.replace("Spec branch: `odds`.\n", "")
        self.assert_one_offense(".scratch/odds/PRD.md:1", "Spec branch:")

if __name__ == "__main__":
    unittest.main()
