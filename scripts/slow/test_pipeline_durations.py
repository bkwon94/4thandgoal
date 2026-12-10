"""
Tests that each pytest call of the pipeline targets that CI runs prints the 10 slowest tests, so the CI log gives the
time of each slow pipeline test. The spec is .scratch/fast-loop/PRD.md, AT-26.
"""
import subprocess
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent


def pytest_lines(target: str) -> list[str]:
    command = ["make", "--no-print-directory", "-n", target]
    output = subprocess.run(command, cwd=REPO / "apps/pipeline", capture_output=True, text=True, check=True).stdout
    return [line for line in output.splitlines() if " pytest " in line]


class TheDurations(unittest.TestCase):
    def test_each_pytest_call_of_a_ci_target_prints_the_10_slowest_tests(self):
        for target in ("check-parallel-1", "check-parallel-2", "check-parallel-3", "check-parallel-4", "check-serial"):
            with self.subTest(target=target):
                lines = pytest_lines(target)
                self.assertEqual(len(lines), 1, lines)
                self.assertIn(" --durations=10", lines[0])


if __name__ == "__main__":
    unittest.main()
