"""
Tests the Codex doctor of scripts/codex_doctor.py on a temp home folder, and its ruleset check on the shape of the GitHub API.
"""
import copy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from codex_doctor import ruleset_gaps

SCRIPT = Path(__file__).resolve().parent / "codex_doctor.py"

# The shape of `gh api repos/<repo>/rulesets` and of one ruleset, with the values that step 4 of docs/agents/codex.md sets.
LISTED = [{"id": 1, "name": "main", "enforcement": "active"}]
RULESET = {
    "name": "main",
    "enforcement": "active",
    "rules": [
        {"type": "deletion"},
        {"type": "non_fast_forward"},
        {"type": "required_status_checks", "parameters": {"required_status_checks": [{"context": "verdict"}]}},
        {"type": "pull_request", "parameters": {"required_approving_review_count": 0}},
    ],
    "bypass_actors": [{"actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always"}],
    "conditions": {"ref_name": {"exclude": [], "include": ["~DEFAULT_BRANCH"]}},
}


class TheSkillLinks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        (self.home / ".agents/skills").mkdir(parents=True)

    def link(self, name: str):
        source = self.home / "cache" / name
        source.mkdir(parents=True)
        (source / "SKILL.md").write_text("# skill\n")
        (self.home / ".agents/skills" / name).symlink_to(source)

    def doctor(self):
        return subprocess.run(
            [sys.executable, "-S", str(SCRIPT), "--home", str(self.home), "--skip-rulesets"],
            capture_output=True, text=True,
        )

    def test_a_missing_link_fails_and_names_its_setup_step(self):
        self.link("research")
        run = self.doctor()
        self.assertEqual(run.returncode, 1)
        gaps = [line for line in run.stdout.splitlines() if "diagnosing-bugs" in line]
        self.assertEqual(len(gaps), 1)
        self.assertIn("step 6", gaps[0])

    def test_each_link_present_passes_with_one_line_per_check(self):
        self.link("research")
        self.link("diagnosing-bugs")
        run = self.doctor()
        self.assertEqual(run.returncode, 0, run.stdout)
        self.assertEqual(run.stdout.count("pass:"), 2)


class TheRulesetCheck(unittest.TestCase):
    def test_the_ruleset_of_step_4_has_no_gap(self):
        self.assertEqual(ruleset_gaps(LISTED, RULESET), [])

    def test_a_ruleset_without_the_check_verdict_names_step_4(self):
        ruleset = copy.deepcopy(RULESET)
        ruleset["rules"][2]["parameters"]["required_status_checks"] = []
        gaps = ruleset_gaps(LISTED, ruleset)
        self.assertEqual(len(gaps), 1)
        self.assertIn("verdict", gaps[0])
        self.assertIn("step 4", gaps[0])

    def test_no_active_ruleset_main_names_step_4(self):
        gaps = ruleset_gaps([{"id": 1, "name": "main", "enforcement": "disabled"}], None)
        self.assertEqual(len(gaps), 1)
        self.assertIn("step 4", gaps[0])


if __name__ == "__main__":
    unittest.main()
