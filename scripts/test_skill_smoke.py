"""
Tests the skill text of 4ag:build and 4ag:fix for the smoke run and the proof, and of 4ag:verify for the report.
Each case reads the real skill files and checks that they name the smoke run of the CLI, its folder, the stop, and the blocks.
"""
import re
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SKILLS = REPO / ".claude" / "plugin" / "skills"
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
        self.assertIn("bin/verify smoke --out .scratch/<run>/evidence/smoke", skill)
        self.assertIn("bin/verify pick --base <base>", skill)

    def test_the_builder_changes_the_feature_file_of_each_feature_that_it_changes(self):
        brief = re.search(r"```text\n(Read <pstack>.+?)```", text(BUILD / "SKILL.md"), re.S).group(1)
        self.assertRegex(brief, r"Change the feature file in verify-map/features/ of each feature that the section changes\.")
        self.assertIn("bin/verify map check", brief)

    def test_the_fix_round_names_the_evidence_step_of_the_brief(self):
        brief = re.search(r"```text\n(Read <pstack>.+?)```", text(BUILD / "SKILL.md"), re.S).group(1)
        step = re.search(r"as step (\d+) of the builder brief", text(FIX_ROUND)).group(1)
        self.assertRegex(brief, rf"\n{step}\. Record the evidence of each test")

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


class RecordedEvidenceTest(unittest.TestCase):
    OLD = re.compile(r"steps\.json|pnpm (--dir apps/site )?evidence")

    def builder(self) -> str:
        return re.search(r"```text\n(Read <pstack>.+?)```", text(BUILD / "SKILL.md"), re.S).group(1)

    def judge(self) -> str:
        return re.search(r"````text\n(You are the Judge.+?)````", text(BUILD / "SKILL.md"), re.S).group(1)

    def test_the_builder_drives_each_site_test_with_a_recorded_session(self):
        brief = self.builder()
        for words in ("bin/verify launch", "bin/verify browser snapshot", "--record", "--feature", "--entry",
                      "bin/verify browser note --unreachable", "bin/verify run --out", "bin/verify cleanup"):
            self.assertIn(words, brief)

    def test_the_judge_reads_the_session_record_and_blocks_an_unreachable_path(self):
        brief = self.judge()
        self.assertIn("session.txt", brief)
        self.assertIn("Give BLOCKED to a test whose session.txt has an unreachable: line, unless its Then line asks for that line.", brief)

    def test_no_skill_names_the_step_list_or_the_old_evidence_run(self):
        found = [f"{path.relative_to(REPO)}:{number}: {line}" for path in sorted(SKILLS.rglob("*.md"))
                 for number, line in enumerate(path.read_text().splitlines(), start=1) if self.OLD.search(line)]
        self.assertEqual(found, [])

    def test_the_evidence_script_is_gone_from_the_site_package(self):
        self.assertNotIn('"evidence":', (REPO / "apps" / "site" / "package.json").read_text())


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
        self.assertIn("bin/verify pick --base main", skill)
        self.assertIn("bin/verify smoke --out", skill)

    def test_skill_checks_names_and_never_merges(self):
        skill = text(FIX / "SKILL.md")
        self.assertIn("python3 scripts/names.py", skill)
        self.assertNotIn("gh pr merge", skill)


class OldSmokeCommandTest(unittest.TestCase):
    OLD = re.compile(r"pnpm (--dir apps/site )?(smoke|pick)\b")

    def files(self, root: Path = REPO) -> list[Path]:
        claude = root / ".claude"
        folders = [folder for folder in claude.iterdir() if folder.is_dir() and folder.name != "worktrees"]
        skills = sorted(claude.glob("*.md")) + sorted(path for folder in folders for path in folder.rglob("*.md"))
        agents = sorted(root.glob("AGENTS.md")) + sorted((root / "apps").glob("*/AGENTS.md"))
        return skills + agents + sorted((root / "docs" / "agents").rglob("*.md"))

    def test_the_files_skip_the_other_worktrees_of_the_checkout(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            skill = root / ".claude" / "plugin" / "skills" / "fix" / "SKILL.md"
            stale = root / ".claude" / "worktrees" / "x" / ".claude" / "plugin" / "skills" / "fix" / "SKILL.md"
            for path, line in ((skill, "bin/verify smoke --out"), (stale, "pnpm smoke")):
                path.parent.mkdir(parents=True)
                path.write_text(line)
            self.assertEqual(self.files(root), [skill])

    def test_no_skill_file_and_no_agents_file_names_the_pnpm_smoke_or_pick(self):
        found = [f"{path.relative_to(REPO)}:{number}: {line}" for path in self.files()
                 for number, line in enumerate(path.read_text().splitlines(), start=1) if self.OLD.search(line)]
        self.assertEqual(found, [])

    def test_the_old_commands_are_gone_from_the_site_package(self):
        scripts = (REPO / "apps" / "site" / "package.json").read_text()
        self.assertNotIn('"smoke":', scripts)
        self.assertNotIn('"pick":', scripts)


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


class CommentPassTest(unittest.TestCase):
    STEPS = {BUILD / "SKILL.md": ("## Step 4: the builder", "## Step 5: the smoke run"),
             FIX / "SKILL.md": ("## Step 2: the builder", "## Step 3: the smoke run")}

    def builder_step(self, skill: Path) -> str:
        start, end = self.STEPS[skill]
        return text(skill).split(start, 1)[1].split(end, 1)[0]

    def test_each_skill_starts_the_comment_agent_at_the_end_of_its_builder_step(self):
        for skill in self.STEPS:
            with self.subTest(skill=skill.parent.name):
                step = self.builder_step(skill)
                self.assertIn("`pstack:comment-sicko`", step)
                self.assertGreater(step.index("pstack:comment-sicko"), step.index("STUCK"))

    def test_each_comment_pass_keeps_a_docstring_and_a_use_line(self):
        for skill in self.STEPS:
            with self.subTest(skill=skill.parent.name):
                step = self.builder_step(skill)
                self.assertIn("no-comments", step)
                self.assertIn("Python docstring", step)
                self.assertIn("design/use-lines", step)
                self.assertIn("One round only", step)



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


class PropertyRunStepTest:
    CONDITION = "git diff --name-only <base>...HEAD -- apps/site 'packages/*/site' apps/api"

    def step(self) -> str:
        raise NotImplementedError

    def property_lines(self) -> list[str]:
        return [line for line in self.step().splitlines() if "bin/verify property-run" in line]

    def test_the_step_runs_the_property_run_at_the_desktop_size_and_at_the_phone_size(self):
        lines = self.property_lines()
        phone = [line for line in lines if "--width 390 --height 660" in line]
        desktop = [line for line in lines if "--time 3m" in line and "--width" not in line]
        self.assertEqual(len(phone), 1, lines)
        self.assertEqual(len(desktop), 1, lines)
        self.assertLess(self.step().index(desktop[0]), self.step().index(phone[0]))

    def test_the_property_run_comes_after_the_smoke_run(self):
        step = self.step()
        self.assertLess(step.index("bin/verify smoke --out"), step.index("bin/verify property-run"))

    def test_the_property_run_skips_a_diff_with_no_change_of_the_site_or_the_api(self):
        self.assertIn(self.CONDITION.replace("<base>", self.base), self.step())

    def test_a_red_property_run_is_never_run_again_with_no_fix(self):
        step = self.step()
        self.assertIn("bombadil browser inspect", step)
        self.assertRegex(step, r"(?i)second property run with no fix")
        self.assertIn("`Bugs`", step)

    def test_a_red_property_run_goes_on_when_main_has_the_same_fault(self):
        step = self.step()
        self.assertRegex(step, r"If `main` shows the same fault, file it[^\n]*`python3 scripts/queue\.py add`, and tell Brian")
        self.assertRegex(step, rf"Then the {self.unit} goes on")
        self.assertRegex(step, rf"If `main` does not show the fault[^\n]*The {self.unit} stays stopped")

    def test_no_trace_of_a_property_run_goes_in_the_repo(self):
        self.assertRegex(self.step(), r"Never commit [^\n]*run\.trace")


class BuildPropertyRunTest(PropertyRunStepTest, unittest.TestCase):
    base = "<base>"
    unit = "section"

    def step(self) -> str:
        return text(BUILD / "SKILL.md").split("## Step 5: the smoke run", 1)[1].split("\n## ", 1)[0]

    def test_a_red_property_run_stops_the_section_before_the_judge(self):
        self.assertRegex(self.step(), r"(?i)red property run stops the section before the Judge")

    def test_the_pr_body_names_the_fault_that_main_also_has(self):
        self.assertIn("The PR body names the fault that `main` also has", self.step())

    def test_the_build_commits_each_run_log_of_the_property_run(self):
        self.assertIn(".scratch/<run>/evidence/property/", self.step())


class FixPropertyRunTest(PropertyRunStepTest, unittest.TestCase):
    base = "main"
    unit = "run"

    def step(self) -> str:
        return text(FIX / "SKILL.md").split("## Step 3: the smoke run", 1)[1].split("\n## ", 1)[0]

    def test_a_red_property_run_stops_the_run_before_the_pr(self):
        self.assertRegex(self.step(), r"(?i)red property run stops the run before the PR")

    def test_the_pr_body_gets_only_the_last_line_of_each_property_run(self):
        pr = text(FIX / "SKILL.md").split("## Step 4: the PR", 1)[1].split("\n## ", 1)[0]
        self.assertIn("Property run:", pr)
        self.assertRegex(pr, r"last line of each property run")

    def test_the_pr_body_names_the_fault_that_main_also_has_with_no_team_name(self):
        pr = text(FIX / "SKILL.md").split("## Step 4: the PR", 1)[1].split("\n## ", 1)[0]
        self.assertRegex(pr, r"Name the fault that `main` also has[^\n]*no team name")


class PropertyRunAdrTest(unittest.TestCase):
    def test_decision_3_lets_the_section_go_on_when_main_has_the_same_fault(self):
        adr = text(REPO / "docs" / "adr" / "0049-a-property-run-is-a-required-step-of-the-build-and-the-fix.md")
        decision = adr.split("3. **", 1)[1].split("\n4. **", 1)[0]
        self.assertIn("the section or the run of the fix goes on", decision)
        self.assertIn("the section stays stopped", decision)


class VerifyPropertyRunTest(unittest.TestCase):
    def test_the_verify_skill_names_the_property_run_as_a_step_of_build_and_fix(self):
        section = text(VERIFY / "SKILL.md").split("## Property run", 1)[1].split("\n## ", 1)[0]
        self.assertIn("ADR 0049", section)
        self.assertIn("`4ag:build`", section)
        self.assertIn("`4ag:fix`", section)
        self.assertNotIn("Run it by hand", section)


if __name__ == "__main__":
    unittest.main()
