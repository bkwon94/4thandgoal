"""
Tests that each README under apps/ and packages/ names only repo paths that exist.
A stale path in a README sends an agent to a file that is gone (ADR 0016 report shape).
"""
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKEN = re.compile(r"`([^`\n]+)`")
EXTENSIONS = (".py", ".ts", ".tsx", ".md", ".json", ".mjs", ".toml", ".yml")
PACKAGE_MARKERS = ("package.json", "pyproject.toml")


def readmes() -> list[Path]:
    listed = subprocess.run(
        ["git", "ls-files", "apps/**README.md", "packages/**README.md"],
        cwd=ROOT, capture_output=True, text=True, check=True,
    ).stdout.split()
    return [ROOT / name for name in listed if (ROOT / name).is_file()]


def looks_like_a_path(token: str) -> bool:
    if re.search(r"[\s*?\[{<]", token) or "://" in token:
        return False
    # A leading slash is a URL route, ~ is a home folder, $ is a shell variable, and NN is a number placeholder.
    if token.startswith(("/", "~")) or "$" in token or "NN" in token:
        return False
    # An npm specifier such as @ui-sdk/react or next/navigation names a package, not a repo path.
    if token.startswith("@") or token.split("/")[0] in node_modules_names():
        return False
    return "/" in token or token.endswith(EXTENSIONS)


_NODE_MODULES: set[str] | None = None


def node_modules_names() -> set[str]:
    global _NODE_MODULES
    if _NODE_MODULES is None:
        folder = ROOT / "node_modules"
        _NODE_MODULES = {p.name for p in folder.iterdir()} if folder.is_dir() else set()
    return _NODE_MODULES


def package_root(readme: Path) -> Path:
    for folder in readme.parents:
        if any((folder / marker).exists() for marker in PACKAGE_MARKERS):
            return folder
        if folder == ROOT:
            break
    return ROOT


_TRACKED: str | None = None


def tracked_files() -> str:
    """Each tracked path, one per line, with a line end after the last path."""
    global _TRACKED
    if _TRACKED is None:
        names = subprocess.run(
            ["git", "ls-files"], cwd=ROOT, capture_output=True, text=True, check=True
        ).stdout.split()
        _TRACKED = "\n".join(names) + "\n"
    return _TRACKED


def candidates(token: str, readme: Path) -> list[Path]:
    """The paths that a token can name: from the repo root, from the folder of the README, and from its package."""
    path = re.sub(r":\d+$", "", token).rstrip("/")
    return [base / path for base in (ROOT, readme.parent, package_root(readme))]


def ignored(paths: list[Path]) -> set[Path]:
    """The paths that git ignores, read in one call. A build output such as out/ is absent until a build runs."""
    names = "\n".join(str(path.relative_to(ROOT)) for path in paths)
    listed = subprocess.run(["git", "check-ignore", "--stdin"], cwd=ROOT, input=names, capture_output=True,
                            text=True).stdout
    return {ROOT / name for name in listed.splitlines()}


def tail_of_a_tracked_path(token: str) -> bool:
    """A README of a Python package names a file from its import root, such as league/jev_port.py."""
    path = re.sub(r":\d+$", "", token).rstrip("/")
    return ("/" + path + "\n") in tracked_files() or ("/" + path + "/") in tracked_files()


def offenses() -> list[str]:
    tokens = [(readme, number, token) for readme in readmes()
              for number, line in enumerate(readme.read_text().splitlines(), start=1)
              for token in TOKEN.findall(line) if looks_like_a_path(token)]
    absent = [(readme, number, token) for readme, number, token in tokens
              if not any(path.exists() for path in candidates(token, readme))]
    skipped = ignored([path for readme, _, token in absent for path in candidates(token, readme)
                       if path.resolve().is_relative_to(ROOT)])
    found = []
    for readme, number, token in absent:
        shown = readme.relative_to(ROOT)
        if not skipped & set(candidates(token, readme)) and not tail_of_a_tracked_path(token):
            found.append(
                f"{shown}:{number}  readme/missing-path\n"
                f"  {shown} names {token}, which does not exist.\n"
                "  Rule: a README names only paths that exist (docs/adr/0016-the-rules-are-checks.md).\n"
                "  Fix: correct the path, or remove the line."
            )
    return found


class TheReadmePathRule(unittest.TestCase):
    def test_each_path_a_readme_names_exists(self):
        found = offenses()
        self.assertEqual(found, [], "\n" + "\n".join(found))


if __name__ == "__main__":
    unittest.main()
