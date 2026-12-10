"""
Reads the last full run of `Check` on `main` from GitHub, and says if `main` is red.

Run `python3 scripts/main_run.py [--run <id or file>]` at the root of the checkout or the worktree.
`scripts/preflight.py` runs it at the start of each `4ag` skill, so the fix of a red `main` starts from the real failure.

- A push to `main` starts the full run of `Check`. The newest completed one counts.
- A push of only the publish folders gets a select-rule run, not a full run. The `select` job output `full` shows which one a run was.
  The run list of `gh` does not show it without one more call per run, so each completed push run counts as the last full run.
- When the newest run is in progress, the newest completed run decides: red stops, green goes on. The output names the run in progress.
- No run, a green run, and only a run in progress go on. A cancelled run is no proof of a break, so it goes on too.
- A red run exits 1. The output names each failed job, the command for its job log, and a `4ag:quick` Bug run.
- A failed `gh` call prints a warning and exits 0, because a broken check must not block the work.
- `--run` takes a run id, or a file of `gh run view --json` output, in place of the newest run.

Exit code 0 means go on. Exit code 1 means `main` is red.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

CALL_TIMEOUT = 20
FIELDS = "databaseId,status,conclusion,url,displayTitle,headSha,jobs"
RED = ("failure", "timed_out", "startup_failure")


def gh(args: list[str], root: Path) -> str:
    done = subprocess.run(["gh", *args], cwd=root, capture_output=True, text=True, timeout=CALL_TIMEOUT)
    if done.returncode != 0:
        raise RuntimeError(" ".join(done.stderr.split()) or f"gh exited {done.returncode}")
    return done.stdout


def fetch(run: str | None, root: Path) -> tuple[dict | None, int | None]:
    if run and not run.isdigit():
        return json.loads(Path(run).read_text()), None
    pending = None
    if not run:
        listed = json.loads(gh(["run", "list", "--branch", "main", "--event", "push", "--workflow", "Check",
                                "--limit", "10", "--json", "databaseId,status"], root))
        if not listed:
            return None, None
        completed = [item for item in listed if item["status"] == "completed"]
        pending = listed[0]["databaseId"] if listed[0]["status"] != "completed" and completed else None
        run = str((completed if pending else listed)[0]["databaseId"])
    return json.loads(gh(["run", "view", run, "--json", FIELDS], root)), pending


def report(run: dict | None, pending: int | None = None) -> tuple[int, str]:
    code, text = judge(run)
    return code, text + (f"\nA newer run is in progress: run {pending}." if pending else "")


def judge(run: dict | None) -> tuple[int, str]:
    if run is None:
        return 0, "main has no run of Check yet. Go on."
    name = f"run {run['databaseId']} ({run['displayTitle']}, {run['headSha'][:8]})"
    if run["status"] != "completed":
        return 0, f"main has a run of Check in progress: {name}. Its result is not known yet. Go on."
    if run["conclusion"] == "success":
        return 0, f"main is green: {name}."
    if run["conclusion"] not in RED:
        return 0, f"The last run of Check on main ended as {run['conclusion']}: {name}. It is not red. Go on."
    failed = [f"- {job['name']}: {job['url']}" for job in run["jobs"] if job["conclusion"] in RED]
    return 1, "\n".join([
        f"main is red: {name}.",
        "Failed jobs:",
        *(failed or ["- none named. Open the run."]),
        f"Job log: gh run view {run['databaseId']} --log-failed",
        f"Run: {run['url']}",
        "Offer Brian a 4ag:quick Bug run that starts from this job log.",
    ])


def check(run: str | None, root: Path) -> tuple[int, str]:
    try:
        return report(*fetch(run, root))
    except (RuntimeError, OSError, ValueError, KeyError, subprocess.TimeoutExpired) as error:
        return 0, f"warning: the check of the last run of Check on main failed: {error}. It stops nothing."


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Read the last full run of Check on main, and say if main is red.")
    parser.add_argument("--run", help="a run id, or a file of gh run view --json output, in place of the newest run")
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="the root of the checkout or the worktree")
    args = parser.parse_args(argv)
    code, text = check(args.run, args.root)
    print(text)
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
