"""
Tests scripts/names.py with the real users.json files of the clients (AT-9 to AT-12).
No test prints a name: each case checks that the output does not hold it.
"""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def first_user() -> dict:
    """The first user of the first users.json of the client cpc, as the acceptance tests pick it."""
    path = sorted(ROOT.glob("clients/cpc/data/2026/**/users.json"))[0]
    return json.loads(path.read_text())[0]


def run_names(body: str, *title: str) -> subprocess.CompletedProcess:
    with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False) as handle:
        handle.write(body)
    try:
        return subprocess.run([sys.executable, str(HERE / "names.py"), handle.name, *title],
                              capture_output=True, text=True, check=False)
    finally:
        Path(handle.name).unlink()


class TheNameCheck(unittest.TestCase):
    def setUp(self):
        self.name = first_user()["display_name"]

    def assertHidesTheName(self, result: subprocess.CompletedProcess) -> None:
        self.assertNotIn(self.name.lower(), result.stdout.lower())

    def test_a_name_in_the_body_exits_1_and_names_the_line_but_not_the_name(self):
        result = run_names(f"## Summary\n\nA fix for {self.name} and the grade.\n", "Bug: the grade bar")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("the body:3", result.stdout)
        self.assertIn("Hits: 1.", result.stdout)
        self.assertHidesTheName(result)

    def test_a_name_in_the_title_is_a_hit_of_the_title(self):
        result = run_names("A clean body.\n", f"Bug: the card of {self.name.upper()}")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertIn("the title:1", result.stdout)
        self.assertHidesTheName(result)

    def test_a_team_name_is_a_hit(self):
        team = (first_user().get("metadata") or {}).get("team_name")
        if not team:
            self.skipTest("the first user has no team name")
        result = run_names(f"The odds of {team} change.\n")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertNotIn(team.lower(), result.stdout.lower())

    def test_a_name_inside_a_longer_word_is_no_hit(self):
        result = run_names(f"x{self.name}x and the grade.\n")
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_a_clean_text_exits_0_and_prints_hits_none(self):
        result = run_names("## Summary\n\nThe grade bar keeps its width.\n", "Bug: the grade bar")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertRegex(result.stdout, r"^Checked \d+ names\. Hits: none\.$")


if __name__ == "__main__":
    unittest.main()
