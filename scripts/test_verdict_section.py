"""
Tests scripts/verdict.py on one section of a plan file, and the verdict workflow that finds the section from the branch.
A plan with more than one section gets one PR per section, on the branch <feature>-pr-<n>. See ADR 0042.
"""
import contextlib
import io
import shutil
import tempfile
import unittest
from pathlib import Path

import verdict

HERE = Path(__file__).resolve().parent
PLAN = HERE / "fixtures" / "verdict" / "plan" / "PLAN.md"
WORKFLOW = (HERE.parent / ".github" / "workflows" / "verdict.yml").read_text()


class TheSectionFlag(unittest.TestCase):
    """--section PR-<n> limits the tests to the Live box of that section. The SHA of the whole plan file still counts."""

    def setUp(self):
        self.folder = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.folder)
        self.plan = self.folder / "PLAN.md"
        shutil.copy(PLAN, self.plan)

    def run_check(self, section: str, *lines: str) -> tuple[int, str]:
        sha = verdict.blob_sha(self.plan.read_bytes())
        verdicts = self.folder / "VERDICTS.md"
        verdicts.write_text("\n".join([f"PLAN.md: {sha}", "", "Test verdicts", *lines]) + "\n")
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = verdict.main([str(self.plan), "--verdicts", str(verdicts), "--section", section])
        return code, out.getvalue()

    def test_a_section_needs_only_the_verdicts_of_its_own_tests(self):
        code, out = self.run_check("PR-2", "AT-3: PASS")
        self.assertEqual(code, 0, out)
        self.assertEqual(out.strip(), "0 offenses. AT-3 has PASS.")

    def test_a_verdict_of_another_section_is_unknown(self):
        code, out = self.run_check("PR-2", "AT-1: PASS", "AT-3: PASS")
        self.assertEqual(code, 1, out)
        self.assertIn("verdict/unknown", out)
        self.assertIn("AT-1 is not a live test", out)

    def test_a_missing_test_keeps_its_line_number_in_the_plan_file(self):
        code, out = self.run_check("PR-1")
        line = PLAN.read_text().splitlines().index("AT-1: A top performer row shows a coming bye") + 1
        self.assertEqual(code, 1, out)
        self.assertIn(f"PLAN.md:{line}  verdict/missing", out)
        self.assertNotIn("AT-3", out)

    def test_a_section_that_the_plan_file_lacks_fails(self):
        code, out = self.run_check("PR-9")
        self.assertEqual(code, 1, out)
        self.assertIn("verdict/no-section", out)
        self.assertIn("has no section ## PR-9:", out)


class TheWorkflow(unittest.TestCase):
    """The workflow runs the script of main, so the test reads the text of the workflow."""

    def test_the_branch_of_a_section_names_the_plan_file_and_the_folder_of_the_section(self):
        self.assertIn('[[ "$slug" =~ ^(.+)-pr-([1-9][0-9]*)$ ]]', WORKFLOW)
        self.assertIn('plan=".scratch/${BASH_REMATCH[1]}/PLAN.md"', WORKFLOW)
        self.assertIn('dir=".scratch/${BASH_REMATCH[1]}/pr-${BASH_REMATCH[2]}"', WORKFLOW)
        self.assertIn('section_flags=(--section "PR-${BASH_REMATCH[2]}")', WORKFLOW)
        self.assertIn('"${section_flags[@]}"', WORKFLOW)

    def test_the_section_flag_waits_for_the_script_of_main(self):
        self.assertIn("grep -q -e '\"--section\"' scripts/verdict.py", WORKFLOW)

    def test_a_new_base_gets_a_new_status(self):
        self.assertIn("types: [opened, synchronize, reopened, edited]", WORKFLOW)


if __name__ == "__main__":
    unittest.main()
