"""
Tests the diff run of Check: a first job writes the selected jobs, each later job runs only when selected, and the gate
passes a skipped job and fails a failed or cancelled one. Each case reads the real workflow, and the gate cases run the
real script of the gate in bash. The spec is .scratch/fast-loop/PRD.md, AT-15, AT-16, and AT-22.
"""
import re
import subprocess
import tempfile
import unittest
from pathlib import Path

from ci_select import JOBS, outputs

REPO = Path(__file__).resolve().parent.parent
WORKFLOW = (REPO / ".github/workflows/check.yml").read_text()
MAKEFILE = (REPO / "Makefile").read_text()


def job_text(name: str) -> str:
    match = re.search(rf"^  {re.escape(name)}:\n(.*?)(?=^  \S|\Z)", WORKFLOW, re.M | re.S)
    assert match, f"The workflow has no job {name}"
    return match.group(1)


def run_block(job: str) -> str:
    block = re.search(r"^        run: \|\n((?:^          .*\n|^\n)+)", job_text(job), re.M).group(1)
    return "\n".join(line[10:] for line in block.splitlines())


def gate(results: str, full: str = "false") -> subprocess.CompletedProcess:
    """Runs the run block of the gate step with the results of the jobs that it needs and the full output of select."""
    return subprocess.run(["bash", "-e", "-c", run_block("check")],
                          env={"RESULTS": results, "FULL": full, "PATH": "/usr/bin:/bin"}, capture_output=True, text=True)


class TheFirstJob(unittest.TestCase):
    def test_the_select_job_runs_the_rule_and_gives_each_of_its_lines_as_a_job_output(self):
        job = job_text("select")
        self.assertIn("python3 -B scripts/ci_select.py", job)
        for name in outputs(REPO, "push", "refs/heads/main", None):
            with self.subTest(name=name):
                self.assertIn(f"      {name}: ${{{{ steps.select.outputs.{name} }}}}\n", job)

    def test_each_selected_job_needs_the_select_job_and_runs_only_when_selected(self):
        for name in JOBS:
            with self.subTest(job=name):
                job = job_text(name)
                self.assertRegex("\n" + job, r"\n    needs: select\n")
                self.assertIn(f"\n    if: needs.select.outputs.{name} == 'true'\n", "\n" + job)

    def test_the_rule_tests_job_needs_the_select_job_and_runs_only_off_a_pull_request(self):
        # AT-14: on a PR, the jobs rule-tests-python and rule-tests-site run the tests, so no job waits for select.
        job = "\n" + job_text("rule-tests")
        self.assertIn("\n    needs: select\n", job)
        self.assertIn("\n    if: github.event_name != 'pull_request' && needs.select.outputs.rule-tests == 'true'\n", job)

    def test_the_select_step_fails_when_the_rule_crashes(self):
        # The runner starts a run block with "bash -e", so a pipe into tee must not hide the exit code of the rule.
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / "scripts").mkdir()
            (Path(folder) / "scripts/ci_select.py").write_text("raise SystemExit(1)\n")
            env = {"EVENT": "pull_request", "GITHUB_OUTPUT": str(Path(folder) / "output"), "PATH": "/usr/bin:/bin"}
            run = subprocess.run(["bash", "-e", "-c", run_block("select")], cwd=folder, env=env, capture_output=True,
                                 text=True)
        self.assertNotEqual(run.returncode, 0, run.stdout + run.stderr)

    def test_the_scripts_job_waits_for_no_job_and_runs_the_slow_tests_only_off_a_pull_request(self):
        # AT-14: the job starts beside the select job. Story 17: a PR runs the scripts lane, which leaves out scripts/slow/.
        job = job_text("scripts")
        self.assertNotIn("needs:", job)
        self.assertRegex(job, r"if: github\.event_name != 'pull_request'\n\s+run: make check-scripts\n")
        self.assertRegex(job, r"if: github\.event_name == 'pull_request'\n\s+run: make check-scripts-lane\n")
        self.assertRegex(job, r"SCRIPTS_LANE_JOBS: 4\n\s+if: github\.event_name == 'pull_request'\n")

    def test_the_make_target_of_the_scripts_lane_runs_the_lane(self):
        target = re.search(r"^check-scripts-lane:.*\n\t(.*)", MAKEFILE, re.M)
        self.assertIsNotNone(target)
        # AT-14: -v names each test, so the CI log names the tracker rule tests of scripts/.
        self.assertIn("$(scripts-lane) -v", target.group(1))
        self.assertIn("python3 -B scripts/scripts_lane.py scripts", MAKEFILE)

    def test_the_site_unit_job_takes_its_base_from_the_select_job(self):
        self.assertIn("BUN_TEST_BASE: ${{ needs.select.outputs.site-unit-base }}", job_text("site-unit"))

    def test_the_rule_tests_job_runs_the_python_tests_and_off_a_pull_request_the_site_tests_of_the_selection(self):
        # A push, such as a weekly publish, runs its site tests here, so a full run starts no rule-tests-site job.
        job = job_text("rule-tests")
        self.assertIn("${{ needs.select.outputs.python-tests }}", job)
        self.assertIn("${{ needs.select.outputs.site-tests }}", job)
        self.assertIn("if: env.SITE_TESTS != ''", job)
        for name in ("rule-tests", "rule-tests-site"):
            self.assertIn("bun test --isolate $(printf '../../%s ' $SITE_TESTS)", job_text(name))

    def test_the_site_rule_tests_job_waits_for_no_job_and_runs_the_select_rule_itself(self):
        # AT-14: the setup of Node, pnpm, and Bun takes about 12 s, so the job starts beside the select job.
        job = job_text("rule-tests-site")
        self.assertNotIn("needs:", job)
        self.assertIn("\n    if: github.event_name == 'pull_request'\n", "\n" + job)
        self.assertEqual(run_block("rule-tests-site"), run_block("select"))
        self.assertIn("fetch-depth: ${{ github.event_name == 'pull_request' && 2 || 1 }}", job)
        self.assertIn("${{ steps.select.outputs.site-tests }}", job)

    def test_the_python_rule_tests_job_waits_for_no_job_and_runs_the_select_rule_itself(self):
        # AT-14: a wait for the select job costs one more runner start, about 10 s of the 30 s of a records-only PR.
        job = job_text("rule-tests-python")
        self.assertNotIn("needs:", job)
        self.assertIn("\n    if: github.event_name == 'pull_request'\n", "\n" + job)
        self.assertEqual(run_block("rule-tests-python"), run_block("select"))
        self.assertIn("fetch-depth: 2", job)
        self.assertIn("PYTHON_TESTS: ${{ steps.select.outputs.python-tests }}", job)
        self.assertIn("pytest -q ${PYTHON_TESTS//apps\/pipeline\//}", job)


class TheGate(unittest.TestCase):
    def test_the_gate_needs_the_select_job_and_each_job_that_it_can_select(self):
        needs = re.search(r"needs: \[(.*)\]", job_text("check")).group(1).split(", ")
        self.assertEqual(sorted(needs), sorted(["select", "scripts", "rule-tests", "rule-tests-python", "rule-tests-site", *JOBS]))

    def test_the_gate_passes_when_the_rule_skips_a_job(self):
        # AT-15.
        run = gate("success success skipped skipped success")
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)

    def test_the_gate_fails_when_a_selected_job_fails_or_is_cancelled(self):
        # AT-16.
        for result in ("failure", "cancelled"):
            with self.subTest(result=result):
                run = gate(f"success skipped {result}")
                self.assertEqual(run.returncode, 1)
                self.assertIn(result, run.stdout)

    def test_the_gate_fails_when_the_select_job_gave_no_selection(self):
        run = gate("success success skipped skipped success", full="")
        self.assertEqual(run.returncode, 1)
        self.assertIn("no selection", run.stdout)

    def test_the_gate_reads_the_full_output_of_the_select_job(self):
        self.assertIn("FULL: ${{ needs.select.outputs.full }}", job_text("check"))

    def test_no_step_of_the_gate_reads_the_last_run_on_main(self):
        # AT-22: a PR can merge while main is red.
        self.assertNotIn("gh ", job_text("check"))
        self.assertNotIn("main_run", WORKFLOW)


if __name__ == "__main__":
    unittest.main()
