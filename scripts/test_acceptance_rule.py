"""
Tests scripts/acceptance_rule.py from its command line and its module, on a temp tracker in a temp git repo, and on the tracked files
of this repo. AT-29 and AT-31.
"""
import unittest

import acceptance_rule
from tracker_fixture import TrackerCase

TEST = """AT-{n}: The draw is level
App: site
Stories: 1
Given: the real week.
When: the reader opens the page.
Then: the draw is level.
Evidence: a screenshot.
"""
ACCEPTANCE = "# Odds: acceptance tests\n\n## Tests\n\n" + TEST.format(n=1) + "\n" + TEST.format(n=2) + "\n## Trace\n\nStory 1: AT-1\n"


class TheAcceptanceRule(TrackerCase, unittest.TestCase):
    rule = acceptance_rule
    script = "acceptance_rule.py"

    def setUp(self):
        super().setUp()
        self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE

    def test_the_command_prints_the_offense_of_a_temp_tracker_and_exits_1(self):
        self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE.replace("Then: the draw is level.\nEvidence: a screenshot.\n\nAT-2",
                                                                       "Then: the draw is level.\nThen: it is fair.\nEvidence: a screenshot.\n\nAT-2")
        result = self.run_command()
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn(".scratch/odds/ACCEPTANCE.md:5  acceptance/one-then", result.stdout)
        self.assertIn("AT-1 has more than one Then line", result.stdout)

    def test_two_then_lines_are_one_offense_that_names_the_test(self):
        text = ACCEPTANCE.replace("Then: the draw is level.\nEvidence: a screenshot.\n\n## Trace", "Then: the draw is level.\nThen: it is fair.\nEvidence: a screenshot.\n\n## Trace")
        self.files[".scratch/odds/ACCEPTANCE.md"] = text
        self.assert_one_offense(".scratch/odds/ACCEPTANCE.md:13", "AT-2", "acceptance/one-then")

    def test_a_bad_test_id_is_an_offense(self):
        for bad in ("AT-02", "AT-x", "AT-"):
            self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE.replace("AT-2: The draw", f"{bad}: The draw")
            self.assert_one_offense(".scratch/odds/ACCEPTANCE.md:13", "acceptance/test-id")

    def test_a_repeated_test_id_is_an_offense(self):
        self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE.replace("AT-2: The draw", "AT-1: The draw")
        self.assert_one_offense(".scratch/odds/ACCEPTANCE.md:1", "AT-1 appears 2 times")

    def test_a_missing_labelled_line_is_an_offense(self):
        self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE.replace("Stories: 1\nGiven: the real week.\nWhen: the reader opens the page.\nThen: the draw is level.\nEvidence: a screenshot.\n\n## Trace",
                                                                       "Given: the real week.\nWhen: the reader opens the page.\nThen: the draw is level.\n\n## Trace")
        out = self.report()
        self.assertEqual(out.count("Rule:"), 2, out)
        self.assertIn("AT-2 has no line that starts with Stories:", out)
        self.assertIn("AT-2 has no line that starts with Evidence:", out)

    def test_a_retired_test_needs_no_labelled_line(self):
        self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE.replace("## Trace", "AT-3: Retired. The old odds\n\n## Trace")
        self.assertEqual(self.report(), "")

    def test_a_closed_feature_is_skipped(self):
        for number in ("01", "02"):
            path = next(path for path in self.files if path.startswith(f".scratch/odds/issues/{number}"))
            self.files[path] = self.files[path].replace("ready-for-agent", "done")
        self.files[".scratch/odds/ACCEPTANCE.md"] = ACCEPTANCE.replace("AT-2:", "AT-02:")
        self.assertEqual(self.report(), "")


if __name__ == "__main__":
    unittest.main()
