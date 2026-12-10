"""
Runs one heavy run of the Mac in one of 2 slots: the hook, make check-fast, an evidence run, or a smoke run.
A third run waits for a free slot with no time limit, so a long wait never fails it, and the wait goes into waits.log.
Two site runs fit on the Mac. A third run made tests fail their timeouts, so the lock caps heavy runs, not agents.
waits.log shows if 2 slots are too few. See .scratch/fast-loop/PRD.md, stories 36 to 38.

A slot is a file with a flock. The kernel drops the lock when its process ends, so a run that dies leaves no slot held.
The file is not inheritable, so a process that the command leaves behind holds no slot either.
The lock folder is in the git common folder, which each worktree of the repo shares. HEAVY_RUN_FOLDER sets another
folder, for the tests.

Run `python3 -B scripts/heavy_run.py NAME -- COMMAND [ARG ...]`. The exit code is the code of the command.
"""
import fcntl
import os
import signal
import subprocess
import sys
import time
from pathlib import Path

SLOTS = 2
POLL_SECS = 0.2


def lock_folder() -> Path:
    if folder := os.environ.get("HEAVY_RUN_FOLDER"):
        return Path(folder)
    env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
    common = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], check=True, env=env,
                            cwd=Path(__file__).resolve().parent, capture_output=True, text=True).stdout.strip()
    return Path(common) / "heavy-run"


def try_lock(path: Path):
    handle = path.open("a")
    try:
        fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        handle.close()
        return None
    return handle


def try_slot(folder: Path):
    for number in range(1, SLOTS + 1):
        if slot := try_lock(folder / f"slot-{number}"):
            return slot
    return None


def take_slot(name: str, folder: Path):
    """The open file of a free slot. The turn lock lets one run at a time look for a slot, so no run passes a run that waits."""
    folder.mkdir(parents=True, exist_ok=True)
    turn = try_lock(folder / "turn")
    slot = try_slot(folder) if turn else None
    if not slot:
        start = time.monotonic()
        print(f"==> {name}: waits for a free slot ({SLOTS} heavy runs hold the {SLOTS} slots)", file=sys.stderr, flush=True)
        if not turn:
            turn = (folder / "turn").open("a")
            fcntl.flock(turn, fcntl.LOCK_EX)
        while not (slot := try_slot(folder)):
            time.sleep(POLL_SECS)
        secs = time.monotonic() - start
        with (folder / "waits.log").open("a") as log:
            log.write(f"{time.strftime('%Y-%m-%dT%H:%M:%S%z')} {name} waited {secs:.1f} s in {os.getcwd()}\n")
        print(f"==> {name}: got a slot after {secs:.1f} s", file=sys.stderr, flush=True)
    turn.close()
    return slot


def main(args: list[str]) -> int:
    if len(args) < 3 or args[1] != "--":
        print("usage: heavy_run.py NAME -- COMMAND [ARG ...]", file=sys.stderr)
        return 2
    name, command = args[0], args[2:]
    # A heavy run inside a heavy run uses the slot of the outer run, so two outer runs never wait on each other.
    if os.environ.get("HEAVY_RUN_HELD"):
        os.execvp(command[0], command)

    child = None
    forwarded = set()

    def forward(number: int, _frame) -> None:
        if child is None:
            sys.exit(128 + number)
        # Playwright skips its cleanup on a second signal, and a key press reaches the whole process group.
        if number not in forwarded:
            forwarded.add(number)
            child.send_signal(number)

    for number in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(number, forward)
    slot = take_slot(name, lock_folder())
    child = subprocess.Popen(command, env={**os.environ, "HEAVY_RUN_HELD": "1"})
    code = child.wait()
    slot.close()
    return code if code >= 0 else 128 - code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
