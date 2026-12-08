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


_TRACKED: list[str] | None = None


def tracked_files() -> list[str]:
    global _TRACKED
    if _TRACKED is None:
        _TRACKED = subprocess.run(
            ["git", "ls-files"], cwd=ROOT, capture_output=True, text=True, check=True
        ).stdout.split()
    return _TRACKED


def exists(token: str, readme: Path) -> bool:
    path = re.sub(r":\d+$", "", token).rstrip("/")
    bases = (ROOT, readme.parent, package_root(readme))
    if any((base / path).exists() for base in bases):
        return True
    # A build output such as out/ is ignored by git and absent until a build runs.
    if any(subprocess.run(["git", "check-ignore", "-q", str((base / path).relative_to(ROOT))], cwd=ROOT).returncode == 0 for base in bases):
        return True
    # A README of a Python package names a file from its import root, such as league/jev_port.py. Match the tail of a tracked path.
    return any(name.endswith("/" + path) or ("/" + path + "/") in name for name in tracked_files())


def offenses() -> list[str]:
    found = []
    for readme in readmes():
        shown = readme.relative_to(ROOT)
        for number, line in enumerate(readme.read_text().splitlines(), start=1):
            for token in TOKEN.findall(line):
                if looks_like_a_path(token) and not exists(token, readme):
                    found.append(
                        f"{shown}:{number}  readme/missing-path\n"
                        f"  {shown} names {token}, which does not exist.\n"
                        "  Rule: a README names only paths that exist (docs/adr/0016-a-rule-is-a-test-that-prints-its-fix.md).\n"
                        "  Fix: correct the path, or remove the line."
                    )
    return found


class TheReadmePathRule(unittest.TestCase):
    def test_each_path_a_readme_names_exists(self):
        found = offenses()
        self.assertEqual(found, [], "\n" + "\n".join(found))


if __name__ == "__main__":
    unittest.main()
