"""
Tests the skill text of 4ag:build and 4ag:quick for the smoke run (AT-12, AT-13).
Each case reads the real skill files and checks that they name the smoke run, its folder, the stop, and the blocks.
"""
import re
import unittest
from pathlib import Path

SKILLS = Path(__file__).resolve().parent.parent / ".claude" / "plugin" / "skills"
BUILD = SKILLS / "build"
REVIEW = SKILLS / "review"
QUICK = SKILLS / "quick"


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


class QuickSmokeTest(unittest.TestCase):
    def test_format_names_the_smoke_block_and_the_rebuild_block(self):
        fmt = text(QUICK / "format.md")
        self.assertRegex(fmt, r"(?m)^Smoke:")
        self.assertRegex(fmt, r"(?m)^Rebuild:")

    def test_rebuild_block_lines_have_the_shape_that_the_rebuild_check_reads(self):
        fmt = text(QUICK / "format.md")
        self.assertIn("- <client> <file> <JSON path>: <reason>", fmt)

    def test_judge_brief_asks_the_third_question(self):
        judge = text(QUICK / "judge.md")
        self.assertIn("Does the smoke run show the changed flow at work?", judge)

    def test_quick_judge_gets_the_rebuild_block_and_output(self):
        judge = text(QUICK / "judge.md")
        self.assertIn("`Rebuild:` block", judge)
        self.assertIn("output of the rebuild run", judge)

    def test_quick_judge_gets_the_paths_of_the_smoke_files(self):
        judge = text(QUICK / "judge.md")
        self.assertIn("the path of `smoke.log` and the path of each shot", judge)
        self.assertIn("Also open the `smoke.log` file", judge)

    def test_skill_runs_the_smoke_run_before_the_quick_judge(self):
        skill = text(QUICK / "SKILL.md")
        self.assertLess(skill.index("## Step 7: the smoke run"), skill.index("## Step 8: the quick Judge"))


class PartialJudgeTest(unittest.TestCase):
    def some_tests_only(self) -> str:
        judge = text(REVIEW / "judge.md")
        return judge.split("### Some tests only", 1)[1].split("\n### ", 1)[0]

    def test_the_judge_of_a_partial_round_writes_its_own_lines_and_shas(self):
        brief = re.search(r"````text\n(.+?)````", self.some_tests_only(), re.S).group(1)
        self.assertNotIn("Write no file", brief)
        self.assertIn("VERDICTS.md", brief)
        self.assertIn("two SHA lines", brief)
        self.assertIn("Change no other line", brief)
        self.assertRegex(brief, r"(?i)do not read the old line")

    def test_no_step_tells_the_orchestrator_to_copy_or_change_a_verdicts_line(self):
        for body in (text(REVIEW / "judge.md"), text(BUILD / "SKILL.md")):
            self.assertNotRegex(body, r"(?i)\bcop(y|ies)\b[^\n]*\b(Judge|reply|VERDICTS)")
            self.assertNotRegex(body, r"(?i)orchestrator writes its reply")


if __name__ == "__main__":
    unittest.main()
