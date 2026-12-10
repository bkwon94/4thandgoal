"""
Tests that CI runs the API tests in a matrix of 3 shards, as it runs the parallel pipeline tests in shards.
Each case reads the real workflow and asks the real Makefile what each job runs.
"""
import re
import subprocess
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
WORKFLOW = (REPO / ".github/workflows/check.yml").read_text()


def job_text(name: str) -> str:
    match = re.search(rf"^  {re.escape(name)}:\n(.*?)(?=^  \S|\Z)", WORKFLOW, re.M | re.S)
    assert match, f"The workflow has no job {name}"
    return match.group(1)


def dry_run(target: str) -> list[str]:
    """The commands of a target of the API Makefile. make -n runs none of them."""
    command = ["make", "--no-print-directory", "-n", target]
    output = subprocess.run(command, cwd=REPO / "apps/api", capture_output=True, text=True, check=True).stdout
    return output.splitlines()


class TheApiJobs(unittest.TestCase):
    def test_the_api_job_runs_one_target_per_shard_of_its_matrix(self):
        job = job_text("api")
        shards = re.search(r"shard: \[(.*)\]", job).group(1).split(", ")
        self.assertEqual(shards, ["1", "2", "3"])
        self.assertIn("make check-api-${{ matrix.shard }}", job)
        for shard in shards:
            self.assertIn(f"PYTEST_SHARD={shard}/{len(shards)} ", "\n".join(dry_run(f"check-{shard}")))

    def test_the_shards_run_the_full_check_once_and_lint_and_typecheck_only_in_shard_1(self):
        def unsharded(target):
            return [re.sub(r"PYTEST_SHARD=\S+ ", "", line) for line in dry_run(target)]

        whole = unsharded("check")
        self.assertEqual(unsharded("check-1"), whole)
        for shard in ("2", "3"):
            with self.subTest(shard=shard):
                self.assertEqual(unsharded(f"check-{shard}"), [line for line in whole if "pytest" in line])

    def test_the_root_makefile_has_one_target_per_shard(self):
        for shard in ("1", "2", "3"):
            command = ["make", "--no-print-directory", "-n", f"check-api-{shard}"]
            output = subprocess.run(command, cwd=REPO, capture_output=True, text=True, check=True).stdout
            self.assertIn(f"make -C apps/api check-{shard}", output)


if __name__ == "__main__":
    unittest.main()
