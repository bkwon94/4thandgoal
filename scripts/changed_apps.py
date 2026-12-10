"""
Prints the checks of check-fast for staged files or for changes since the merge base of a ref and HEAD:
the apps and packages to check in full, the env of the site lane, or the pipeline test files to run.
It reads the selection of scripts/select_rule.py. A test file that the rule names alone, such as the tracker rule test
of a .scratch change, runs alone, and its member gets no full check.
The site lane runs `bun test --changed` against HEAD in the hook, because Bun compares a commit with the work tree and
the work tree holds the commit index. An agent run uses the merge base of its ref and HEAD.
Run `python3 scripts/changed_apps.py [--site-env | --pipeline-tests | --groups] (--staged | <ref>)`.
"""
import os
import subprocess
import sys
from pathlib import Path

from select_rule import APP_GROUPS, select

# The order of the apps on the line, which is the order the root Makefile runs them in. The site runs first.
APP_ORDER = ["site", "pipeline", "api"]
PIPELINE = "apps/pipeline/"


def _selected_owners(root: Path, files: list[str]) -> set[str]:
    """The folders, such as apps/site or packages/league, of each member that holds a selected group."""
    selection = select(root, files)
    apps = {app for app, groups in APP_GROUPS.items() if set(groups) & set(selection.groups)}
    return apps | {group for group in selection.groups if group.startswith("packages/")}


def select_apps(root: Path, files: list[str]) -> list[str]:
    """The apps to check in full for the changed files, in APP_ORDER."""
    apps = {found.removeprefix("apps/") for found in _selected_owners(root, files) if found.startswith("apps/")}
    return [app for app in APP_ORDER if app in apps]


def select_packages(root: Path, files: list[str]) -> list[str]:
    """The packages to check for the changed files, by name in sorted order, such as league. Each package check runs
    both languages of the package."""
    owners = _selected_owners(root, files)
    return sorted(found.removeprefix("packages/") for found in owners if found.startswith("packages/"))


def site_env(root: Path, files: list[str], base: str) -> str:
    """The env words of the site lane for scripts/bun-test.mjs. Empty for the full suite or for no site test."""
    selection = select(root, files)
    tests = [test for test in selection.tests if not test.startswith(PIPELINE)]
    listed = f"BUN_TEST_FILES={','.join(tests)}" if tests else ""
    if selection.site_unit == "full":
        return ""
    if selection.site_unit == "changed":
        return " ".join(filter(None, [f"BUN_TEST_BASE={base}", listed]))
    return f"BUN_TEST_ONLY_FILES=1 {listed}" if tests else ""


def pipeline_tests(root: Path, files: list[str]) -> list[str]:
    """The pipeline test files that the rule names alone, as paths from apps/pipeline."""
    return [test.removeprefix(PIPELINE) for test in select(root, files).tests if test.startswith(PIPELINE)]


def _git(*args: str) -> str:
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout


def _changed_files(base: str) -> list[str]:
    """Committed, staged, unstaged, and new files since the base."""
    files = _git("diff", "--name-only", base).splitlines() + _git("ls-files", "--others", "--exclude-standard").splitlines()
    return sorted(set(files))


def _staged_files() -> list[str]:
    """Read the commit index, with both paths of a rename and literal path bytes."""
    output = subprocess.check_output(["git", "diff", "--cached", "--name-only", "--no-renames", "-z"])
    return [os.fsdecode(path) for path in output.split(b"\0") if path]


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    kind = sys.argv[1] if sys.argv[1] in ("--site-env", "--pipeline-tests", "--groups") else "--checks"
    source = sys.argv[-1]
    base = "HEAD" if source == "--staged" else _git("merge-base", source, "HEAD").strip()
    files = _staged_files() if source == "--staged" else _changed_files(base)
    if kind == "--site-env":
        line = site_env(root, files, base)
    elif kind == "--groups":
        selection = select(root, files)
        line = f"==> select: groups {' '.join(selection.groups) or 'none'}; tests {' '.join(selection.tests) or 'none'}"
    elif kind == "--pipeline-tests":
        line = " ".join(pipeline_tests(root, files))
    else:
        # The apps come first, then the packages. The root Makefile tells them apart by the app names.
        line = " ".join(select_apps(root, files) + select_packages(root, files))
    if line:
        print(line)


if __name__ == "__main__":
    main()
