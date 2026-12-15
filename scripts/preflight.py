"""
Checks what one `4ag` skill needs before its first step, and runs the Merge sweep.

Run `python3 scripts/preflight.py <skill> [<slug>] [--dry-run]` at the root of the checkout or the worktree.

- The Merge sweep runs first, through `scripts/queue.py sweep`. A failed sweep or a failed `td` call prints a warning
  and stops nothing, because the queue is a view of the tracker and never blocks the work.
- A red last full run on `main`, from `scripts/main_run.py`, stops the skill and offers a `4ag:fix` run. In
  `4ag:fix` it only warns, because the run that fixes `main` must start.
- A plan file must exist in the checkout, on the branch of the feature, or on `main`. Each gap names the skill that writes it.
- A skill that calls GitHub needs `gh` and its login.
- A skill that makes worktrees and opens a PR needs a sandbox that can write to `.git` and call `gh`. Each probe is a
  read that changes nothing. A failed probe means the session needs the permission to write .git and call gh.
- A missing upkeep job prints a warning and stops nothing. Brian installs it with `node scripts/upkeep.mjs install`.
- The check of the global skills needs the skill list of the session, so it stays in each skill.

Exit code 0 means no gap. Exit code 1 means one gap or more, and each gap line gives the fix.
"""
from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

import main_run

CALL_TIMEOUT = 10
UPKEEP_LABEL = "com.4thandgoal.upkeep"

WRITERS = {"PLAN.md": "4ag:plan"}


@dataclass(frozen=True)
class Needs:
    files: tuple[str, ...] = ()
    gh_login: bool = False
    sandbox: bool = False


SKILLS = {
    "babysit": Needs(gh_login=True, sandbox=True),
    "build": Needs(files=("PLAN.md",), gh_login=True, sandbox=True),
    "fix": Needs(sandbox=True),
    "plan": Needs(),
}


def run(args: list[str], root: Path) -> subprocess.CompletedProcess:
    try:
        return subprocess.run(args, cwd=root, capture_output=True, text=True, timeout=CALL_TIMEOUT)
    except subprocess.TimeoutExpired:
        return subprocess.CompletedProcess(args, 1, "", f"no answer in {CALL_TIMEOUT} seconds")


def merge_sweep(root: Path, dry_run: bool) -> None:
    command = [sys.executable, str(Path(__file__).resolve().parent / "queue.py"), "sweep", "--root", str(root)]
    command += ["--dry-run"] if dry_run else []
    print(f"Merge sweep: python3 scripts/queue.py sweep{' --dry-run' if dry_run else ''}")
    sweep = run(command, root)
    print((sweep.stdout + sweep.stderr).rstrip())
    if sweep.returncode != 0:
        print(f"warning: the Merge sweep exited {sweep.returncode}. It stops nothing. The queue is behind the tracker.")


def upkeep_warning(root: Path) -> None:
    launchctl = shutil.which("launchctl")
    if launchctl and run([launchctl, "print", f"gui/{os.getuid()}/{UPKEEP_LABEL}"], root).returncode == 0:
        return
    print("warning: the upkeep job is not loaded. It stops nothing. "
          "Fix: run node scripts/upkeep.mjs install in the main checkout.")


def red_main_gaps(root: Path, skill: str, run: str | None) -> list[str]:
    code, text = main_run.check(run, root)
    print(text)
    if code == 0:
        return []
    if skill == "fix":
        print("warning: main is red. 4ag:fix goes on, so its run can fix main.")
        return []
    return ["preflight/red-main: main is red. Stop before the first step. "
            "Fix: offer Brian a 4ag:fix run that starts from the job log above."]


def has_file(root: Path, path: str, slug: str) -> bool:
    if (root / path).exists():
        return True
    return any(run(["git", "cat-file", "-e", f"{ref}:{path}"], root).returncode == 0 for ref in (slug, "main"))


def file_gaps(root: Path, slug: str | None, needs: Needs, skill: str) -> list[str]:
    if needs.files and not slug:
        return [f"preflight/slug: 4ag:{skill} needs the feature slug. Fix: run python3 scripts/preflight.py {skill} <slug>."]
    gaps = []
    for name in needs.files:
        path = f".scratch/{slug}/{name}"
        if not has_file(root, path, slug):
            gaps.append(f"preflight/file: {path} is missing. Stop. Fix: run {WRITERS[name]} {slug} first.")
    return gaps


def gh_gaps(root: Path, needs: Needs) -> list[str]:
    if not (needs.gh_login or needs.sandbox):
        return []
    if not shutil.which("gh"):
        return ["preflight/gh: gh is not on the PATH. Stop. Fix: install gh, then run gh auth login."]
    gaps = []
    if needs.gh_login and run(["gh", "auth", "status"], root).returncode != 0:
        gaps.append("preflight/gh: gh has no login. Stop. Fix: tell Brian to run gh auth login.")
    if needs.sandbox:
        gaps += sandbox_gaps(root)
    return gaps


def sandbox_gaps(root: Path) -> list[str]:
    fix = "Stop. Fix: tell Brian that the session needs the permission to write .git and call gh. Quote this line."
    gaps = []
    common = run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], root)
    if common.returncode != 0 or not os.access(common.stdout.strip(), os.W_OK):
        gaps.append(f"preflight/sandbox: no write to the git folder: {common.stderr.strip() or common.stdout.strip()}. {fix}")
    api = run(["gh", "api", "repos/{owner}/{repo}", "--jq", ".name"], root)
    if api.returncode != 0:
        gaps.append(f"preflight/sandbox: gh api failed: {' '.join(api.stderr.split())}. {fix}")
    return gaps


def tally(gaps: list[str]) -> str:
    return f"{len(gaps)} gap{'' if len(gaps) == 1 else 's'}."


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Check what one 4ag skill needs, and run the Merge sweep.")
    parser.add_argument("skill", choices=sorted(SKILLS))
    parser.add_argument("slug", nargs="?")
    parser.add_argument("--dry-run", action="store_true", help="run the Merge sweep as a dry run")
    parser.add_argument("--root", type=Path, default=Path.cwd(), help="the root of the checkout or the worktree")
    parser.add_argument("--main-run", help="a run id, or a file of gh run view --json output, to check in place of the last run on main")
    args = parser.parse_args(argv)
    merge_sweep(args.root, args.dry_run)
    upkeep_warning(args.root)
    needs = SKILLS[args.skill]
    gaps = red_main_gaps(args.root, args.skill, args.main_run) + file_gaps(args.root, args.slug, needs, args.skill) + gh_gaps(args.root, needs)
    for gap in gaps:
        print(gap)
    print(tally(gaps))
    return 1 if gaps else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
