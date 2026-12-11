"""
Tests scripts/heavy_run.py with real processes, and the heavy runs that go through it: the hook, make check-fast, an
evidence run, and a smoke run. Each test has its own lock folder, so it takes no slot of the Mac.
"""
import os
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from git_env import clean_env  # noqa: E402

SCRIPTS = Path(__file__).resolve().parent.parent
REPO = SCRIPTS.parent
HEAVY_RUN = SCRIPTS / "heavy_run.py"
# The hook runs these tests inside a slot, inside make, and with the GIT_* variables of the commit.
SKIPPED = ("HEAVY_RUN_HELD", "MAKEFLAGS", "MFLAGS", "MAKELEVEL", "STAGED", "BASE")


class HeavyRunCase(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.env = {k: v for k, v in clean_env().items() if k not in SKIPPED}
        self.env["HEAVY_RUN_FOLDER"] = str(self.folder / "lock")

    def start(self, command: list[str], cwd: Path | None = None) -> subprocess.Popen:
        run = subprocess.Popen(command, cwd=cwd, env=self.env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                               start_new_session=True)

        def stop() -> None:
            try:
                os.killpg(run.pid, signal.SIGKILL)
            except (ProcessLookupError, PermissionError):
                pass
            run.wait()
            run.stdout.close()

        self.addCleanup(stop)
        return run

    def heavy(self, name: str, shell: str) -> subprocess.Popen:
        return self.start(["python3", "-B", str(HEAVY_RUN), name, "--", "sh", "-c", shell])

    def wait_for(self, path: Path) -> None:
        end = time.monotonic() + 20
        while not path.exists():
            self.assertLess(time.monotonic(), end, f"{path.name} did not appear")
            time.sleep(0.02)

    def holder(self, name: str) -> subprocess.Popen:
        """A run that holds one slot until the test makes the file <name>.go."""
        run = self.heavy(name, f"touch {self.folder}/{name}.in; while [ ! -e {self.folder}/{name}.go ]; do sleep 0.05; done")
        self.wait_for(self.folder / f"{name}.in")
        return run

    def waits(self) -> list[str]:
        log = self.folder / "lock" / "waits.log"
        return log.read_text().splitlines() if log.exists() else []


class TheRun(HeavyRunCase):
    def test_a_third_run_waits_then_runs_and_logs_its_wait(self):
        self.holder("one")
        self.holder("two")
        third = self.heavy("three", "echo ran")
        self.assertIn("three: waits for a free slot", third.stdout.readline())
        time.sleep(1)
        (self.folder / "one.go").touch()
        self.assertEqual(third.wait(timeout=20), 0)
        self.assertIn("ran", third.stdout.read())
        self.assertEqual(len(self.waits()), 1, self.waits())
        self.assertRegex(self.waits()[0], r" three waited \d+\.\d s ")

    def test_a_run_that_dies_leaves_no_slot_held(self):
        one = self.holder("one")
        self.holder("two")
        os.kill(one.pid, signal.SIGKILL)
        one.wait()
        self.assertEqual(self.heavy("three", "true").wait(timeout=20), 0)
        self.assertEqual(self.waits(), [])

    def test_a_process_that_a_run_leaves_behind_holds_no_slot(self):
        for name in ("one", "two"):
            self.assertEqual(self.heavy(name, "sleep 30 >/dev/null 2>&1 &").wait(timeout=20), 0)
        self.assertEqual(self.heavy("three", "true").wait(timeout=20), 0)
        self.assertEqual(self.waits(), [])

    def test_a_run_inside_a_run_takes_no_second_slot(self):
        self.holder("one")
        inner = f"python3 -B {HEAVY_RUN} inner -- echo inner ran"
        outer = self.heavy("outer", f"{inner} && {inner}")
        self.assertEqual(outer.wait(timeout=20), 0)
        self.assertEqual(outer.stdout.read().count("inner ran"), 2)

    def test_the_exit_code_is_the_code_of_the_command(self):
        self.assertEqual(self.heavy("bad", "exit 3").wait(timeout=20), 3)

    def test_a_signal_reaches_the_command(self):
        run = self.heavy("one", f"trap 'exit 7' TERM; touch {self.folder}/in; while :; do sleep 0.05; done")
        self.wait_for(self.folder / "in")
        os.kill(run.pid, signal.SIGTERM)
        self.assertEqual(run.wait(timeout=20), 7)

    def test_a_command_with_no_name_is_a_usage_error(self):
        run = self.start(["python3", "-B", str(HEAVY_RUN), "sh", "-c", "true"])
        self.assertEqual(run.wait(timeout=20), 2)
        self.assertIn("usage", run.stdout.read())


class TheHeavyRuns(HeavyRunCase):
    def test_check_fast_and_the_hook_run_in_a_slot(self):
        for options in ([], ["STAGED=1"]):
            plan = subprocess.run(["make", "--no-print-directory", "-n", "check-fast", *options], cwd=REPO,
                                  env=self.env, check=True, capture_output=True, text=True).stdout
            self.assertIn("scripts/heavy_run.py check-fast -- python3 -B scripts/parallel.py", plan)

    def test_the_evidence_run_and_the_smoke_run_wait_for_a_slot(self):
        self.holder("one")
        self.holder("two")
        site = REPO / "apps/site"
        runs = {"evidence": ["node", "scripts/evidence.mjs", "no-feature"],
                "smoke": [REPO / "bin/verify", "smoke", "--out", self.folder / "smoke"]}
        for name, args in runs.items():
            run = self.start(list(map(str, args)), cwd=site)
            self.assertIn(f"{name}: waits for a free slot", run.stdout.readline())
            os.kill(run.pid, signal.SIGTERM)
            self.assertNotEqual(run.wait(timeout=20), 0)


if __name__ == "__main__":
    unittest.main()
