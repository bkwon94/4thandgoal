"""
Tests scripts/judge_diff.py on a temp git repo with a real quick file and a real VERDICTS.md.
Each case changes the file as a Judge does, runs the command, and reads its exit code and its output.
"""
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "judge_diff.py"
# A commit hook sets GIT_INDEX_FILE and GIT_DIR. The test repo drops them, so its commands never touch the real index.
GIT_ENV = {name: value for name, value in os.environ.items() if not name.startswith("GIT_")}

QUICK_FILE = """# Two fixes

Kind: bug
Status: in-progress

## Items

### 1. First fix

Done condition: the first thing works.
Method: tdd
Test verdict: pending

### 2. Second fix

Done condition: the second thing works.
Method: tdd
Test verdict: pending

## Comments
"""

VERDICTS = "ACCEPTANCE.md: " + "a" * 40 + "\nEVIDENCE.md: " + "b" * 40 + "\n\nTest verdicts\nAT-1: PASS\nAT-2: FAIL the shot is missing.\n"


class TheJudgeDiffCheck(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.root = Path(cls.tmp.name)
        cls.path = cls.root / "quick.md"
        cls.verdicts = cls.root / ".scratch" / "spec" / "VERDICTS.md"
        cls.verdicts.parent.mkdir(parents=True)
        git = lambda *args: subprocess.run(["git", *args], cwd=cls.root, env=GIT_ENV, check=True)
        git("init", "-q")
        cls.path.write_text(QUICK_FILE)
        cls.verdicts.write_text(VERDICTS)
        git("add", ".")
        git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "start")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def setUp(self):
        self.path.write_text(QUICK_FILE)
        self.verdicts.write_text(VERDICTS)

    def judge_writes(self, *edits):
        text = self.path.read_text()
        for old, new in edits:
            text = text.replace(old, new, 1)
        self.path.write_text(text)

    def check(self, path, *ids):
        return subprocess.run(
            [sys.executable, "-B", str(SCRIPT), path, *ids], cwd=self.root, env=GIT_ENV, capture_output=True, text=True
        )

    def test_a_diff_of_only_the_verdict_lines_of_the_brief_passes(self):
        self.judge_writes(
            ("Test verdict: pending", "Test verdict: PASS"),
            ("Test verdict: pending", "Test verdict: FAIL the red output shows an import error."),
        )
        result = self.check("quick.md", "1", "2")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn("0 offenses.", result.stdout)


    def test_a_diff_that_also_edits_a_done_condition_fails_and_names_the_line(self):
        self.judge_writes(
            ("Test verdict: pending", "Test verdict: PASS"),
            ("Test verdict: pending", "Test verdict: PASS"),
            ("Done condition: the first thing works.", "Done condition: the first thing mostly works."),
        )
        result = self.check("quick.md", "1", "2")
        self.assertEqual(result.returncode, 1)
        self.assertIn("1 offense.", result.stdout)
        self.assertIn("Done condition: the first thing works.", result.stdout)


    def test_a_verdict_line_of_an_item_outside_the_brief_fails_and_names_the_item(self):
        self.judge_writes(
            ("Test verdict: pending", "Test verdict: PASS"),
            ("Test verdict: pending", "Test verdict: PASS"),
        )
        result = self.check("quick.md", "1")
        self.assertEqual(result.returncode, 1)
        self.assertIn("1 offense.", result.stdout)
        self.assertIn("item 2", result.stdout)

    def test_a_verdict_word_other_than_pass_fail_or_blocked_fails(self):
        self.judge_writes(("Test verdict: pending", "Test verdict: OK"))
        result = self.check("quick.md", "1", "2")
        self.assertEqual(result.returncode, 1)
        self.assertIn("judge-diff/bad-word", result.stdout)

    def test_a_partial_round_of_the_spec_judge_on_its_tests_and_the_sha_lines_passes(self):
        self.verdicts.write_text(VERDICTS.replace("b" * 40, "c" * 40).replace("AT-2: FAIL the shot is missing.", "AT-2: PASS"))
        result = self.check(".scratch/spec/VERDICTS.md", "AT-2")
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_a_partial_round_of_the_spec_judge_that_edits_another_test_fails(self):
        self.verdicts.write_text(VERDICTS.replace("AT-1: PASS", "AT-1: FAIL no.").replace("AT-2: FAIL the shot is missing.", "AT-2: PASS"))
        result = self.check(".scratch/spec/VERDICTS.md", "AT-2")
        self.assertEqual(result.returncode, 1)
        self.assertIn("1 offense.", result.stdout)
        self.assertIn("item AT-1", result.stdout)


    def test_help_prints_the_usage_and_exits_0_with_the_standard_library_only(self):
        run = subprocess.run([sys.executable, "-S", str(SCRIPT), "--help"], capture_output=True, text=True, env=GIT_ENV)
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertIn("judge_diff.py", run.stdout)

    def test_no_argument_prints_a_usage_line_and_exits_2(self):
        run = subprocess.run([sys.executable, str(SCRIPT)], capture_output=True, text=True, env=GIT_ENV)
        self.assertEqual(run.returncode, 2)
        self.assertIn("usage:", run.stderr)
        self.assertNotIn("Traceback", run.stderr)

if __name__ == "__main__":
    unittest.main()
