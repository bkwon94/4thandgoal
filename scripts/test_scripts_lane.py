"""
Tests the runner of the scripts lane in scripts/scripts_lane.py on test files in a temp folder.
The limit is cut to 0.05 seconds of CPU time, so the slow fixture burns only 0.1 seconds of CPU time.
Each run of the lane starts a child Python process, so the tests of one class share one run.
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
    "        start = time.process_time()\n        while time.process_time() - start < 0.1:\n            pass\n"
)
CHILD = (
    "import subprocess, sys, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n"
    "        subprocess.run([sys.executable, '-c', 'import time\\nstart = time.process_time()\\n"
    "while time.process_time() - start < 0.1: pass'], check=True)\n"
)
SLEEPY = "import time, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n        time.sleep(0.15)\n"
PID = (
    "import os, unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n"
    "        open(os.path.join(os.path.dirname(__file__), f'pid-{os.getpid()}'), 'w').close()\n"
)
FAIL = "import unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n        self.fail('no')\n"


class ALaneRun(unittest.TestCase):
    files: dict[str, str] = {}
    jobs = 1
    limit = "0.05"

    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.folder = Path(tmp.name)
        for name, text in cls.files.items():
            (cls.folder / name).parent.mkdir(exist_ok=True)
            (cls.folder / name).write_text(text)
        cls.result = subprocess.run(
            [sys.executable, "-B", str(LANE), str(cls.folder), "--limit", cls.limit, "-v"], capture_output=True, text=True,
            env={**os.environ, "SCRIPTS_LANE_JOBS": str(cls.jobs)},
        )


class AQuietLane(ALaneRun):
    files = {"test_sleepy.py": SLEEPY, "test_pid_a.py": PID, "test_pid_b.py": PID, "slow/test_busy.py": SLOW}

    def test_a_file_that_sleeps_with_low_cpu_use_is_no_offense(self):
        self.assertEqual(self.result.returncode, 0, self.result.stdout + self.result.stderr)
        self.assertNotIn("offense", self.result.stdout)

    def test_the_lane_does_not_run_the_folder_for_slow_tests(self):
        self.assertIn("Ran 3 tests", self.result.stderr)
        self.assertNotIn("test_busy", self.result.stdout + self.result.stderr)

    def test_the_lane_runs_each_file_in_its_own_process_only_with_jobs(self):
        self.assertEqual(len(list(self.folder.glob("pid-*"))), 1)


class AFailedTest(ALaneRun):
    files = {"test_one.py": FAIL}

    def test_a_failed_test_fails_the_lane(self):
        self.assertEqual(self.result.returncode, 1)
        self.assertIn("FAILED", self.result.stderr)


class ABusyLane(ALaneRun):
    files = {"test_one.py": PASS, "test_busy.py": SLOW, "test_parent.py": CHILD}

    def test_a_slow_file_outside_the_list_is_an_offense_with_its_time(self):
        self.assertEqual(self.result.returncode, 1)
        self.assertIn("2 offenses.", self.result.stdout)
        self.assertRegex(
            self.result.stdout, r"test_busy\.py:1  scripts/slow-test\n  test_busy\.py uses 0\.\d\d s of CPU time"
        )
        self.assertIn("Rule:", self.result.stdout)
        self.assertIn("Fix:", self.result.stdout)

    def test_the_cpu_time_of_a_child_process_counts(self):
        self.assertIn("test_parent.py uses", self.result.stdout, self.result.stdout + self.result.stderr)
        self.assertNotIn("test_one.py uses", self.result.stdout)


class TheLaneWithJobs(ALaneRun):
    # AT-14: CI runs the files on the 4 CPUs of a runner, so the scripts job of a records-only PR ends sooner.
    # A limit of 0 makes each file an offense, so the case burns no CPU time to show that an offense comes back.
    files = {"test_fail.py": FAIL, "test_pid_a.py": PID, "test_pid_b.py": PID}
    jobs = 2
    limit = "0"

    def test_the_lane_with_jobs_runs_the_files_apart_and_keeps_each_offense_and_failure(self):
        result = self.result
        self.assertEqual(result.returncode, 1)
        self.assertIn("3 offenses.", result.stdout)
        self.assertIn("test_pid_b.py uses", result.stdout)
        self.assertIn("Ran 3 tests", result.stderr)
        self.assertIn("FAILED (failures=1, errors=0)", result.stderr)
        self.assertIn("AssertionError: no", result.stderr)
        self.assertLess(result.stderr.index("(test_fail.T.test_x)"), result.stderr.index("(test_pid_a.T.test_x)"))
        self.assertEqual(len(list(self.folder.glob("pid-*"))), 2)


if __name__ == "__main__":
    unittest.main()
