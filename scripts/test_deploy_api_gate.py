"""
Tests the path gate of the job deploy-api-build of check.yml: which push to main builds and deploys the API. Each case commits files to a real git repo in
a temp folder, and runs the script of the gate step of the real workflow on that commit.
"""
import os
import re
import subprocess
import tempfile
import textwrap
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
WORKFLOW = (REPO / ".github/workflows/check.yml").read_text()
# A real sim file of the last published week. The temp repo publishes it as a file that its parent commit does not hold.
SIM_FILE = sorted(REPO.glob("clients/*/published/*/week-*/sim.json"))[-1]
# A commit hook sets GIT_INDEX_FILE and GIT_DIR. The test repo drops them, so its commands never touch the real index.
GIT_ENV = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")},
           "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}


def gate_script() -> str:
    """The run block of the step diff, as the runner gets it."""
    match = re.search(r"^        id: diff\n(?:.*\n)*?        run: \|\n((?:          .*\n|\n)+)", WORKFLOW, re.M)
    assert match, "The workflow has no step diff with a run block"
    return textwrap.dedent(match.group(1))


class ThePathGate(unittest.TestCase):
    def setUp(self):
        temp_dir = tempfile.TemporaryDirectory()
        self.addCleanup(temp_dir.cleanup)
        self.repo = Path(temp_dir.name) / "repo"
        self.output = Path(temp_dir.name) / "output"
        self.repo.mkdir()
        self.git("init", "-q", "--template=")
        self.commit({"README.md": b"start\n"})

    def git(self, *args: str) -> str:
        return subprocess.run(["git", *args], cwd=self.repo, env=GIT_ENV, check=True, capture_output=True,
                              text=True).stdout

    def commit(self, files: dict[str, bytes]) -> None:
        for path, data in files.items():
            target = self.repo / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        self.git("add", "-A")
        self.git("-c", "commit.gpgSign=false", "-c", "core.hooksPath=/dev/null", "commit", "-q", "-m", "change")

    def gate(self, files: dict[str, bytes]) -> str:
        """The output of the gate for a push whose last commit adds the files."""
        self.commit(files)
        env = {**GIT_ENV, "HEAD_SHA": self.git("rev-parse", "HEAD").strip(), "GITHUB_OUTPUT": str(self.output)}
        # The runner starts a run block with "bash -e".
        run = subprocess.run(["bash", "-e", "-c", gate_script()], cwd=self.repo, env=env, check=True,
                             capture_output=True, text=True)
        # The gate reads a git error as a change, so an error must not pass for api=true.
        self.assertEqual(run.stderr, "")
        return self.output.read_text().strip()

    def test_a_publish_of_a_new_week_sim_file_deploys_the_api(self):
        week = SIM_FILE.parent.relative_to(REPO)
        self.assertEqual(self.gate({f"{week}/sim.json": SIM_FILE.read_bytes(),
                                    f"{week}/page.json": (SIM_FILE.parent / "page.json").read_bytes()}), "api=true")

    def test_a_change_to_the_api_deploys_the_api(self):
        self.assertEqual(self.gate({"apps/api/src/cornerstone_api/what_if.py": b"# change\n"}), "api=true")

    def test_a_publish_with_no_week_sim_file_deploys_nothing(self):
        week = SIM_FILE.parent.relative_to(REPO)
        # The image leaves out the season sim.json of the midseason report.
        self.assertEqual(self.gate({f"{week}/page.json": (SIM_FILE.parent / "page.json").read_bytes(),
                                    f"{week.parent}/sim.json": SIM_FILE.read_bytes()}), "api=false")

    def test_a_change_to_only_the_site_deploys_nothing(self):
        self.assertEqual(self.gate({"apps/site/app/page.tsx": b"// change\n"}), "api=false")


if __name__ == "__main__":
    unittest.main()
