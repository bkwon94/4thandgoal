"""
Prints the apps and packages to check for staged files or for changes since the merge base of a ref and HEAD.
It names the member of each group and each test file that scripts/select_rule.py selects.
"""
import os
import subprocess
import sys
from pathlib import Path

from select_rule import APP_GROUPS, owner, select

# The order of the apps on the line, which is the order the root Makefile runs them in. The site runs first.
APP_ORDER = ["site", "pipeline", "api"]


def _selected_owners(root: Path, files: list[str]) -> set[str]:
    """The folders, such as apps/site or packages/league, of each member that holds a selected group or test file."""
    selection = select(root, files)
    apps = {app for app, groups in APP_GROUPS.items() if set(groups) & set(selection.groups)}
    packages = {group for group in selection.groups if group.startswith("packages/")}
    return apps | packages | {str(owner(test)) for test in selection.tests}


def select_apps(root: Path, files: list[str]) -> list[str]:
    """The apps to check for the changed files, in APP_ORDER."""
    apps = {found.removeprefix("apps/") for found in _selected_owners(root, files) if found.startswith("apps/")}
    return [app for app in APP_ORDER if app in apps]


def select_packages(root: Path, files: list[str]) -> list[str]:
    """The packages to check for the changed files, by name in sorted order, such as league. Each package check runs
    both languages of the package."""
    owners = _selected_owners(root, files)
    return sorted(found.removeprefix("packages/") for found in owners if found.startswith("packages/"))


def _changed_files(ref: str) -> list[str]:
    """Committed, staged, unstaged, and new files since the merge base of the ref and HEAD."""
    def git(*args: str) -> str:
        return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout

    base = git("merge-base", ref, "HEAD").strip()
    files = git("diff", "--name-only", base).splitlines() + git("ls-files", "--others", "--exclude-standard").splitlines()
    return sorted(set(files))


def _staged_files() -> list[str]:
    """Read the commit index, with both paths of a rename and literal path bytes."""
    output = subprocess.check_output(["git", "diff", "--cached", "--name-only", "--no-renames", "-z"])
    return [os.fsdecode(path) for path in output.split(b"\0") if path]


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    files = _staged_files() if sys.argv[1] == "--staged" else _changed_files(sys.argv[1])
    # The apps come first, then the packages. The root Makefile tells them apart by the app names.
    checks = select_apps(root, files) + select_packages(root, files)
    if checks:
        print(" ".join(checks))


if __name__ == "__main__":
    main()
