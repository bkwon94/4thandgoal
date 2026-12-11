"""
Tests the skill text of 4ag:build and 4ag:fix for the smoke run and the proof (AT-12, AT-13), and of 4ag:verify for the report.
Each case reads the real skill files and checks that they name the smoke run, its folder, the stop, and the blocks.
"""
import re
import unittest
from pathlib import Path

SKILLS = Path(__file__).resolve().parent.parent / ".claude" / "plugin" / "skills"
BUILD = SKILLS / "build"
FIX_ROUND = BUILD / "fix-round.md"
FIX = SKILLS / "fix"
VERIFY = SKILLS / "verify"


def text(path: Path) -> str:
    return path.read_text()


class BuildSmokeTest(unittest.TestCase):
    def test_skill_runs_the_smoke_run_before_the_judge(self):
        skill = text(BUILD / "SKILL.md")
        self.assertLess(skill.index("## Step 5: the smoke run"), skill.index("## Step 6: the Judge"))

    def test_skill_names_the_smoke_folder(self):
        skill = text(BUILD / "SKILL.md")
        self.assertIn("evidence/smoke/", skill)
        self.assertIn("smoke.log", skill)
        self.assertIn("pnpm --dir apps/site smoke --out", skill)

    def test_a_red_run_stops_before_the_judge(self):
        self.assertRegex(text(BUILD / "SKILL.md"), r"(?i)red smoke run[^\n]*stop[^\n]*before the Judge")

    def test_a_test_with_no_flow_gets_the_output_of_its_command(self):
        skill = text(BUILD / "SKILL.md")
        self.assertIn("Flow: none", skill)
        self.assertIn("output.txt", skill)

    def test_builder_writes_the_rebuild_list(self):
        skill = text(BUILD / "SKILL.md")
        self.assertIn(".scratch/<feature>/REBUILD.md", skill)
        self.assertIn("- <client> <file> <JSON path>: <reason>", skill)

    def test_judge_reads_only_the_live_boxes_the_evidence_and_the_rebuild_list(self):
        brief = re.search(r"````text\n(You are the Judge.+?)````", text(BUILD / "SKILL.md"), re.S).group(1)
        self.assertIn("evidence/smoke/", brief)
        self.assertIn("REBUILD.md", brief)
        self.assertIn("PLAN.md: <PLAN.md SHA>", brief)
        self.assertNotIn("EVIDENCE.md", brief)


class FixSkillTest(unittest.TestCase):
    def test_skill_names_its_playbook_and_keeps_the_notice(self):
        skill = text(FIX / "SKILL.md")
        self.assertIn("playbook `bug-fix`, pstack 0.15.51", skill.split("## ", 1)[0])
        self.assertIn("Copyright (c) 2026 Lauren Tan", skill)

    def test_pr_body_holds_the_red_and_the_green_output_of_one_command(self):
        skill = text(FIX / "SKILL.md")
        self.assertRegex(skill, r"(?i)failed output[^\n]*before the fix[^\n]*passed output[^\n]*same command")

    def test_a_ui_change_gets_the_smoke_run_of_the_picked_flows(self):
        skill = text(FIX / "SKILL.md")
        self.assertIn("pnpm --dir apps/site pick --base main", skill)
        self.assertIn("pnpm --dir apps/site smoke --out", skill)

    def test_skill_checks_names_and_never_merges(self):
        skill = text(FIX / "SKILL.md")
        self.assertIn("python3 scripts/names.py", skill)
        self.assertNotIn("gh pr merge", skill)


class PartialJudgeTest(unittest.TestCase):
    def some_tests_only(self) -> str:
        judge = text(FIX_ROUND)
        return judge.split("## Some tests only", 1)[1].split("\n## ", 1)[0]

    def test_the_judge_of_a_partial_round_writes_its_own_lines_and_shas(self):
        brief = re.search(r"````text\n(.+?)````", self.some_tests_only(), re.S).group(1)
        self.assertNotIn("Write no file", brief)
        self.assertIn("VERDICTS.md", brief)
        self.assertIn("each SHA line", brief)
        self.assertIn("Change no other line", brief)
        self.assertRegex(brief, r"(?i)do not read the old line")

    def test_no_step_tells_the_orchestrator_to_copy_or_change_a_verdicts_line(self):
        for body in (text(FIX_ROUND), text(BUILD / "SKILL.md")):
            self.assertNotRegex(body, r"(?i)\bcop(y|ies)\b[^\n]*\b(Judge|reply|VERDICTS)")
            self.assertNotRegex(body, r"(?i)orchestrator writes its reply")



class VerifyReportTest(unittest.TestCase):
    def report(self) -> str:
        skill = text(VERIFY / "SKILL.md")
        self.assertLess(skill.index("## Evidence"), skill.index("## The report"))
        return skill.split("## The report", 1)[1].split("\n## ", 1)[0]

    def test_the_report_lists_each_step_of_the_run_in_order(self):
        report = self.report()
        steps = ["bin/verify launch", "bin/verify doctor", "label", "proof file", "bin/verify cleanup"]
        self.assertEqual([report.index(step) for step in steps], sorted(report.index(step) for step in steps))
        for line in ("ok:", "fail:", "skipped:"):
            self.assertIn(line, report)
        self.assertRegex(report, r"(?i)no other context")


if __name__ == "__main__":
    unittest.main()
