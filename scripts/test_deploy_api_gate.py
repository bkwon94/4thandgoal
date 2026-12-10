"""
Tests the path gate of the job deploy-api-build of check.yml: which push to main builds and deploys the API. Each case
commits files to a real git repo in a temp folder, and runs scripts/api_change.py on it, as the gate step does. The base
is the head commit of the last green push run of Check on main. The spec is .scratch/fast-loop/PRD.md.
"""
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
WORKFLOW = (REPO / ".github/workflows/check.yml").read_text()
SCRIPT = REPO / "scripts/api_change.py"
# A real sim file of the last published week. The temp repo publishes it as a file that its parent commit does not hold.
SIM_FILE = sorted(REPO.glob("clients/*/published/*/week-*/sim.json"))[-1]
# A commit hook sets GIT_INDEX_FILE and GIT_DIR. The test repo drops them, so its commands never touch the real index.
GIT_ENV = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")},
           "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}


def job_text(name: str) -> str:
    match = re.search(rf"^  {re.escape(name)}:\n(.*?)(?=^  \S|\Z)", WORKFLOW, re.M | re.S)
    assert match, f"The workflow has no job {name}"
    return match.group(1)


def gate_step() -> str:
    match = re.search(r"^        id: diff\n((?:        .*\n|\n)+?)(?=^      - )", job_text("deploy-api-build"), re.M)
    assert match, "The job deploy-api-build has no step diff"
    return match.group(1)


class ThePathGate(unittest.TestCase):
    """One repo holds each push in order, so the cases compare its commits. Each push is one commit."""

    @classmethod
    def setUpClass(cls):
        temp_dir = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp_dir.cleanup)
        cls.repo = Path(temp_dir.name)
        week = SIM_FILE.parent.relative_to(REPO)
        page = (SIM_FILE.parent / "page.json").read_bytes()
        cls.git("init", "-q", "--template=")
        cls.start = cls.commit({"README.md": b"start\n"})
        cls.api = cls.commit({"apps/api/src/cornerstone_api/what_if.py": b"# change\n"})
        cls.site = cls.commit({"apps/site/app/page.tsx": b"// change\n"})
        cls.sim = cls.commit({f"{week}/sim.json": SIM_FILE.read_bytes(), f"{week}/page.json": page})
        # The image leaves out the season sim.json of the midseason report.
        cls.no_sim = cls.commit({f"{week}/page.json": page + b"\n", f"{week.parent}/sim.json": SIM_FILE.read_bytes()})

    @classmethod
    def git(cls, *args: str) -> str:
        return subprocess.run(["git", *args], cwd=cls.repo, env=GIT_ENV, check=True, capture_output=True,
                              text=True).stdout

    @classmethod
    def commit(cls, files: dict[str, bytes]) -> str:
        for path, data in files.items():
            target = cls.repo / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        cls.git("add", "-A")
        cls.git("-c", "commit.gpgSign=false", "-c", "core.hooksPath=/dev/null", "commit", "-q", "-m", "change")
        return cls.git("rev-parse", "HEAD").strip()

    def gate(self, base: str, head: str) -> str:
        run = subprocess.run([sys.executable, "-B", str(SCRIPT), base, head], cwd=self.repo, env=GIT_ENV,
                             check=True, capture_output=True, text=True)
        # The gate reads a git error as a change, so an error must not pass for api=true.
        self.assertEqual(run.stderr, "")
        return run.stdout.strip()

    def test_a_publish_of_a_new_week_sim_file_deploys_the_api(self):
        self.assertEqual(self.gate(self.site, self.sim), "api=true")

    def test_a_change_to_the_api_deploys_the_api(self):
        self.assertEqual(self.gate(self.start, self.api), "api=true")

    def test_a_publish_with_no_week_sim_file_deploys_nothing(self):
        self.assertEqual(self.gate(self.sim, self.no_sim), "api=false")

    def test_a_change_to_only_the_site_deploys_nothing(self):
        self.assertEqual(self.gate(self.api, self.site), "api=false")

    def test_a_green_push_deploys_an_api_change_of_a_red_push_before_it(self):
        self.assertEqual(self.gate(self.start, self.site), "api=true")

    def test_no_known_green_run_deploys_the_api(self):
        self.assertEqual(self.gate("", self.site), "api=true")

    def test_a_base_that_git_cannot_reach_deploys_the_api(self):
        self.assertEqual(self.gate("0" * 40, self.site), "api=true")


class TheGateStep(unittest.TestCase):
    def test_the_step_takes_its_base_from_the_last_green_push_run_of_check_on_main(self):
        step = " ".join(gate_step().split())
        for part in ("gh run list", "--workflow Check", "--branch main", "--event push", "--status success",
                     "headSha", 'python3 -B scripts/api_change.py "$base" "$HEAD_SHA"'):
            self.assertIn(part, step)
        self.assertNotIn("^", step)

    def test_the_build_job_can_read_the_runs_of_check(self):
        self.assertRegex(job_text("deploy-api-build"), r"\n    permissions:\n(      .*\n)*      actions: read\n")
        self.assertIn("GH_TOKEN: ${{ github.token }}", gate_step())


if __name__ == "__main__":
    unittest.main()
