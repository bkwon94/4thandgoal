"""
Tests the runner of the scripts lane in scripts/scripts_lane.py on test files in a temp folder.
The limit is cut to 0.05 seconds of CPU time, so the slow fixture burns only 0.15 seconds of CPU time.
"""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

LANE = Path(__file__).resolve().parent / "scripts_lane.py"
PASS = "import unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n        pass\n"
SLOW = (
    "import time, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n"
    "        start = time.process_time()\n        while time.process_time() - start < 0.15:\n            pass\n"
)
CHILD = (
    "import subprocess, sys, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n"
    "        subprocess.run([sys.executable, '-c', 'import time\\nstart = time.process_time()\\n"
    "while time.process_time() - start < 0.15: pass'], check=True)\n"
)
SLEEPY = "import time, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n        time.sleep(0.15)\n"
PID = (
    "import os, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n"
    "        open(os.path.join(os.path.dirname(__file__), f'pid-{os.getpid()}'), 'w').close()\n"
)
FAIL = "import unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n        self.fail('no')\n"


class TheScriptsLane(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder = Path(self.tmp.name)

    def write(self, name: str, text: str) -> None:
        (self.folder / name).write_text(text)

    def lane(self, jobs: int = 1, limit: str = "0.05") -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, "-B", str(LANE), str(self.folder), "--limit", limit, "-v"], capture_output=True, text=True,
            env={**os.environ, "SCRIPTS_LANE_JOBS": str(jobs)},
        )

    def test_a_slow_file_outside_the_list_is_an_offense_with_its_time(self):
        self.write("test_one.py", PASS)
        self.write("test_busy.py", SLOW)
        result = self.lane()
        self.assertEqual(result.returncode, 1)
        self.assertIn("1 offense.", result.stdout)
        self.assertRegex(result.stdout, r"test_busy\.py:1  scripts/slow-test\n  test_busy\.py uses 0\.\d\d s of CPU time")
        self.assertIn("Rule:", result.stdout)
        self.assertIn("Fix:", result.stdout)

    def test_the_cpu_time_of_a_child_process_counts(self):
        self.write("test_parent.py", CHILD)
        result = self.lane()
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("test_parent.py uses", result.stdout)

    def test_a_file_that_sleeps_with_low_cpu_use_is_no_offense(self):
        self.write("test_sleepy.py", SLEEPY)
        result = self.lane()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_the_lane_does_not_run_the_folder_for_slow_tests(self):
        self.write("test_one.py", PASS)
        (self.folder / "slow").mkdir()
        self.write("slow/test_busy.py", SLOW)
        result = self.lane()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Ran 1 test", result.stderr)

    def test_a_failed_test_fails_the_lane(self):
        self.write("test_one.py", FAIL)
        result = self.lane()
        self.assertEqual(result.returncode, 1)
        self.assertIn("FAILED", result.stderr)

    def test_the_lane_with_jobs_runs_the_files_apart_and_keeps_each_offense_and_failure(self):
        # AT-14: CI runs the files on the 4 CPUs of a runner, so the scripts job of a records-only PR ends sooner.
        # A limit of 0 makes each file an offense, so the case burns no CPU time to show that an offense comes back.
        self.write("test_fail.py", FAIL)
        self.write("test_pid_a.py", PID)
        self.write("test_pid_b.py", PID)
        result = self.lane(jobs=2, limit="0")
        self.assertEqual(result.returncode, 1)
        self.assertIn("3 offenses.", result.stdout)
        self.assertIn("test_pid_b.py uses", result.stdout)
        self.assertIn("Ran 3 tests", result.stderr)
        self.assertIn("FAILED (failures=1, errors=0)", result.stderr)
        self.assertIn("AssertionError: no", result.stderr)
        self.assertLess(result.stderr.index("(test_fail.T.test_x)"), result.stderr.index("(test_pid_a.T.test_x)"))
        self.assertEqual(len(list(self.folder.glob("pid-*"))), 2)

    def test_the_lane_runs_each_file_in_its_own_process_only_with_jobs(self):
        for name in ("a", "b"):
            self.write(f"test_{name}.py", PID)
        result = self.lane()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(len(list(self.folder.glob("pid-*"))), 1)


if __name__ == "__main__":
    unittest.main()
