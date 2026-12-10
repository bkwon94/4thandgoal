"""
Tests the workflow of the re-run job of scripts/rerun.py. The tests of the re-run itself are scripts/slow/test_rerun.py.
"""
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


class TheWorkflow(unittest.TestCase):
    """The workflow of the re-run job. The root scripts use only the standard library, so the test reads the text."""

    TEXT = (HERE.parent / ".github" / "workflows" / "rerun.yml").read_text()

    def test_the_script_comes_from_the_default_branch(self):
        self.assertIn("ref: ${{ github.event.repository.default_branch }}\n"
                      "          path: rerun-main\n"
                      "          sparse-checkout: |\n"
                      "            scripts/rerun.py\n"
                      "            scripts/scope.py", self.TEXT)
        self.assertIn("python3 -B rerun-main/scripts/rerun.py", self.TEXT)
        self.assertNotIn("python3 -B scripts/rerun.py", self.TEXT)

    def test_the_job_goes_on_only_when_the_scope_selects_the_rerun(self):
        self.assertIn('python3 -B rerun-main/scripts/scope.py "origin/$BASE_REF" "$HEAD"', self.TEXT)
        self.assertIn('*" rerun "*) ;;', self.TEXT)
        self.assertIn("records only, so this run checks no loop and passes", self.TEXT)

    def test_the_workflow_names_no_model_key_and_no_secret(self):
        for word in ("ANTHROPIC_API_KEY", "TYPESAFE_API_KEY", "secrets."):
            self.assertNotIn(word, self.TEXT)


if __name__ == "__main__":
    unittest.main()
