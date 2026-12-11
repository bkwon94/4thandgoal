"""
Tests scripts/verdict.py on a plan feature, with PLAN.md and no ACCEPTANCE.md or EVIDENCE.md.
Each case reads its files from scripts/fixtures/verdict/plan/. See ADR 0042.
"""
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import plan_file_rule

HERE = Path(__file__).resolve().parent
PLAN = HERE / "fixtures" / "verdict" / "plan"


class ThePlanFeature(unittest.TestCase):
    """A feature with PLAN.md and no ACCEPTANCE.md. The check reads the tests of the Live boxes and the SHA of PLAN.md."""

    def run_check(self, folder: Path = PLAN, *args: str) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, str(HERE / "verdict.py"), str(folder / "PLAN.md"), "--verdicts", str(folder / "VERDICTS.md"),
             "--evidence", str(folder / "EVIDENCE.md"), *args],
            capture_output=True, text=True, check=False,
        )

    def copy(self) -> Path:
        folder = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, folder)
        shutil.copytree(PLAN, folder, dirs_exist_ok=True)
        return folder

    def test_a_full_pass_needs_no_evidence_file(self):
        self.assertFalse((PLAN / "EVIDENCE.md").exists())
        result = self.run_check()
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertEqual(result.stdout.strip(), "0 offenses. AT-1 and AT-3 have PASS.")

    def test_a_changed_plan_file_is_stale(self):
        folder = self.copy()
        path = folder / "PLAN.md"
        path.write_text(path.read_text().replace("on one line.", "on two lines."))
        result = self.run_check(folder)
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("verdict/stale-plan", result.stdout)
        self.assertIn("PLAN.md is stale", result.stdout)
        self.assertNotIn("verdict/stale-evidence", result.stdout)

    def test_verdicts_that_name_no_sha_of_the_plan_file_fail(self):
        folder = self.copy()
        path = folder / "VERDICTS.md"
        path.write_text("\n".join(line for line in path.read_text().splitlines() if not line.startswith("PLAN.md:")))
        result = self.run_check(folder)
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("VERDICTS.md names no blob SHA of PLAN.md.", result.stdout)

    def test_a_test_of_a_live_box_with_no_line_fails(self):
        folder = self.copy()
        path = folder / "VERDICTS.md"
        path.write_text(path.read_text().replace("AT-3: PASS\n", ""))
        result = self.run_check(folder)
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("PLAN.md:30  verdict/missing", result.stdout)

    def test_the_plan_file_passes_the_plan_file_rule(self):
        found = plan_file_rule.offenses({".scratch/bye-week/PLAN.md": (PLAN / "PLAN.md").read_text()})
        self.assertEqual(found, [], "\n" + "\n".join(map(str, found)))


if __name__ == "__main__":
    unittest.main()
