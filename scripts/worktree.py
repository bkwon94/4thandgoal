"""
Adds the worktree of a branch at .claude/worktrees/<branch> of the main checkout, and installs
its packages. Run it from the main checkout or from any worktree. See 4ag:build and 4ag:fix.

The worktree is sparse: it drops the evidence of each other feature, about 1 GB of PNG files under .scratch/*/evidence/
and .scratch/*/pr-*/evidence/.
The feature is the branch without its suffix -<NN>, -fix-<letter>, -flags, or -pr-<n>. --detach checks out the base with no
branch, for a scratch worktree such as <slug>-flags.

--remove <run> removes each worktree of a run, with its node_modules and .next, so the disk and the swap stay free. It
keeps the branches, refuses work that no commit holds unless --force is set, and skips the worktree of this shell.

A new worktree has no node_modules and no .venv, and the hook installs nothing, so the first commit fails without the
installs. The script runs pnpm install --frozen-lockfile and uv sync --all-packages when the lock file of each exists.
pnpm runs in apps/site, because its package.json pins the pnpm version. An install by another version makes the first
pnpm script install again, under the tests that run.

A branch that exists keeps its commits: the script reuses its worktree, or adds one on it. A new branch starts from the
base. Exit code 0 means the worktree is ready or removed, and the last line of an add is its path. Exit code 1 means
a failed step, and the output gives the fix.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

# WARNING: git sparse-checkout reads the patterns in order with the last match winning, and only the non-cone mode accepts a "!" pattern.
DROP_EVIDENCE = ["/*", "!/.scratch/*/evidence/", "!/.scratch/*/pr-*/evidence/"]
RUN_SUFFIX = re.compile(r"-(\d{2}|fix-[a-z]|flags|pr-\d+)$")
INSTALLS = (("pnpm-lock.yaml", "apps/site", ["pnpm", "install", "--frozen-lockfile"]),
            ("uv.lock", ".", ["uv", "sync", "--all-packages"]))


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


def main_checkout() -> Path:
    common = git("rev-parse", "--path-format=absolute", "--git-common-dir").stdout.strip()
    return Path(common).parent.resolve()


def add(branch: str, base: str, detach: bool) -> Path:
    main = main_checkout()
    tree = main / ".claude" / "worktrees" / branch
    found = tree if detach and tree.is_dir() else worktree_of(branch)
    if found:
        print(f"Reuse the worktree of {branch}.")
        return found
    exists = git("rev-parse", "--verify", "-q", f"refs/heads/{branch}").returncode == 0
    if detach:
        command = ["--detach", str(tree), base]
    else:
        command = [str(tree), branch] if exists else ["-b", branch, str(tree), base]
    run = git("-C", str(main), "worktree", "add", "--no-checkout", *command)
    if run.returncode != 0:
        raise SystemExit(f"git worktree add failed: {run.stderr.strip()}")
    sparse(tree, feature_of(branch))
    return tree


def feature_of(branch: str) -> str:
    """The feature slug of a feature branch, a fix branch, a flags worktree, or a section branch."""
    return RUN_SUFFIX.sub("", branch)


def sparse(tree: Path, feature: str) -> None:
    """Sets the patterns before the first checkout, so git never writes the evidence of other features to the disk."""
    for args in (("sparse-checkout", "set", "--no-cone", *DROP_EVIDENCE, f"/.scratch/{feature}/evidence/",
                                                         f"/.scratch/{feature}/pr-*/evidence/"),
                 ("read-tree", "-m", "-u", "HEAD")):
        run = git("-C", str(tree), *args)
        if run.returncode != 0:
            raise SystemExit(f"git {args[0]} failed: {run.stderr.strip()}")


def run_trees(main: Path, run: str) -> list[Path]:
    """The worktrees of a run: .claude/worktrees/<run>, and each <run>-<NN>, <run>-fix-<letter>, and <run>-flags."""
    home = main / ".claude" / "worktrees"
    trees = [Path(line.removeprefix("worktree ")).resolve()
             for line in git("worktree", "list", "--porcelain").stdout.splitlines() if line.startswith("worktree ")]
    return [tree for tree in trees if tree.parent == home and run in (tree.name, feature_of(tree.name))]


def remove(run: str, force: bool) -> int:
    """Git deletes the whole folder, with the ignored node_modules and .next. The branches stay for a second start."""
    main = main_checkout()
    here = Path.cwd().resolve()
    code = 0
    for tree in run_trees(main, run):
        if here.is_relative_to(tree):
            print(f"Skip {tree}: this shell runs in it. Run the script again in the main checkout {main}.")
            code = 1
            continue
        out = git("-C", str(main), "worktree", "remove", *(["--force"] if force else []), str(tree))
        if out.returncode != 0:
            print(f"{out.stderr.strip()}\nCommit or put back the work in {tree}, or run again with --force to drop it.")
            code = 1
        else:
            print(f"Removed {tree}.")
    return code


def install(tree: Path) -> int:
    for lock, folder, command in INSTALLS:
        if not (tree / lock).exists():
            continue
        print("Run: " + " ".join(command), flush=True)
        if subprocess.run(command, cwd=tree / folder).returncode != 0:
            print(f"{' '.join(command)} failed in {tree / folder}. Fix the error above, then run this script again.")
            return 1
    return 0


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Add the worktree of a branch and install its packages, or remove "
                                                 "each worktree of a run.")
    parser.add_argument("branch", help="the branch <feature> or <feature>-pr-<n>, or the run to remove")
    parser.add_argument("base", nargs="?", help="the branch that a new branch starts from, such as main or <slug>")
    parser.add_argument("--detach", action="store_true", help="check out the base with no branch, such as <slug>-flags")
    parser.add_argument("--remove", action="store_true", help="remove each worktree of the run <branch>")
    parser.add_argument("--force", action="store_true", help="with --remove, also drop the work that no commit holds")
    args = parser.parse_args(argv)
    if args.remove:
        return remove(args.branch, args.force)
    if not args.base:
        parser.error("the base is required, unless --remove is set")
    tree = add(args.branch, args.base, args.detach)
    code = install(tree)
    if code == 0:
        print(tree)
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
