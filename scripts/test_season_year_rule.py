"""
Tests the rule of scripts/season_year_rule.py with real files in a scratch folder, and with the files of the repo.
A new season needs no edit of a Makefile, a workflow, or a recipe of the verify map.
"""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from season_year_rule import check_season_years

ROOT = Path(__file__).resolve().parent.parent
RULE = ROOT / "scripts" / "season_year_rule.py"
RECIPE = ".claude/plugin/skills/verify/features/managers.md"


class TheSeasonYearRule(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)

    def write(self, name: str, text: str) -> Path:
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        return path

    def test_a_season_default_in_a_makefile_is_one_offense_with_its_file_and_line(self):
        self.write("apps/pipeline/Makefile", "CLIENT ?=\nSEASON ?= 2027\n")
        self.assertEqual(check_season_years(self.root), ["apps/pipeline/Makefile:2: SEASON ?= 2027"])

    def test_a_season_flag_in_a_makefile_is_one_offense(self):
        self.write("apps/pipeline/Makefile", "facts:\n\t$(RUN) cornerstone facts --season 2026 --week 13\n")
        self.assertEqual(len(check_season_years(self.root)), 1)

    def test_a_season_default_of_a_workflow_is_one_offense(self):
        self.write(".github/workflows/refresh.yml", "env:\n  SEASON: ${{ vars.SEASON || '2026' }}\n")
        self.assertEqual(check_season_years(self.root), [".github/workflows/refresh.yml:2: SEASON: ${{ vars.SEASON || '2026' }}"])

    def test_a_season_route_in_a_recipe_is_one_offense(self):
        self.write(RECIPE, "# Managers\n\n- Open the route `/2026/managers/`.\n")
        self.assertEqual(check_season_years(self.root), [f"{RECIPE}:3: - Open the route `/2026/managers/`."])

    def test_a_date_is_no_season_year(self):
        self.write("apps/site/Makefile", "build:\n\tBUILD_NOW=2026-11-21T09:55:00-05:00 node scripts/client-build.mjs\n")
        self.write(".github/workflows/check.yml", "run: CLIENT=cpc BUILD_NOW=2026-11-21T09:55:00-05:00 node x\n")
        self.assertEqual(check_season_years(self.root), [])

    def test_a_year_outside_a_makefile_a_workflow_and_a_recipe_passes(self):
        self.write("apps/site/src/season.ts", "export const SEASON = 2026;\n")
        self.write(".claude/plugin/skills/build/SKILL.md", "The season 2026.\n")
        self.assertEqual(check_season_years(self.root), [])

    def test_a_folder_of_dependencies_is_skipped(self):
        self.write("node_modules/x/Makefile", "SEASON ?= 2026\n")
        self.assertEqual(check_season_years(self.root), [])

    def test_the_files_of_the_repo_pass(self):
        self.assertEqual(check_season_years(ROOT), [])

    def test_the_script_exits_1_and_prints_each_offense(self):
        self.write("apps/pipeline/Makefile", "SEASON ?= 2027\n")
        run = subprocess.run([sys.executable, str(RULE), str(self.root)], capture_output=True, text=True)
        self.assertEqual((run.returncode, run.stdout), (1, "apps/pipeline/Makefile:1: SEASON ?= 2027\n"))


if __name__ == "__main__":
    unittest.main()
