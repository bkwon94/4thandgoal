"""
Tests that the deploy builds beside the full run, and that only the upload waits for a green full run.
The build jobs sit in check.yml, so each one runs beside the test jobs. The deploy workflows start from the
workflow_run event of Check, read the build of that run, and upload it. A red Check run then starts no upload.
Each case reads the real workflow files. The spec is .scratch/fast-loop/PRD.md, AT-19, AT-20, and AT-21.
"""
import re
import unittest
from pathlib import Path

WORKFLOWS = Path(__file__).resolve().parent.parent / ".github/workflows"
CHECKOUT = "uses: actions/checkout@"
# The build job in check.yml and the upload command of each deploy workflow.
DEPLOYS = {
    "deploy-sites.yml": ("deploy-sites-build", "wrangler@"),
    "deploy-api.yml": ("deploy-api-build", "flyctl deploy --config"),
}


def jobs(name: str) -> dict[str, str]:
    """The text of each job of a workflow, by the job name."""
    text = (WORKFLOWS / name).read_text().split("\njobs:\n", 1)[1]
    return {match.group(1): match.group(2) for match in re.finditer(r"^  ([\w-]+):\n(.*?)(?=^  \S|\Z)", text, re.M | re.S)}


def job_if(job: str) -> str:
    match = re.search(r"^    if: (?:>-\n)?((?:.*\n)*?)(?=^    \S)", job, re.M)
    return " ".join(match.group(1).split()) if match else ""


class TheBuildBesideTheFullRun(unittest.TestCase):
    def test_each_build_job_needs_no_other_job_so_it_runs_beside_the_tests(self):
        check = jobs("check.yml")
        for build, _ in DEPLOYS.values():
            self.assertIn(build, list(check))
            self.assertNotIn("\n    needs:", "\n" + check[build], build)

    def test_each_build_job_runs_on_a_push_to_main(self):
        check = jobs("check.yml")
        for build, _ in DEPLOYS.values():
            self.assertIn("github.event_name == 'push' && github.ref == 'refs/heads/main'", job_if(check[build]), build)

    def test_the_gate_of_check_does_not_wait_for_a_build(self):
        needs = jobs("check.yml")["check"]
        for build, _ in DEPLOYS.values():
            self.assertNotIn(build, needs)

    def test_each_build_job_keeps_its_build_for_the_deploy(self):
        check = jobs("check.yml")
        for build, _ in DEPLOYS.values():
            self.assertIn("uses: actions/upload-artifact@", check[build], build)


class TheOneCheckout(unittest.TestCase):
    def test_the_deploy_shows_one_checkout_step(self):
        check = jobs("check.yml")
        for name, (build, _) in DEPLOYS.items():
            steps = check[build].count(CHECKOUT) + sum(job.count(CHECKOUT) for job in jobs(name).values())
            self.assertEqual(steps, 1, name)


class TheUploadWaitsForGreen(unittest.TestCase):
    def test_check_holds_no_upload(self):
        text = (WORKFLOWS / "check.yml").read_text()
        for _, upload in DEPLOYS.values():
            self.assertNotIn(upload, text)

    def test_each_upload_runs_only_after_a_green_check_of_a_push(self):
        for name, (_, upload) in DEPLOYS.items():
            uploads = [job for job in jobs(name).values() if upload in job]
            self.assertEqual(len(uploads), 1, name)
            gate = job_if(uploads[0])
            self.assertIn("github.event.workflow_run.conclusion == 'success'", gate, name)
            self.assertIn("github.event.workflow_run.event == 'push'", gate, name)

    def test_each_upload_reads_the_build_of_the_check_run_that_started_it(self):
        for name, (_, upload) in DEPLOYS.items():
            job = next(job for job in jobs(name).values() if upload in job)
            self.assertIn("uses: actions/download-artifact@", job, name)
            self.assertIn("run-id: ${{ github.event.workflow_run.id || github.run_id }}", job, name)


if __name__ == "__main__":
    unittest.main()
