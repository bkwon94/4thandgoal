"""
Tests the skill list of scripts/preflight.py: the four skills of the 4ag plugin, and the file that each one needs.
"""
import unittest

import preflight


class TheSkillList(unittest.TestCase):
    def test_the_skills_are_plan_build_quick_and_babysit(self):
        self.assertEqual(sorted(preflight.SKILLS), ["babysit", "build", "plan", "quick"])

    def test_build_needs_the_plan_file_that_plan_writes(self):
        self.assertEqual(preflight.SKILLS["build"].files, ("PLAN.md",))
        self.assertEqual(preflight.WRITERS["PLAN.md"], "4ag:plan")


if __name__ == "__main__":
    unittest.main()
