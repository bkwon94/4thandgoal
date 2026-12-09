"""
Tests the runner of the scripts lane in scripts/scripts_lane.py on test files in a temp folder.
The limit is cut to 0.05 seconds of CPU time, so the slow fixture burns only 0.15 seconds of CPU time.
"""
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
FAIL = "import unittest\nclass T(unittest.TestCase):\n    def test_x(self):\n        self.fail('no')\n"


class TheScriptsLane(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder = Path(self.tmp.name)

    def write(self, name: str, text: str) -> None:
        (self.folder / name).write_text(text)

    def lane(self) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, "-B", str(LANE), str(self.folder), "--limit", "0.05"], capture_output=True, text=True,
        )

    def test_a_fast_file_and_a_slow_file_in_the_list_pass(self):
        self.write("test_one.py", PASS)
        self.write("test_queue.py", SLOW)
        result = self.lane()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Ran 2 tests", result.stderr)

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


if __name__ == "__main__":
    unittest.main()
