"""
Runs the test files of the scripts lane, and fails on each file that uses more than 1 second of CPU time.
The hook runs this lane in full on each commit and must stay under 30 seconds, so each test file has a limit of 1 second
of CPU time. The CPU time is the user and system time of this process and its child processes. Clock time is not the
measure, because it changes with the load of the Mac.
A slow file is an offense.
Run `python3 scripts/scripts_lane.py <folder> [--limit <seconds>] [-v]`. The exit code is 1 on a failed test or an offense.
SCRIPTS_LANE_JOBS sets how many files run at the same time, each in its own process. CI sets it to the CPU count of a
runner. The hook leaves it at 1, because the other lanes of the hook use the other CPUs.
See ADR 0040.
"""
import argparse
import io
import json
import os
import resource
import subprocess
import sys
import threading
import time
import unittest
from pathlib import Path

LIMIT = 1.0
RULE = (
    "Rule: each test file of the scripts lane uses 1 second of CPU time or less, so the hook stays under 30 seconds "
    "(docs/adr/0040-a-rule-lives-in-a-script-and-its-prose-goes.md)."
)
FIX = "Fix: make the tests of the file faster, or move the slow tests to scripts/slow/, which the hook does not run."


def cpu_time() -> float:
    own, children = resource.getrusage(resource.RUSAGE_SELF), resource.getrusage(resource.RUSAGE_CHILDREN)
    return own.ru_utime + own.ru_stime + children.ru_utime + children.ru_stime

def run_file(path: Path, limit: float, verbosity: int) -> tuple[str, int, int, int, bool, str | None]:
    """Runs one test file. Gives its output, its count of tests, failures, and errors, whether it passed, and its offense."""
    if str(path.parent) not in sys.path:
        sys.path.insert(0, str(path.parent))
    runner = unittest.TextTestRunner(stream=io.StringIO(), verbosity=verbosity)
    result = unittest.TextTestResult(runner.stream, True, verbosity)
    start = cpu_time()
    unittest.defaultTestLoader.loadTestsFromName(path.stem).run(result)
    took = cpu_time() - start
    result.printErrors()
    offense = None
    if took > limit:
        offense = (
            f"{path}:1  scripts/slow-test\n"
            f"  {path.name} uses {took:.2f} s of CPU time, over the limit of {limit:g} s.\n"
            f"  {RULE}\n"
            f"  {FIX}"
        )
    output = runner.stream.stream.getvalue()
    return output, result.testsRun, len(result.failures), len(result.errors), result.wasSuccessful(), offense


def run_apart(path: Path, limit: float, verbosity: int, slots: threading.Semaphore, results: dict) -> None:
    """Runs one test file in a child process of this script. Threads and a child process, not the multiprocessing module,
    because scripts/queue.py shadows the queue module that it imports."""
    command = [sys.executable, "-B", __file__, str(path.parent), "--limit", str(limit), "--file", path.name]
    with slots:
        done = subprocess.run(command + ["-v"] * (verbosity == 2), capture_output=True, text=True)
    *printed, last = done.stdout.rstrip("\n").split("\n") or [""]
    try:
        output, *counts = json.loads(last)
        results[path] = ("\n".join(printed) + "\n" * bool(printed) + output, *counts)
    except ValueError:
        results[path] = (done.stdout + done.stderr, 0, 0, 1, False, None)


def run(folder: Path, limit: float, verbosity: int, jobs: int = 1) -> tuple[bool, list[str]]:
    paths = sorted(folder.glob("test_*.py"))
    began = time.perf_counter()
    if jobs > 1:
        slots, found = threading.Semaphore(jobs), {}
        threads = [threading.Thread(target=run_apart, args=(path, limit, verbosity, slots, found)) for path in paths]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        results = [found[path] for path in paths]
    else:
        results = [run_file(path, limit, verbosity) for path in paths]
    for output, *_ in results:
        sys.stderr.write(output)
    ran, failures, errors = (sum(found[index] for found in results) for index in (1, 2, 3))
    passed = all(found[4] for found in results)
    sys.stderr.write(f"Ran {ran} tests in {time.perf_counter() - began:.3f}s\n")
    sys.stderr.write("OK\n" if passed else f"FAILED (failures={failures}, errors={errors})\n")
    return passed, [found[5] for found in results if found[5]]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--limit", type=float, default=LIMIT)
    parser.add_argument("-v", action="store_const", const=2, default=1, dest="verbosity")
    parser.add_argument("--file", help="run only this test file of the folder and print its result as JSON")
    args = parser.parse_args()
    if args.file:
        print(json.dumps(run_file(args.folder / args.file, args.limit, args.verbosity)))
        sys.exit(0)
    passed, offenses = run(args.folder, args.limit, args.verbosity, int(os.environ.get("SCRIPTS_LANE_JOBS", "1")))
    if offenses:
        print(f"{len(offenses)} offense{'' if len(offenses) == 1 else 's'}.\n")
        print("\n\n".join(offenses))
    sys.exit(0 if passed and not offenses else 1)
