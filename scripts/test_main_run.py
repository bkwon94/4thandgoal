"""
Tests scripts/main_run.py from its command line with real gh run view output of Check on main (AT-23, AT-24).
Run 48464378403 is red and run 48461878640 is green. The fixtures are in scripts/fixtures/main_run/.
"""
import json
import os
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIXTURES = HERE / "fixtures" / "main_run"


def check(run: str) -> tuple[int, str]:
    done = subprocess.run([sys.executable, "-B", str(HERE / "main_run.py"), "--run", run],
                          capture_output=True, text=True, timeout=10)
    return done.returncode, done.stdout + done.stderr


class MainRunTest(unittest.TestCase):
    def test_a_red_run_exits_1_offers_a_quick_bug_run_and_names_the_job_log(self):
        code, out = check(str(FIXTURES / "red.json"))
        self.assertEqual(code, 1, out)
        self.assertIn("main is red: run 48464378403", out)
        self.assertIn("- site-browser (4): https://github.com/", out)
        self.assertIn("Job log: gh run view 48464378403 --log-failed", out)
        self.assertIn("4ag:quick Bug run", out)
        self.assertNotIn("- packages:", out)

    def test_a_green_run_says_main_is_green_and_exits_0(self):
        code, out = check(str(FIXTURES / "green.json"))
        self.assertEqual((code, out.strip()), (0, "main is green: run 48461878640 (Merge pull request #112 from "
                                                   "bkwon94/bug-webkit-smoke, 39f886c9)."))

    def test_a_run_in_progress_a_cancelled_run_and_no_run_go_on(self):
        green = json.loads((FIXTURES / "green.json").read_text())
        cases = {"in progress": {**green, "status": "in_progress", "conclusion": ""},
                 "ended as cancelled": {**green, "conclusion": "cancelled"}, "no run of Check": None}
        for phrase, run in cases.items():
            with self.subTest(phrase), tempfile.NamedTemporaryFile("w", suffix=".json") as handle:
                json.dump(run, handle)
                handle.flush()
                code, out = check(handle.name)
                self.assertEqual(code, 0, out)
                self.assertIn(phrase, out)
                self.assertIn("Go on.", out)

    def test_the_newest_run_in_progress_reads_the_newest_completed_run(self):
        runs = {"red": json.loads((FIXTURES / "red.json").read_text()), "green": json.loads((FIXTURES / "green.json").read_text())}
        for newest, expected, phrase in (("red", 1, "main is red: run 48464378403"), ("green", 0, "main is green: run 48461878640")):
            with self.subTest(newest), tempfile.TemporaryDirectory() as bin_dir:
                listed = [{"databaseId": 7, "status": "in_progress", "conclusion": ""},
                          {"databaseId": runs[newest]["databaseId"], "status": "completed", "conclusion": runs[newest]["conclusion"]}]
                fake = Path(bin_dir) / "gh"
                fake.write_text("#!/bin/sh\n[ \"$2\" = list ] && echo '" + json.dumps(listed) + "' && exit 0\ncat \"$FIXTURE_DIR/$3.json\"\n")
                fake.chmod(fake.stat().st_mode | stat.S_IEXEC)
                for name, run in runs.items():
                    (Path(bin_dir) / f"{run['databaseId']}.json").write_text(json.dumps(run))
                done = subprocess.run([sys.executable, "-B", str(HERE / "main_run.py")], capture_output=True, text=True,
                                      env={"PATH": bin_dir + os.pathsep + os.environ["PATH"], "FIXTURE_DIR": bin_dir}, timeout=10)
                self.assertEqual(done.returncode, expected, done.stdout)
                self.assertIn(phrase, done.stdout)
                self.assertIn("A newer run is in progress: run 7.", done.stdout)

    def test_a_numeric_run_id_reads_that_run_through_gh(self):
        for name, expected, phrase in (("red", 1, "main is red: run 48464378403"), ("green", 0, "main is green: run 48461878640")):
            with self.subTest(name), tempfile.TemporaryDirectory() as bin_dir:
                run = json.loads((FIXTURES / f"{name}.json").read_text())
                (Path(bin_dir) / f"{run['databaseId']}.json").write_text(json.dumps(run))
                fake = Path(bin_dir) / "gh"
                fake.write_text("#!/bin/sh\ncat \"$FIXTURE_DIR/$3.json\"\n")
                fake.chmod(fake.stat().st_mode | stat.S_IEXEC)
                done = subprocess.run([sys.executable, "-B", str(HERE / "main_run.py"), "--run", str(run["databaseId"])],
                                      capture_output=True, text=True,
                                      env={"PATH": bin_dir + os.pathsep + os.environ["PATH"], "FIXTURE_DIR": bin_dir}, timeout=10)
                self.assertEqual(done.returncode, expected, done.stdout)
                self.assertIn(phrase, done.stdout)

    def test_ci_calls_no_td_command(self):
        for workflow in sorted((HERE.parent / ".github" / "workflows").glob("*.yml")):
            with self.subTest(workflow.name):
                self.assertNotRegex(workflow.read_text(), r"(?m)(^|[\s;&|(])td\s+[a-z]")

    def test_a_failed_gh_call_warns_and_exits_0(self):
        done = subprocess.run([sys.executable, "-B", str(HERE / "main_run.py")], capture_output=True, text=True,
                              env={"PATH": tempfile.mkdtemp()}, timeout=10)
        self.assertEqual(done.returncode, 0, done.stdout)
        self.assertIn("warning: the check of the last run of Check on main failed", done.stdout)
