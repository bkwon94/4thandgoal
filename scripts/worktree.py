"""
Adds the worktree of a Spec branch or a Ticket branch at .claude/worktrees/<branch> of the main checkout, and installs
its packages. Run it from the main checkout or from any worktree. See 4ag:implement build.md and 4ag:quick.

A new worktree has no node_modules and no .venv, and the hook installs nothing, so the first commit fails without the
installs. The script runs pnpm install --frozen-lockfile and uv sync --all-packages when the lock file of each exists.

A branch that exists keeps its commits: the script reuses its worktree, or adds one on it. A new branch starts from the
base. Exit code 0 means the worktree is ready, and the last line is its path. Exit code 1 means a failed step.
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

INSTALLS = (("pnpm-lock.yaml", ["pnpm", "install", "--frozen-lockfile"]), ("uv.lock", ["uv", "sync", "--all-packages"]))


def git(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], capture_output=True, text=True)


def worktree_of(branch: str) -> Path | None:
    """The path of the worktree that has the branch checked out, or None."""
    path = None
    for line in git("worktree", "list", "--porcelain").stdout.splitlines():
        if line.startswith("worktree "):
            path = Path(line.removeprefix("worktree "))
        elif line == f"branch refs/heads/{branch}":
            return path
    return None


def add(branch: str, base: str) -> Path:
    tree = worktree_of(branch)
    if tree:
        print(f"Reuse the worktree of {branch}.")
        return tree
    common = git("rev-parse", "--path-format=absolute", "--git-common-dir").stdout.strip()
    main = Path(common).parent
    tree = main / ".claude" / "worktrees" / branch
    exists = git("rev-parse", "--verify", "-q", f"refs/heads/{branch}").returncode == 0
    command = [str(tree), branch] if exists else ["-b", branch, str(tree), base]
    run = git("-C", str(main), "worktree", "add", *command)
    if run.returncode != 0:
        raise SystemExit(f"git worktree add failed: {run.stderr.strip()}")
    return tree


def install(tree: Path) -> int:
    for lock, command in INSTALLS:
        if not (tree / lock).exists():
            continue
        print("Run: " + " ".join(command), flush=True)
        if subprocess.run(command, cwd=tree).returncode != 0:
            print(f"{' '.join(command)} failed in {tree}. Fix the error above, then run this script again.")
            return 1
    return 0


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Add the worktree of a branch and install its packages.")
    parser.add_argument("branch", help="the Spec branch <slug> or the Ticket branch <slug>-<NN>")
    parser.add_argument("base", help="the branch that a new branch starts from, such as main or <slug>")
    args = parser.parse_args(argv)
    tree = add(args.branch, args.base)
    code = install(tree)
    if code == 0:
        print(tree)
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
