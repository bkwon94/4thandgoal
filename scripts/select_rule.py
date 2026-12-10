"""
Maps changed paths to the tests that must run: the test groups, and the single test files that read a record.
The commit hook and make check-fast read it through scripts/changed_apps.py. A record, in the sense of the evidence
checks in scripts/scope.py, selects only the test files that read it, so both give one answer for GLOSSARY.md.
Run `python3 scripts/select_rule.py [--base <ref>] <path>...` with paths from the repo root.
"""
import json
import re
import sys
import tomllib
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

import path_readers
import scope

# The groups of each app. A group has the name of its CI job. Each package is one group, such as packages/league.
# Only a path that READERS of scripts/path_readers.py names selects the site browser group (ADR 0041).
APP_GROUPS = {
    "apps/site": ("site-unit", "site-browser"),
    "apps/pipeline": ("pipeline-parallel", "pipeline-serial"),
    "apps/api": ("api",),
}

# The paths of a member that force the full set, by the start of the path. The member map cannot see what they change:
# the settings and the preload of `bun test`, and the design parts and lint rules that each page uses. A path of code
# outside every member forces the full set too, such as a lock file, the Makefile, or a workflow.
FULL_STARTS = ("apps/site/bunfig.toml", "apps/site/test/", "packages/design/")
# The package tests and the api tests import the helper modules of this folder through sys.path, and no workspace file
# lists that edge. So a change to a file here that is no test file forces the full set.
SHARED_TESTS = "apps/pipeline/tests/"
# The tests of other Python members read these fixtures by path. A change selects every Python group.
SHARED_FIXTURES = ("apps/pipeline/tests/fixtures/", "apps/api/tests/fixtures/")

TRACKER_TESTS = ("apps/pipeline/tests/test_rule_tracker.py", "apps/site/src/tracker-rule.test.ts")
README_TESTS = ("apps/pipeline/tests/test_rule_readmes.py", "apps/site/src/readme-rule.test.ts")
HARNESS_TESTS = ("apps/pipeline/tests/test_rule_harness.py",)
# The test files that read a record, by the start of the path. A record with no start here selects no test, such as
# GLOSSARY.md or an ADR. The README rule tests list each tracked file, so they read the names under .scratch/ too.
RECORD_READERS = {".scratch/": TRACKER_TESTS + README_TESTS, "docs/agents/state.md": TRACKER_TESTS}
# The README rule and the harness rule read the files of these names in every folder of the repo.
RULES_FILES = ("CLAUDE.md", "AGENTS.md")

PNPM_GLOB = re.compile(r"""^\s*-\s*["']?([^"'#\s]+)["']?""")


@dataclass(frozen=True)
class Selection:
    """The tests to run. When `full` is True, `groups` holds every group."""
    full: bool
    # In the order of APP_GROUPS, then the packages by name.
    groups: list[str]
    # Single test files, as paths from the repo root.
    tests: list[str]
    # How the site unit group runs: "full", "changed" with a Bun `--changed` base, or "none".
    site_unit: str


def _python_members(root: Path) -> dict[str, tuple[Path, set[str]]]:
    """Each uv member by name: its folder, and the names of the workspace members it lists."""
    globs = tomllib.loads((root / "pyproject.toml").read_text())["tool"]["uv"]["workspace"]["members"]
    members: dict[str, tuple[Path, set[str]]] = {}
    for pattern in globs:
        for folder in sorted(root.glob(pattern)):
            project = tomllib.loads((folder / "pyproject.toml").read_text())
            sources = project.get("tool", {}).get("uv", {}).get("sources", {})
            needs = {name for name, source in sources.items() if source.get("workspace")}
            members[project["project"]["name"]] = (folder.relative_to(root), needs)
    return members


def _site_members(root: Path) -> dict[str, tuple[Path, set[str]]]:
    """Each pnpm member by name: its folder, and the names of the workspace members it lists."""
    lines = (root / "pnpm-workspace.yaml").read_text().splitlines()
    globs = [match.group(1) for line in lines if (match := PNPM_GLOB.match(line))]
    members: dict[str, tuple[Path, set[str]]] = {}
    for pattern in globs:
        for folder in sorted(root.glob(pattern)):
            package = json.loads((folder / "package.json").read_text())
            listed = {**package.get("dependencies", {}), **package.get("devDependencies", {}),
                      **package.get("peerDependencies", {})}
            needs = {name for name, spec in listed.items() if str(spec).startswith("workspace:")}
            members[package["name"]] = (folder.relative_to(root), needs)
    return members


def owner(path: str) -> str | None:
    """The folder that owns a path, such as apps/site or packages/league. None for a path outside both."""
    parts = PurePosixPath(path).parts
    if len(parts) > 2 and parts[0] in ("apps", "packages"):
        return f"{parts[0]}/{parts[1]}"
    return None


def _forces_full(path: str, members: set[str]) -> bool:
    """True for a path that can change any test: a shared file, or a path of code that no member owns."""
    if path.startswith(SHARED_FIXTURES):
        return False
    if path.startswith(SHARED_TESTS) and not PurePosixPath(path).name.startswith("test_"):
        return True
    if path.startswith(FULL_STARTS):
        return True
    readers = path_readers.readers(path)
    return path_readers.EVERY_GROUP in readers or (owner(path) not in members and not scope.is_record(path)
                                                   and not readers)


def _readers(path: str) -> set[str]:
    """The single test files that read a path."""
    tests = {item for item in path_readers.readers(path) if "/" in item}
    tests |= {test for start, readers in RECORD_READERS.items() if path.startswith(start) for test in readers}
    if PurePosixPath(path).name in RULES_FILES:
        tests.update(README_TESTS + HARNESS_TESTS)
    return tests


def _groups_of(owners: set[str], named: set[str] = frozenset()) -> list[str]:
    """The groups of the member folders and the named groups, in the order of APP_GROUPS, then the packages by name."""
    apps = [group for app, groups in APP_GROUPS.items() for group in groups
            if (app in owners and group != path_readers.SITE_BROWSER) or group in named]
    return apps + sorted(found for found in owners if found.startswith("packages/"))


def select(root: Path, files: list[str]) -> Selection:
    """The tests that the changed files select.

    A path in a member selects the member and each member that needs it. A path in a package selects both of its
    languages, because the published file joins them (ADR 0011). A record selects only the test files that read it.
    A path of code with no member forces the full set, so the rule never skips a test that it does not know.
    """
    tests = sorted({test for path in files for test in _readers(path)})
    python = _python_members(root)
    members = {**python, **_site_members(root)}
    owner_of = {name: str(owner(f"{folder}/x")) for name, (folder, _) in members.items()}
    if any(_forces_full(path, set(owner_of.values())) for path in files):
        return Selection(True, _groups_of(set(owner_of.values()), {path_readers.SITE_BROWSER}), tests, "full")
    changed = {owner(path) for path in files if not path.startswith(SHARED_FIXTURES)}
    selected = {name for name, found in owner_of.items() if found in changed}
    if any(path.startswith(SHARED_FIXTURES) for path in files):
        selected |= set(python)
    # Add each member that needs a selected member, until no member is left to add.
    while more := {name for name, (_, needs) in members.items() if needs & selected} - selected:
        selected |= more
    named = {item for path in files for item in path_readers.readers(path) if "/" not in item}
    groups = _groups_of({owner_of[name] for name in selected}, named)
    site_unit = "full" if path_readers.SITE_UNIT in named else "changed" if path_readers.SITE_UNIT in groups else "none"
    return Selection(False, groups, tests, site_unit)


def main() -> None:
    files = sys.argv[1:]
    base = files[1] if files[:1] == ["--base"] else "<base>"
    files = files[2:] if files[:1] == ["--base"] else files
    selection = select(Path(__file__).resolve().parent.parent, files)
    print(scope.select(files)[0])
    print(f"full: {'yes' if selection.full else 'no'}")
    print(f"groups: {' '.join(selection.groups) or 'none'}")
    print(f"site-unit: {f'bun test --changed={base}' if selection.site_unit == 'changed' else selection.site_unit}")
    print(f"tests: {' '.join(selection.tests) or 'none'}")


if __name__ == "__main__":
    main()
