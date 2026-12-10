"""
Tests scripts/map_rule.py from its command line and its module, on a temp tracker in a temp git repo, and on the tracked files
of this repo. AT-24 to AT-26.
"""
import unittest

import map_rule
from tracker_fixture import DECISION, MAP, TrackerCase


class TheMapRule(TrackerCase, unittest.TestCase):
    rule = map_rule
    script = "map_rule.py"

    def test_the_command_prints_the_offense_of_a_temp_tracker_and_exits_1(self):
        self.files[".scratch/odds/MAP.md"] = MAP.replace("## OUT OF SCOPE\n\nNone.\n", "")
        result = self.run_command()
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn(".scratch/odds/MAP.md:1  plan/map", result.stdout)

    def test_a_map_with_a_missing_heading_is_an_offense(self):
        self.files[".scratch/odds/MAP.md"] = MAP.replace("## OUT OF SCOPE\n\nNone.\n", "")
        self.assert_one_offense(".scratch/odds/MAP.md:1", "OUT OF SCOPE")

    def test_a_done_decision_ticket_with_no_decision_is_an_offense(self):
        decision = DECISION.replace("Brian decided on 2026-12-08: the draw is level.", "None yet.")
        self.files[".scratch/odds/decisions/01-grill-the-draw.md"] = decision
        self.assert_one_offense(".scratch/odds/decisions/01-grill-the-draw.md:15", "## Decision")

    def test_a_done_decision_ticket_with_no_map_line_is_an_offense(self):
        self.files[".scratch/odds/MAP.md"] = MAP.replace("- The draw is level. `decisions/01-grill-the-draw.md`.\n", "None.\n")
        self.assert_one_offense(".scratch/odds/decisions/01-grill-the-draw.md:1", "DECISIONS SO FAR")

    def test_an_open_decision_ticket_needs_no_decision_and_no_map_line(self):
        decision = DECISION.replace("**Status:** done", "**Status:** open").replace(
            "Brian decided on 2026-12-08: the draw is level.", "None yet.")
        self.files[".scratch/odds/decisions/01-grill-the-draw.md"] = decision
        self.files[".scratch/odds/MAP.md"] = MAP.replace("- The draw is level. `decisions/01-grill-the-draw.md`.\n", "None.\n")
        self.assertEqual(self.report(), "")

    def test_a_decision_ticket_with_a_bad_name_or_a_missing_line_is_an_offense(self):
        self.files[".scratch/odds/decisions/02-chat-the-cap.md"] = DECISION.replace("**Status:** done", "**Status:** open")
        self.assert_one_offense(".scratch/odds/decisions/02-chat-the-cap.md:1", "<NN>-<kind>-<slug>.md")
        del self.files[".scratch/odds/decisions/02-chat-the-cap.md"]
        self.files[".scratch/odds/decisions/01-grill-the-draw.md"] = DECISION.replace("**Kind:** grill\n", "")
        self.assert_one_offense(".scratch/odds/decisions/01-grill-the-draw.md:1", "**Kind:**")

if __name__ == "__main__":
    unittest.main()
