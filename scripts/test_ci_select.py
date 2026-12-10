"""
Tests scripts/ci_select.py: the jobs that the first job of Check selects for an event and its changed paths.
Each case reads the real workspace of the repo. The spec is .scratch/fast-loop/PRD.md, AT-9, AT-11, AT-14, and AT-18.
"""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

from ci_select import JOBS, outputs

REPO = Path(__file__).resolve().parent.parent
MAIN = "refs/heads/main"


class ThePullRequest(unittest.TestCase):
    def test_a_site_fix_selects_the_site_unit_job_with_a_changed_base_and_no_python_job(self):
        found = outputs(REPO, "pull_request", "refs/pull/9/merge", ["apps/site/src/lib/config.ts"])
        self.assertEqual({job: found[job] for job in ("site-unit", "site-browser", "pipeline-parallel", "api")},
                         {"site-unit": "true", "site-browser": "false", "pipeline-parallel": "false", "api": "false"})
        self.assertEqual(found["site-unit-base"], "HEAD^1")

    def test_a_records_only_pr_selects_no_job_and_runs_the_tracker_rule_tests(self):
        # AT-14.
        found = outputs(REPO, "pull_request", "refs/pull/9/merge", [".scratch/fast-loop/issues/05-diff-run.md"])
        self.assertEqual([job for job in JOBS if found[job] == "true"], [])
        self.assertEqual(found["rule-tests"], "true")
        self.assertIn("apps/pipeline/tests/test_rule_tracker.py", found["python-tests"].split())
        self.assertIn("apps/site/src/tracker-rule.test.ts", found["site-tests"].split())

    def test_a_pr_of_the_glossary_selects_nothing(self):
        found = outputs(REPO, "pull_request", "refs/pull/9/merge", ["GLOSSARY.md"])
        self.assertEqual([name for name in JOBS + ("rule-tests",) if found[name] == "true"], [])

    def test_a_selected_job_runs_the_single_tests_of_its_member_so_rule_tests_skips_them(self):
        found = outputs(REPO, "pull_request", "refs/pull/9/merge", [".scratch/a.md", "apps/pipeline/src/cornerstone/cli.py"])
        self.assertEqual(found["python-tests"], "")
        self.assertIn("apps/site/src/tracker-rule.test.ts", found["site-tests"].split())

    def test_a_fixture_of_the_fixed_sites_runs_the_whole_site_unit_suite_with_no_base(self):
        found = outputs(REPO, "pull_request", "refs/pull/9/merge",
                        ["apps/site/src/fixtures/sites/cpc/public/2026/rankings.json"])
        self.assertEqual((found["site-unit"], found["site-unit-base"], found["site-tests"]), ("true", "", ""))

    def test_a_shared_file_selects_every_job(self):
        found = outputs(REPO, "pull_request", "refs/pull/9/merge", ["uv.lock"])
        self.assertEqual({found[job] for job in JOBS}, {"true"})
        self.assertEqual((found["full"], found["rule-tests"], found["site-unit-base"]), ("true", "false", ""))


class TheFullRun(unittest.TestCase):
    def test_a_push_to_main_selects_every_job_even_for_a_record(self):
        # AT-18.
        for files in (["GLOSSARY.md"], ["apps/site/src/lib/config.ts"]):
            with self.subTest(files=files):
                found = outputs(REPO, "push", MAIN, files)
                self.assertEqual({found[job] for job in JOBS}, {"true"})
                self.assertEqual((found["full"], found["rule-tests"]), ("true", "false"))

    def test_a_dispatch_and_a_diff_that_git_cannot_list_select_every_job(self):
        for event, files in (("workflow_dispatch", ["GLOSSARY.md"]), ("pull_request", None), ("push", None)):
            with self.subTest(event=event, files=files):
                self.assertEqual(outputs(REPO, event, MAIN, files)["full"], "true")

    def test_a_weekly_publish_gets_the_select_rule(self):
        # AT-9, with the paths of the publish commit 7c0c71ae "Week 11".
        found = outputs(REPO, "push", MAIN, ["clients/norcal/published/2026/week-11/sim.json",
                                             "clients/norcal/published/2026/week-11/topics.json"])
        self.assertEqual(found["full"], "false")
        self.assertEqual([job for job in JOBS if found[job] == "true"], ["site-browser", "pipeline-parallel",
                                                                          "pipeline-serial", "api"])
        self.assertIn("apps/site/src/lib/data/published-files.test.ts", found["site-tests"].split())

    def test_a_publish_that_writes_build_gets_the_select_rule(self):
        found = outputs(REPO, "push", MAIN, ["clients/cpc/build/2026/week-13/page.json"])
        self.assertEqual(found["full"], "false")
        self.assertEqual([job for job in JOBS if found[job] == "true"], ["pipeline-parallel", "pipeline-serial"])

    def test_a_publish_with_one_more_path_gets_a_full_run(self):
        found = outputs(REPO, "push", MAIN, ["clients/norcal/published/2026/week-11/sim.json", "GLOSSARY.md"])
        self.assertEqual(found["full"], "true")


class TheCommand(unittest.TestCase):
    """The command reads the diff of a temp repo, because the shallow clone of CI holds no commit of the history."""

    ENV = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}

    def setUp(self):
        self.repo = Path(self.enterContext(tempfile.TemporaryDirectory()))

    def git(self, *args: str) -> None:
        subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgSign=false",
                        "-c", "core.hooksPath=/dev/null", *args], cwd=self.repo, env=self.ENV, check=True,
                       capture_output=True)

    def commit(self, *paths: str) -> None:
        for path in paths:
            (self.repo / path).parent.mkdir(parents=True, exist_ok=True)
            (self.repo / path).write_text("{}\n")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "change")

    def run_select(self, *args: str) -> dict[str, str]:
        output = subprocess.run(["python3", "-B", str(REPO / "scripts/ci_select.py"), *args], cwd=self.repo,
                                env=self.ENV, check=True, capture_output=True, text=True).stdout
        return dict(line.split("=", 1) for line in output.splitlines())

    def test_the_command_prints_one_output_line_per_name_for_a_publish_commit(self):
        # AT-9: the paths of the publish commit 7c0c71ae "Week 11", which change only files under clients/.
        self.git("init", "-q", "--template=")
        self.commit("README.md")
        self.commit("clients/norcal/published/2026/week-11/sim.json", "clients/norcal/published/2026/week-11/topics.json")
        found = self.run_select("push", MAIN, "HEAD^", "HEAD")
        self.assertEqual((found["full"], found["site-unit"], found["site-browser"]), ("false", "false", "true"))

    def test_a_base_that_git_does_not_know_gives_a_full_run(self):
        self.git("init", "-q", "--template=")
        self.commit("README.md")
        self.assertEqual(self.run_select("push", MAIN, "0" * 40)["full"], "true")


if __name__ == "__main__":
    unittest.main()
