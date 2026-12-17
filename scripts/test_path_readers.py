"""
The rule test of scripts/path_readers.py over the real tree. Bun `--changed` follows imports and cannot see a read with
fs, so each site test file that reads files with fs needs an entry in READERS, or a reason here why it needs none.
"""
import re
import subprocess
import unittest
from pathlib import Path

from git_env import clean_env
from path_readers import READERS, SITE_BROWSER, SITE_UNIT, pattern, readers
from select_rule import RECORD_READERS, select

REPO = Path(__file__).resolve().parent.parent
SITE_TEST = re.compile(r"^(apps/site/(src|scripts|test)|packages/[^/]+/site)/.*\.test\.(ts|tsx|mjs|js)$")
FS_CALL = re.compile(r"\b(readFileSync|readdirSync|existsSync|statSync|cpSync|copyFileSync|execFileSync|spawnSync|"
                     r"execSync|readFile|Bun\.file)\(")
QUOTED = re.compile(r"[\"'`]([^\"'`\n]+)[\"'`]")
REASONS = {
    "apps/site/scripts/export-closed.test.mjs": "It reads only the temp file that it writes.",
    "apps/site/scripts/run-with-api.test.mjs": "It reads only the temp files that its stand-in runs write.",
    "apps/site/scripts/network-leak-check.test.mjs": "It reads apps/site/package.json, which runs the full site suite.",
    "apps/site/scripts/verify/cli.test.mjs": "It reads only the temp files that its run commands write.",
    "apps/site/scripts/verify/map.test.mjs": "It reads the feature map of verify-map/, and a path under "
                                              "verify-map/ runs the full set.",
    "apps/site/scripts/verify/doctor.test.mjs": "It reads only the temp folders and the temp git repo that it writes.",
    "apps/site/scripts/verify/record.test.mjs": "It reads the temp records that it writes, and the feature map of "
                                                 "verify-map/, and a path under verify-map/ runs the full set.",
    "apps/site/src/package-boundary-rule.test.ts": "It reads .oxlintrc.json, which runs the full site suite, and the "
                                                   "folders of packages/, and a new packages/*/site/package.json runs "
                                                   "the full site suite.",
    "apps/site/scripts/typecheck.test.mjs": "It reads apps/site/package.json, which runs the full site suite, and "
                                            "a temp folder that it writes.",
    "apps/site/scripts/playwright-shard.test.mjs": "It reads .github/workflows/check.yml, which runs the full site "
                                                   "suite.",
}
RULE = ("Rule: each site test that reads files with fs has an entry in READERS of scripts/path_readers.py, because "
        "Bun --changed cannot see the read (.scratch/fast-loop/PRD.md, the select rule).")


def tracked() -> list[str]:
    return subprocess.run(["git", "ls-files", "apps/site", "packages"], cwd=REPO, check=True, capture_output=True,
                          text=True, env=clean_env()).stdout.splitlines()


def named() -> set[str]:
    return {item for _, items in READERS for item in items} | {test for tests in RECORD_READERS.values() for test in tests}


def offenses(sources: dict[str, str]) -> list[str]:
    """One offense for each site test file that reads files with fs and that no entry and no reason names."""
    found = []
    known = named() | set(REASONS)
    for path, text in sorted(sources.items()):
        lines = text.splitlines()
        calls = [number for number, line in enumerate(lines) if FS_CALL.search(line)]
        if not calls or path in known:
            continue
        reads = sorted({value for number in calls for line in lines[number:number + 3] for value in QUOTED.findall(line)})
        found.append(f"{path}:{calls[0] + 1}  site/path-readers\n"
                     f"  The test reads {', '.join(reads) or 'a computed path'} with fs, and no glob selects it.\n"
                     f"  {RULE}\n"
                     f"  Fix: add a glob of the path it reads with this test file to READERS, or a reason to REASONS "
                     f"of scripts/test_path_readers.py.")
    return found


class TheRuleTest(unittest.TestCase):
    def setUp(self):
        self.files = tracked()

    def test_each_site_test_that_reads_files_with_fs_has_a_glob_or_a_reason(self):
        sources = {path: (REPO / path).read_text() for path in self.files
                   if SITE_TEST.match(path) and "/fixtures/" not in path}
        self.assertEqual(offenses(sources), [])

    def test_a_new_site_test_that_reads_a_new_file_names_the_test_and_the_path(self):
        path = "apps/site/src/app/new-data.test.ts"
        source = 'import { readFileSync } from "node:fs";\nconst data = readFileSync(\n  join(__dirname, "new-data.txt"));\n'
        found = offenses({path: source})
        self.assertEqual(len(found), 1)
        self.assertTrue(found[0].startswith(f"{path}:2  site/path-readers"))
        self.assertIn("new-data.txt", found[0])

    def test_each_test_file_of_an_entry_and_of_a_reason_exists(self):
        files = set(self.files)
        for path in sorted({item for item in named() | set(REASONS) if "/" in item and item.startswith(("apps/site", "packages"))}):
            with self.subTest(path=path):
                self.assertIn(path, files)

    def test_each_glob_of_the_site_matches_a_tracked_file(self):
        for glob, _ in READERS:
            if glob.startswith(("apps/site", "packages")):
                with self.subTest(glob=glob):
                    start = glob.split("*")[0]
                    self.assertTrue(any(pattern(glob).match(path) for path in self.files if path.startswith(start)))

    def test_each_full_suite_file_of_the_site_runs_the_whole_site_unit_suite(self):
        text = (REPO / "apps/site/scripts/test-scope.mjs").read_text()
        entries = re.findall(r'^\s*"([^"]+)",$', text.split("FULL_SUITE_FILES = [")[1].split("];")[0], re.MULTILINE)
        self.assertIn("apps/site/bunfig.toml", entries)
        for entry in entries:
            path = entry.replace("*", "design") + ("x" if entry.endswith("/") else "")
            with self.subTest(path=path):
                self.assertEqual(select(REPO, [path]).site_unit, "full")
        self.assertIn(SITE_UNIT, select(REPO, ["packages/league/site/package.json"]).groups)

    def test_each_script_of_the_browser_runs_selects_the_site_browser_group(self):
        sources = [path for path in self.files if path.startswith("apps/site/e2e/")] + ["apps/site/playwright.config.ts"]
        named_scripts = {name for path in sources for name in re.findall(r"scripts/([\w.-]+\.mjs)", (REPO / path).read_text())}
        package = (REPO / "apps/site/package.json").read_text()
        named_scripts |= set(re.findall(r"node scripts/([\w.-]+\.mjs)", package.split('"check:browser"')[1].split("\n")[0]))
        self.assertIn("playwright-shard.mjs", named_scripts)
        for name in sorted(named_scripts):
            with self.subTest(script=name):
                self.assertIn(SITE_BROWSER, readers(f"apps/site/scripts/{name}"))


if __name__ == "__main__":
    unittest.main()
