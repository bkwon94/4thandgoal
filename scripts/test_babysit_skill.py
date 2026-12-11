"""
Tests the skill text of 4ag:babysit and the fix round that it shares with 4ag:build.
Each case reads the real skill files.
"""
import unittest
from pathlib import Path

SKILLS = Path(__file__).resolve().parent.parent / ".claude" / "plugin" / "skills"
BABYSIT = SKILLS / "babysit" / "SKILL.md"
BUILD = SKILLS / "build" / "SKILL.md"
FIX_ROUND = SKILLS / "build" / "fix-round.md"


class BabysitSkillTest(unittest.TestCase):
    def setUp(self):
        self.skill = BABYSIT.read_text()

    def test_it_names_the_playbook_and_the_version(self):
        self.assertIn("name: babysit", self.skill)
        self.assertIn("playbooks/babysit.md", self.skill)
        self.assertIn("pstack 0.15.51", self.skill)

    def test_it_ends_with_the_mit_notice(self):
        self.assertTrue(self.skill.rstrip().endswith("OTHER DEALINGS IN THE SOFTWARE."))

    def test_conflicts_come_before_threads_and_threads_before_ci(self):
        order = [self.skill.index(heading) for heading in ("Step 1: the conflicts", "Step 2: the review threads", "Step 4: the checks")]
        self.assertEqual(order, sorted(order))

    def test_a_conflict_gets_a_merge_of_main(self):
        self.assertIn("git merge --no-edit main", self.skill)

    def test_no_step_merges_the_pr_rebases_or_pushes_with_force(self):
        for word in ("gh pr merge", "git rebase", "--force", "push -f"):
            self.assertNotIn(word, self.skill)

    def test_a_red_check_gets_the_raw_log_and_never_a_second_run(self):
        self.assertIn("raw job log", self.skill)
        self.assertRegex(self.skill, r"(?i)never a second run")
        self.assertRegex(self.skill, r"(?i)red two times for the same reason")

    def test_a_fail_of_brian_starts_the_shared_fix_round(self):
        self.assertIn("verdict/brian-fail", self.skill)
        self.assertIn("../build/fix-round.md", self.skill)

    def test_a_pr_with_no_test_verdict_gets_only_conflicts_threads_and_ci(self):
        self.assertIn("4ag:fix", self.skill)
        self.assertRegex(self.skill, r"(?i)records PR")


class FixRoundTest(unittest.TestCase):
    def test_build_links_the_shared_fix_round(self):
        build = BUILD.read_text()
        self.assertIn("(fix-round.md#some-tests-only)", build)
        self.assertNotIn("../review/", build)

    def test_the_fix_round_has_the_plan_shape_only(self):
        text = FIX_ROUND.read_text()
        self.assertIn(".scratch/<run>/VERDICTS.md", text)
        for old in ("EVIDENCE.md", "ACCEPTANCE.md", "Spec branch", "stage"):
            self.assertNotIn(old, text)

    def test_the_review_skill_is_gone(self):
        self.assertFalse((SKILLS / "review").exists())


if __name__ == "__main__":
    unittest.main()
