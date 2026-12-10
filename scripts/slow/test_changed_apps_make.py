"""
Tests the plan of the Make command of the hook and of a BASE run: a dry run of check-fast in a real git repo.
Each case runs git and make as child processes, so the file uses more than 1 second of CPU time and sits in scripts/slow/.
The selection of scripts/changed_apps.py itself is tested in scripts/test_changed_apps.py.
"""
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from test_changed_apps import HERE, REPO, copy_selection, workspace, write  # noqa: E402


class TheCommand(unittest.TestCase):
    def test_the_command_prints_the_apps_on_one_line(self):
        # HEAD against HEAD has no committed change, so only the files of the work tree count. Git reads each file of
        # the work tree of a fresh clone, so the case sits here.
        out = subprocess.run(["python3", "-B", str(HERE / "changed_apps.py"), "HEAD"], cwd=REPO,
                             check=True, capture_output=True, text=True).stdout
        self.assertEqual(len(out.splitlines()), 1 if out else 0)


class TheStagedCheck(unittest.TestCase):
    def test_only_staged_paths_choose_the_member_checks(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            # Git exports its index location to hooks. Use the index of this test repository instead.
            git_vars = subprocess.check_output(["git", "rev-parse", "--local-env-vars"], text=True).splitlines()
            env = {key: value for key, value in os.environ.items() if key not in git_vars}

            def git(*args: str) -> None:
                subprocess.run(["git", *args], cwd=root, env=env, check=True, capture_output=True)

            workspace(root)
            (root / "scripts").mkdir()
            shutil.copyfile(REPO / "Makefile", root / "Makefile")
            copy_selection(root)
            write(root, "README.md", "Committed root file\n")
            git("init", "--quiet", "--template=")
            git("add", ".")
            git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgSign=false",
                "-c", "core.hooksPath=/dev/null", "commit", "--quiet", "-m", "Create the test workspace")
            write(root, "apps/pipeline/odds.py", "# Staged pipeline change\n")
            git("add", "apps/pipeline/odds.py")
            write(root, "README.md", "Unstaged root change\n")
            write(root, "apps/site/untracked.ts", "// Untracked site file\n")

            # Dry-run the Make command from the hook so this test does not run every member suite.
            config = (REPO / ".pre-commit-config.yaml").read_text()
            entry = next(line.split(":", 1)[1] for line in config.splitlines() if line.lstrip().startswith("entry:"))
            output = subprocess.check_output([*shlex.split(entry), "-n"], cwd=root, env=env, text=True)

            self.assertEqual(re.findall(r'echo "==> (.+?): check-fast"', output), ["scripts", "pipeline", "api"])


class TheSiteTestSelection(unittest.TestCase):
    """The plan of the Make command of the hook and of a BASE run, read from a dry run in one real repo."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.root = Path(cls.tmp.name)
        # A hook run of Make passes STAGED=1 to its children, in MAKEFLAGS and in the environment, and git sets its
        # GIT_* variables. This dry run sets its own options and uses its own repo.
        skipped = ["MAKEFLAGS", "MFLAGS", "MAKELEVEL", "STAGED", "BASE"]
        cls.env = {key: value for key, value in os.environ.items() if key not in skipped and not key.startswith("GIT_")}
        workspace(cls.root)
        (cls.root / "scripts").mkdir()
        shutil.copyfile(REPO / "Makefile", cls.root / "Makefile")
        copy_selection(cls.root)
        cls.git("init", "--quiet", "--template=")
        cls.git("add", ".")
        cls.git("commit", "--quiet", "-m", "Create the test workspace")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    @classmethod
    def git(cls, *args: str) -> str:
        return subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                               "-c", "commit.gpgSign=false", "-c", "core.hooksPath=/dev/null", *args],
                              cwd=cls.root, env=cls.env, check=True, capture_output=True, text=True).stdout

    def plan(self, path: str, *options: str) -> str:
        """The dry run of check-fast with one changed file staged, or committed for a BASE run."""
        self.addCleanup(self.git, "reset", "--quiet", "--hard", self.git("rev-parse", "HEAD").strip())
        write(self.root, path, "// Changed file\n")
        self.git("add", path)
        if options == ("BASE",):
            self.git("commit", "--quiet", "-m", "Change one file")
            options = ("BASE=HEAD~1",)
        return subprocess.check_output(["make", "-n", "check-fast", *options], cwd=self.root, env=self.env, text=True)

    def site_command(self, plan: str) -> str:
        return next(line for line in plan.splitlines() if "check:fast" in line)

    def test_a_staged_run_tests_what_bun_reaches_from_head_because_the_work_tree_holds_the_index(self):
        self.assertIn("BUN_TEST_BASE=HEAD ", self.site_command(self.plan("apps/site/page.ts", "STAGED=1")))

    def test_a_base_run_tests_what_bun_reaches_from_the_merge_base(self):
        base = self.git("rev-parse", "HEAD").strip()
        self.assertIn(f"BUN_TEST_BASE={base} ", self.site_command(self.plan("apps/site/page.ts", "BASE")))

    def test_a_run_with_no_selection_tests_every_site_file(self):
        self.assertNotIn("BUN_TEST", self.site_command(self.plan("apps/site/page.ts")))

    def test_a_staged_tracker_note_runs_only_the_rule_tests_that_read_the_tracker(self):
        plan = self.plan(".scratch/demo/issues/01-a.md", "STAGED=1")
        self.assertIn("BUN_TEST_ONLY_FILES=1 BUN_TEST_FILES=apps/site/src/readme-rule.test.ts,", self.site_command(plan))
        self.assertIn('make -C apps/pipeline tests FILES="tests/test_rule_readmes.py tests/test_rule_tracker.py"', plan)
        self.assertNotIn(": check-fast\"; make -C apps/pipeline check-fast", plan)

    def test_the_plan_names_the_selected_groups_first(self):
        self.assertIn("scripts/changed_apps.py --groups --staged", self.plan("apps/site/page.ts", "STAGED=1"))


class TheHookEnv(unittest.TestCase):
    def test_a_hook_run_in_a_work_tree_with_git_dir_set_finds_the_top_of_the_work_tree(self):
        """Run the real prefix of the site command with GIT_DIR set as a git hook sets it, with git as the probe.

        A site test, such as the tracker rule test, runs git from apps/site. A hook sets GIT_DIR and no GIT_WORK_TREE,
        so git takes apps/site as the top of the work tree and sees every file as changed.
        """
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            skipped = subprocess.check_output(["git", "rev-parse", "--local-env-vars"], text=True).splitlines()
            env = {key: value for key, value in os.environ.items() if key not in skipped}

            def git(*args: str) -> str:
                return subprocess.check_output(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com",
                                                "-c", "commit.gpgSign=false", "-c", "core.hooksPath=/dev/null", *args],
                                               cwd=root, env=env, text=True)

            workspace(root)
            (root / "scripts").mkdir()
            shutil.copyfile(REPO / "Makefile", root / "Makefile")
            copy_selection(root)
            git("init", "--quiet", "--template=")
            git("add", ".")
            git("commit", "--quiet", "-m", "Create the test workspace")
            write(root, "apps/site/page.ts", "// Changed site file\n")
            git("add", "apps/site/page.ts")
            make_env = {key: value for key, value in env.items() if key not in ("MAKEFLAGS", "MFLAGS", "MAKELEVEL")}
            plan = subprocess.check_output(["make", "-n", "check-fast", "STAGED=1"], cwd=root, env=make_env, text=True)
            line = next(line for line in plan.splitlines() if "check:fast" in line)
            # The site command is one quoted lane of scripts/parallel.py on the line.
            lane = next(word for word in shlex.split(line) if "check:fast" in word)
            command = lane[lane.index("LINT_FILES="):]
            probe = command.replace("pnpm --dir apps/site check:fast", "git diff --name-only HEAD")
            self.assertNotEqual(command, probe)
            hook_env = {**env, "GIT_DIR": str(root / ".git"), "GIT_INDEX_FILE": str(root / ".git/index")}
            output = subprocess.check_output(["sh", "-c", probe], cwd=root / "apps/site", env=hook_env, text=True)
            self.assertEqual(output.split(), ["apps/site/page.ts"])


if __name__ == "__main__":
    unittest.main()
