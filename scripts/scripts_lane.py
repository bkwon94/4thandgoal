"""
Runs the test files of the scripts lane, and fails on each file that uses more than 1 second of CPU time.
The hook runs this lane in full on each commit and must stay under 30 seconds, so each test file has a limit of 1 second
of CPU time. The CPU time is the user and system time of this process and its child processes. Clock time is not the
measure, because it changes with the load of the Mac.
A file that was slow before the limit sits in SLOW with its CPU time. A slow file outside SLOW is an offense.
Run `python3 scripts/scripts_lane.py <folder> [--limit <seconds>] [-v]`. The exit code is 1 on a failed test or an offense.
See ADR 0040.
"""
import argparse
import resource
import sys
import time
import unittest
from pathlib import Path

LIMIT = 1.0
SLOW = {
    "test_changed_apps.py": 0.99,
    "test_parallel.py": 0.17,
    "test_queue.py": 4.14,
    "test_readme_paths.py": 5.96,
    "test_rerun.py": 2.07,
    "test_scope.py": 0.47,
}
RULE = (
    "Rule: each test file of the scripts lane uses 1 second of CPU time or less, so the hook stays under 30 seconds "
    "(docs/adr/0040-a-rule-lives-in-a-script-and-its-prose-goes.md)."
)
FIX = "Fix: make the tests of the file faster, or move the slow tests to scripts/slow/, which the hook does not run."


def cpu_time() -> float:
    own, children = resource.getrusage(resource.RUSAGE_SELF), resource.getrusage(resource.RUSAGE_CHILDREN)
    return own.ru_utime + own.ru_stime + children.ru_utime + children.ru_stime

def run(folder: Path, limit: float, verbosity: int) -> tuple[unittest.TestResult, list[str]]:
    sys.path.insert(0, str(folder))
    runner = unittest.TextTestRunner(verbosity=verbosity)
    result = unittest.TextTestResult(runner.stream, True, verbosity)
    offenses = []
    began = time.perf_counter()
    result.startTestRun()
    for path in sorted(folder.glob("test_*.py")):
        start = cpu_time()
        unittest.defaultTestLoader.loadTestsFromName(path.stem).run(result)
        took = cpu_time() - start
        if took > limit and path.name not in SLOW:
            offenses.append(
                f"{path}:1  scripts/slow-test\n"
                f"  {path.name} uses {took:.2f} s of CPU time, over the limit of {limit:g} s.\n"
                f"  {RULE}\n"
                f"  {FIX}"
            )
    result.stopTestRun()
    result.printErrors()
    runner.stream.writeln(f"Ran {result.testsRun} tests in {time.perf_counter() - began:.3f}s")
    runner.stream.writeln("OK" if result.wasSuccessful() else f"FAILED (failures={len(result.failures)}, errors={len(result.errors)})")
    return result, offenses


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--limit", type=float, default=LIMIT)
    parser.add_argument("-v", action="store_const", const=2, default=1, dest="verbosity")
    args = parser.parse_args()
    result, offenses = run(args.folder, args.limit, args.verbosity)
    if offenses:
        print(f"{len(offenses)} offense{'' if len(offenses) == 1 else 's'}.\n")
        print("\n\n".join(offenses))
    sys.exit(0 if result.wasSuccessful() and not offenses else 1)
