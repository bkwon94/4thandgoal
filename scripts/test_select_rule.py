"""
Tests scripts/select_rule.py: which test groups and test files a list of changed paths selects.
Each case reads the real workspace of the repo.
"""
import subprocess
import unittest
from pathlib import Path

import scope
from select_rule import select

REPO = Path(__file__).resolve().parent.parent
SITE = ["site-unit", "site-browser"]
PIPELINE = ["pipeline-parallel", "pipeline-serial"]
TRACKER = ["apps/pipeline/tests/test_rule_tracker.py", "apps/site/src/tracker-rule.test.ts"]
README = ["apps/pipeline/tests/test_rule_readmes.py", "apps/site/src/readme-rule.test.ts"]
HARNESS = ["apps/pipeline/tests/test_rule_harness.py"]


class TheRecords(unittest.TestCase):
    def test_a_scratch_file_selects_only_the_tracker_and_readme_rule_tests(self):
        # AT-7.
        selection = select(REPO, [".scratch/fast-loop/MAP.md"])
        self.assertEqual((selection.groups, selection.tests, selection.full), ([], sorted(TRACKER + README), False))

    def test_the_glossary_and_an_adr_select_no_test_and_the_evidence_checks_call_them_records(self):
        # AT-8 and AT-42.
        for path in ("GLOSSARY.md", "docs/adr/0033-quick-runs.md"):
            with self.subTest(path=path):
                selection = select(REPO, [path])
                self.assertEqual((selection.groups, selection.tests, selection.full), ([], [], False))
                self.assertEqual(scope.select([path]), ("records only", []))

    def test_the_state_file_selects_the_tracker_rule_tests(self):
        self.assertEqual(select(REPO, ["docs/agents/state.md"]).tests, TRACKER)

    def test_a_rules_file_selects_the_readme_and_harness_rule_tests(self):
        for path in ("AGENTS.md", "CLAUDE.md", "docs/agents/AGENTS.md", ".scratch/CLAUDE.md"):
            with self.subTest(path=path):
                selection = select(REPO, [path])
                self.assertEqual(selection.groups, [])
                self.assertLessEqual(set(README + HARNESS), set(selection.tests))

    def test_a_rules_file_of_an_app_adds_its_rule_tests_to_the_groups_of_the_app(self):
        selection = select(REPO, ["apps/api/AGENTS.md"])
        self.assertEqual((selection.groups, selection.tests), (["api"], sorted(README + HARNESS)))

    def test_a_record_beside_a_member_file_adds_its_readers(self):
        selection = select(REPO, [".scratch/a.md", "GLOSSARY.md", "apps/api/src/cornerstone_api/app.py"])
        self.assertEqual((selection.groups, selection.tests), (["api"], sorted(TRACKER + README)))

    def test_each_test_file_of_the_rule_exists(self):
        for path in TRACKER + README + HARNESS:
            with self.subTest(path=path):
                self.assertTrue((REPO / path).is_file())


class TheMembers(unittest.TestCase):
    def test_a_pipeline_file_selects_the_pipeline_groups_and_the_api_that_needs_it(self):
        selection = select(REPO, ["apps/pipeline/src/cornerstone/cli.py"])
        self.assertEqual((selection.groups, selection.tests, selection.full), (PIPELINE + ["api"], [], False))


    def test_a_site_file_selects_the_site_groups_only(self):
        self.assertEqual(select(REPO, ["apps/site/src/lib/config.ts"]).groups, SITE)

    def test_a_package_file_selects_both_languages_and_each_member_that_needs_it(self):
        selection = select(REPO, ["packages/waiver/python/src/waiver/board.py"])
        self.assertEqual((selection.groups, selection.full), (SITE + PIPELINE + ["api", "packages/waiver"], False))

    def test_a_test_file_of_the_pipeline_is_no_shared_helper(self):
        self.assertEqual(select(REPO, ["apps/pipeline/tests/test_sheet.py"]).groups, PIPELINE + ["api"])

    def test_a_fixture_of_the_python_tests_selects_the_python_groups_and_no_site_group(self):
        for path in ("apps/pipeline/tests/fixtures/2026/draft/cpc/x.json", "apps/api/tests/fixtures/sim/x.json"):
            with self.subTest(path=path):
                selection = select(REPO, [path])
                self.assertFalse(selection.full)
                self.assertEqual(selection.groups[:3], PIPELINE + ["api"])
                self.assertIn("packages/league", selection.groups)
                self.assertIn("packages/sim", selection.groups)


class TheFullSet(unittest.TestCase):
    def every_group(self) -> list[str]:
        packages = sorted(f"packages/{path.name}" for path in (REPO / "packages").iterdir()
                          if any((path / side).is_dir() for side in ("python", "site")))
        return SITE + PIPELINE + ["api"] + packages

    def test_each_shared_file_selects_every_group(self):
        # AT-6, plus a root path of code that no rule knows, so the rule fails safe.
        for path in ("pnpm-lock.yaml", "uv.lock", ".github/workflows/check.yml", "Makefile", "apps/site/bunfig.toml",
                     "apps/site/test/preload.ts", "packages/design/site/tokens.css", "scripts/scope.py",
                     ".claude/plugin/skills/quick/SKILL.md", "clients/cpc/brand.toml"):
            with self.subTest(path=path):
                selection = select(REPO, [path])
                self.assertTrue(selection.full)
                self.assertEqual(selection.groups, self.every_group())

    def test_a_shared_test_helper_selects_each_package_whose_tests_import_it(self):
        # AT-3. The api tests and the package tests reach apps/pipeline/tests through sys.path.
        selection = select(REPO, ["apps/pipeline/tests/fakes.py"])
        self.assertTrue(selection.full)
        for package in ("waiver", "league", "facts", "sim", "week"):
            with self.subTest(package=package):
                self.assertIn(f"packages/{package}", selection.groups)

    def test_a_shared_file_beside_a_member_file_still_selects_every_group(self):
        self.assertEqual(select(REPO, ["apps/api/src/cornerstone_api/app.py", "uv.lock"]).groups, self.every_group())



class TheCommand(unittest.TestCase):
    def run_rule(self, *paths: str) -> list[str]:
        return subprocess.run(["python3", "-B", str(REPO / "scripts/select_rule.py"), *paths], check=True,
                              capture_output=True, text=True).stdout.splitlines()

    def test_the_command_prints_the_scope_and_the_selection_of_the_paths(self):
        self.assertEqual(self.run_rule("GLOSSARY.md", ".scratch/fast-loop/MAP.md"),
                         ["records only", "full: no", "groups: none", "tests: " + " ".join(sorted(TRACKER + README))])
        self.assertEqual(self.run_rule("apps/pipeline/src/cornerstone/cli.py", "uv.lock")[:2],
                         ["change of code", "full: yes"])


if __name__ == "__main__":
    unittest.main()
