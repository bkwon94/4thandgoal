"""
Tests the rules of the commits of a spec PR in scripts/verdict.py, on temp git repos. Each case runs git, so the file
uses more than 1 second of CPU time and sits in scripts/slow/. See scripts/pr_record.py and ADR 0040.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from test_pr_record import GIT_ENV, JUDGE, rejudge, rule_ids, run  # noqa: E402

PLAN = Path(__file__).resolve().parent.parent / "fixtures" / "verdict" / "plan"


class TheCommitsOfThePr(unittest.TestCase):
    """A temp repo: main holds the feature, and the PR range holds the commits of each case."""

    def setUp(self):
        self.enterContext(mock.patch.dict(os.environ, GIT_ENV, clear=True))
        self.repo = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.repo)
        self.feature = self.repo / ".scratch" / "demo"
        shutil.copytree(JUDGE, self.feature)
        with (self.feature / "ACCEPTANCE.md").open("a") as acceptance:
            acceptance.write("\n## Revisions\n\nNone yet.\n")
        rejudge(self.feature)
        self.git("init", "-q", "-b", "main")
        self.commit("Write the spec")
        self.base = self.git("rev-parse", "HEAD").strip()

    def git(self, *args: str) -> str:
        return subprocess.run(["git", "-C", str(self.repo), *args], capture_output=True, text=True, check=True,
                              env=GIT_ENV).stdout

    def commit(self, message: str) -> None:
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message)

    def edit(self, name: str, old: str, new: str) -> None:
        path = self.feature / name
        self.assertIn(old, path.read_text())
        path.write_text(path.read_text().replace(old, new))

    def judge_round(self, note: str) -> None:
        self.edit("VERDICTS.md", "AT-3: PASS", f"AT-3: PASS {note}")
        rejudge(self.feature)
        self.commit("Record the Test verdicts of the Judge")

    def check(self) -> tuple[int, str]:
        return run(str(self.feature / "ACCEPTANCE.md"), "--verdicts", str(self.feature / "VERDICTS.md"),
                   "--feature", str(self.feature), "--commits", f"{self.base}..HEAD")

    def test_two_judge_rounds_that_each_change_only_verdicts_pass(self):
        self.judge_round("round 1")
        self.judge_round("round 2")
        code, output = self.check()
        self.assertEqual(code, 0, output)

    def test_at_17_verdicts_in_a_shared_commit_is_an_offense(self):
        self.edit("EVIDENCE.md", "at each width.", "at 375 and 1280 px.")
        self.judge_round("after the new evidence")
        sha = self.git("rev-parse", "--short", "HEAD").strip()
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["judge/shared-commit"], output)
        self.assertIn(f"Commit {sha} changes VERDICTS.md and .scratch/demo/EVIDENCE.md.", output)

    def test_at_18_a_third_judge_round_is_an_offense(self):
        for note in ("round 1", "round 2", "round 3"):
            self.judge_round(note)
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["judge/rounds"], output)
        self.assertIn("VERDICTS.md has 3 Judge rounds", output)
        self.assertIn("The limit is 2.", output)

    def change_a_test(self) -> None:
        self.edit("ACCEPTANCE.md", "has a `bye_week` number", "has a `bye_week` number or none")
        self.edit("ACCEPTANCE.md", "None yet.", "- 2026-12-08: AT-1 allows no bye week. Brian approved.")
        self.commit("Change AT-1")

    def test_a_change_of_a_test_starts_a_new_count_of_judge_rounds(self):
        for note in ("round 1", "round 2"):
            self.judge_round(note)
        self.change_a_test()
        self.judge_round("round 3")
        code, output = self.check()
        self.assertEqual(code, 0, output)

    def test_a_third_judge_round_after_a_change_of_a_test_is_an_offense(self):
        self.judge_round("round 1")
        self.change_a_test()
        for note in ("round 2", "round 3", "round 4"):
            self.judge_round(note)
        code, output = self.check()
        self.assertEqual(rule_ids(output), ["judge/rounds"], output)
        self.assertIn("VERDICTS.md has 3 Judge rounds", output)

    def test_at_19_a_changed_then_line_with_no_revision_is_an_offense(self):
        self.edit("ACCEPTANCE.md", "has a `bye_week` number", "has a `bye_week` number or none")
        self.commit("Change AT-1")
        self.judge_round("round 1")
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["acceptance/no-revision"], output)
        self.assertIn("AT-1 changed, and `## Revisions` has no new dated line.", output)
        self.assertIn("add the line `- <date>: <the change>`", output)

    def test_a_changed_then_line_with_a_dated_revision_passes(self):
        self.edit("ACCEPTANCE.md", "has a `bye_week` number", "has a `bye_week` number or none")
        self.edit("ACCEPTANCE.md", "None yet.", "- 2026-12-08: AT-1 allows no bye week. Brian approved.")
        self.commit("Change AT-1")
        self.judge_round("round 1")
        code, output = self.check()
        self.assertEqual(code, 0, output)

    def test_an_acceptance_file_that_the_pr_adds_counts_from_its_first_commit(self):
        self.git("rm", "-q", "-r", ".scratch")
        self.git("commit", "-q", "-m", "Main before the spec")
        self.base = self.git("rev-parse", "HEAD").strip()
        self.git("checkout", "-q", "HEAD~1", "--", ".scratch")
        self.git("rm", "-q", "--cached", ".scratch/demo/VERDICTS.md")
        self.git("commit", "-q", "-m", "Write the spec")
        self.edit("ACCEPTANCE.md", "has a `bye_week` number", "has a `bye_week` number or none")
        self.git("commit", "-q", "-am", "Change AT-1")
        self.judge_round("round 1")
        self.assertEqual(rule_ids(self.check()[1]), ["acceptance/no-revision"])

    def test_a_base_that_the_clone_does_not_hold_stops_with_the_failed_git_read(self):
        self.base = "0" * 40
        with self.assertRaises(SystemExit) as stop:
            self.check()
        self.assertIn(f"git log --reverse --format=%x00%h --name-only {self.base}..HEAD failed", str(stop.exception.code))

    def test_a_feature_outside_a_repo_stops_with_the_failed_git_read(self):
        outside = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, outside)
        with self.assertRaises(SystemExit) as stop:
            run(str(self.feature / "ACCEPTANCE.md"), "--verdicts", str(self.feature / "VERDICTS.md"),
                "--feature", str(outside), "--commits", f"{self.base}..HEAD")
        self.assertIn(f"git rev-parse --show-prefix failed in {outside}", str(stop.exception.code))


    def test_a_section_in_the_ci_layout_counts_the_rounds_after_the_last_change_of_the_plan_file(self):
        plan = self.repo / ".scratch" / "bye-week"
        section = plan / "pr-1"
        section.mkdir(parents=True)
        shutil.copy(PLAN / "PLAN.md", plan / "PLAN.md")
        shutil.copy(PLAN / "VERDICTS.md", section / "VERDICTS.md")
        self.commit("Write the plan")
        base = self.git("rev-parse", "HEAD").strip()
        for note in ("round 1", "round 2", "change", "round 3", "round 4", "round 5"):
            path = plan / "PLAN.md" if note == "change" else section / "VERDICTS.md"
            path.write_text(path.read_text() + f"{note}\n")
            self.commit(note)
        workspace = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, workspace)
        clone = workspace / "head"
        subprocess.run(["git", "clone", "-q", "--no-checkout", str(self.repo), str(clone)], check=True, env=GIT_ENV)
        subprocess.run(["git", "-C", str(clone), "sparse-checkout", "set", "--no-cone", "/.scratch/bye-week/pr-1/"],
                       check=True, env=GIT_ENV)
        subprocess.run(["git", "-C", str(clone), "checkout", "-q", "main"], check=True, env=GIT_ENV)
        self.assertFalse((clone / ".scratch" / "bye-week" / "PLAN.md").exists())
        downloaded = workspace / ".scratch" / "bye-week"
        downloaded.mkdir(parents=True)
        shutil.copy(plan / "PLAN.md", downloaded / "PLAN.md")
        code, output = run(str(downloaded / "PLAN.md"), "--verdicts", str(clone / ".scratch" / "bye-week" / "pr-1" / "VERDICTS.md"),
                           "--feature", str(clone / ".scratch" / "bye-week" / "pr-1"), "--commits", f"{base}..HEAD",
                           "--section", "PR-1")
        self.assertIn("judge/rounds", rule_ids(output), output)
        self.assertIn("VERDICTS.md has 3 Judge rounds after the last change of PLAN.md", output)


if __name__ == "__main__":
    unittest.main()
