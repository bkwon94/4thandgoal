"""
Tests the first job of the Rerun and Rebuild workflows. Both run on each PR to main, and gh pr checks --watch waits on
them, so they set the time until a PR can merge. A first job reads the scope of the diff from a checkout of the scripts
only, and the heavy job runs only when the scope selects it. So a records-only PR pays no full checkout.
Each case reads the real workflow. The spec is .scratch/fast-loop/PRD.md, ticket 14.
"""
import re
import unittest
from pathlib import Path

WORKFLOWS = Path(__file__).resolve().parent.parent / ".github" / "workflows"
# Each workflow, its heavy job, the folder of its scripts from main, and the check of scripts/scope.py that it needs.
SIDE_RUNS = {"rerun.yml": ("rerun", "rerun-main", "rerun"), "rebuild.yml": ("render-diff", "base", "rebuild")}


def job_text(workflow: str, name: str) -> str:
    match = re.search(rf"^  {re.escape(name)}:\n(.*?)(?=^  \S|\Z)", workflow, re.M | re.S)
    assert match, f"The workflow has no job {name}"
    return match.group(1)


class TheFirstJob(unittest.TestCase):
    def test_the_select_job_checks_out_only_the_scripts_and_the_two_commits_of_the_merge(self):
        for name in SIDE_RUNS:
            with self.subTest(workflow=name):
                job = job_text((WORKFLOWS / name).read_text(), "select")
                self.assertIn("fetch-depth: 2", job)
                self.assertNotIn("/*", job)
                self.assertNotIn("fetch-depth: 0", job)

    def test_the_select_job_reads_the_scope_of_the_merge_with_the_script_of_main(self):
        for name, (_, folder, check) in SIDE_RUNS.items():
            with self.subTest(workflow=name):
                job = job_text((WORKFLOWS / name).read_text(), "select")
                self.assertIn("ref: ${{ github.event.repository.default_branch }}", job)
                self.assertIn(f"python3 -B {folder}/scripts/scope.py HEAD^1 HEAD", job)
                self.assertIn(f'*" {check} "*)', job)
                self.assertIn("run: ${{ steps.scope.outputs.run }}", job)

    def test_the_heavy_job_runs_only_when_the_select_job_selects_it(self):
        for name, (heavy, _, _) in SIDE_RUNS.items():
            with self.subTest(workflow=name):
                job = "\n" + job_text((WORKFLOWS / name).read_text(), heavy)
                self.assertIn("\n    needs: select\n", job)
                self.assertIn("\n    if: needs.select.outputs.run == 'true'\n", job)
                self.assertNotIn("scope.py", job)


if __name__ == "__main__":
    unittest.main()
