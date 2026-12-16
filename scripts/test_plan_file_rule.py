"""
Tests scripts/plan_file_rule.py from its command line and its module, on a temp tracker in a temp git repo, and on the tracked files
of this repo. See ADR 0042.
"""
import unittest

import plan_file_rule
from tracker_fixture import TrackerCase

PATH = ".scratch/leaders/PLAN.md"
PLAN = """# Five leaders: the plan

## PR-1: The leaders show five players

- [ ] Depends on: none
- [ ] Files: `apps/pipeline/`
- [ ] Change: the cut keeps five leaders.
- [ ] Result: each position shows five leaders.
- [ ] Unit: the tests of the league facts pass.
- [ ] Live:

AT-1: The power rankings show five leaders
Flow: Power rankings
When: the reader opens the power rankings page.
Then: each position shows five leaders.

AT-2: Retired. The old cut

- [ ] Perf: n/a: the cut adds no work.

## PR-2: The week report names the leaders

- [ ] Depends on: PR-1
- [ ] Files: `apps/site/`
- [ ] Change: the week report reads the leaders.
- [ ] Result: the week report names five leaders.
- [ ] Unit: the tests of the week report pass.
- [ ] Live: n/a: PR-1 shows the same leaders.
- [ ] Perf: n/a: the page reads one more list.

## What stays unproven

None.
"""


class ThePlanFileRule(TrackerCase, unittest.TestCase):
    rule = plan_file_rule
    script = "plan_file_rule.py"

    def setUp(self):
        super().setUp()
        self.files[PATH] = PLAN

    def change(self, old: str, new: str) -> None:
        self.assertIn(old, self.files[PATH])
        self.files[PATH] = self.files[PATH].replace(old, new, 1)

    def test_the_command_prints_the_offense_of_a_temp_tracker_and_exits_1(self):
        self.change("- [ ] Unit: the tests of the league facts pass.\n", "")
        result = self.run_command()
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn(f"{PATH}:3  plan/box", result.stdout)
        self.assertIn("PR-1 has no box Unit:", result.stdout)

    def test_a_missing_box_is_an_offense(self):
        for box in ("Depends on: PR-1", "Files: `apps/site/`", "Perf: n/a: the page reads one more list."):
            self.setUp()
            self.change(f"- [ ] {box}\n", "")
            self.assert_one_offense(f"{PATH}:21  plan/box", f"PR-2 has no box {box.split(':')[0]}:")

    def test_a_checked_box_counts(self):
        self.change("- [ ] Unit:", "- [x] Unit:")
        self.assertEqual(self.report(), "")

    def test_a_live_box_with_no_test_and_no_reason_is_an_offense(self):
        self.change("- [ ] Live: n/a: PR-1 shows the same leaders.", "- [ ] Live: the page looks right.")
        self.assert_one_offense(f"{PATH}:28  plan/live-test", "The Live box of PR-2 has no test")

    def test_n_a_with_no_reason_is_an_offense(self):
        self.change("- [ ] Live: n/a: PR-1 shows the same leaders.", "- [ ] Live: n/a")
        self.assert_one_offense(f"{PATH}:28  plan/live-test")

    def test_a_missing_when_or_then_is_an_offense(self):
        for label in ("When:", "Then:", "Flow:"):
            self.setUp()
            line = next(line for line in PLAN.splitlines() if line.startswith(label))
            self.change(line + "\n", "")
            self.assert_one_offense(f"{PATH}:12  plan/test-line", f"AT-1 has no line that starts with {label}")

    def test_a_flow_that_pick_json_does_not_name_is_an_offense(self):
        self.change("Flow: Power rankings", "Flow: The leaders page")
        self.assert_one_offense(f"{PATH}:13  plan/flow", "'The leaders page'", "pick.json")

    def test_a_feature_of_pick_json_passes(self):
        for name in ("Front door", "Week report", "Analyzer", "Managers"):
            self.setUp()
            self.change("Flow: Power rankings", f"Flow: {name}")
            self.assertEqual(self.report(), "")

    def test_a_flow_of_none_with_a_reason_passes(self):
        self.change("Flow: Power rankings", "Flow: none: the change is in the pipeline.")
        self.assertEqual(self.report(), "")

    def test_a_flow_of_none_with_no_reason_is_an_offense(self):
        for bare in ("Flow: none", "Flow: none:", "Flow: none: "):
            self.setUp()
            self.change("Flow: Power rankings", bare)
            self.assert_one_offense(f"{PATH}:13  plan/flow")

    def test_a_then_line_about_main_with_no_evidence_of_main_is_an_offense(self):
        for sentence in ("On `main`, the page shows three leaders.", "On main the page shows three.", "The count is 4 of `main`."):
            self.setUp()
            self.change("Then: each position shows five leaders.", f"Then: each position shows five leaders. {sentence}")
            self.assert_one_offense(f"{PATH}:15  plan/main-evidence", "evidence/AT-1/main/")

    def test_a_then_line_about_main_with_a_when_line_that_records_main_passes(self):
        self.change("Then: each position shows five leaders.", "Then: each position shows five leaders. On `main`, it shows three.")
        self.change("When: the reader opens the power rankings page.",
                    "When: the reader opens the power rankings page. Record what main does in evidence/AT-1/main/.")
        self.assertEqual(self.report(), "")

    def test_a_bad_or_repeated_test_id_is_an_offense(self):
        self.change("AT-1: The power", "AT-01: The power")
        self.assert_one_offense(f"{PATH}:12  plan/test-id")
        self.setUp()
        self.change("AT-2: Retired.", "AT-1: Retired.")
        self.assert_one_offense(f"{PATH}:1  plan/test-id", "AT-1 appears 2 times")

    def test_a_retired_test_needs_no_line(self):
        self.assertNotIn("AT-2", self.report())

    def test_a_file_that_is_not_a_plan_file_is_skipped(self):
        self.files[".scratch/leaders/notes/PLAN.md"] = "## PR-1: A note\n"
        self.assertEqual(self.report(), "")


if __name__ == "__main__":
    unittest.main()
