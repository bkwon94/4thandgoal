"""
The shared reader of the tracker Rule tests: tracker_refs_rule.py, map_rule.py, and tracker_formats_rule.py.
It reads the tracked files only, through git ls-files, so the hook and CI read the same set. See ADR 0016.

A feature is in the new shape when it has a MAP.md or an ACCEPTANCE.md. An old feature keeps its old shape, and the
rules skip it. A closed feature, whose tickets are each done or wontfix, is a record, so the rules skip it too.
"""
import os
import re
import subprocess
import sys
from pathlib import Path, PurePosixPath
from typing import Callable, NamedTuple

ADR = "docs/adr/0016-the-rules-are-checks.md"
CLOSED = {"done", "wontfix"}
STATUS = re.compile(r"^(?:\*\*)?Status:(?:\*\*)?[ \t]*(\S*)", re.MULTILINE)
READ = re.compile(r"^\.scratch/[^/]+/(?:MAP|PRD|ACCEPTANCE)\.md$|^\.scratch/[^/]+/(?:issues|decisions)/[^/]+(?<!\.notes)\.md$"
                  r"|^\.scratch/(?:bugs|quick-wins)/[^/]+\.md$|^docs/agents/state\.md$")


class Offense(NamedTuple):
    path: str
    line: int
    rule_id: str
    what: str
    rule: str
    fix: str

    def __str__(self) -> str:
        return (f"{self.path}:{self.line}  {self.rule_id}\n  {self.what}\n"
                f"  Rule: {self.rule} ({ADR}).\n  Fix: {self.fix}")


def tracked(root: Path) -> dict[str, str]:
    """The text of each tracked file under .scratch and of the state file, by its path from the root."""
    env = {key: value for key, value in os.environ.items() if key not in {"GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"}}
    paths = subprocess.run(["git", "ls-files", ".scratch", "docs/agents/state.md"], cwd=root, check=True,
                           capture_output=True, text=True, env=env).stdout.splitlines()
    return {path: (root / path).read_text() for path in paths if READ.match(path) and (root / path).is_file()}


def line_of(text: str, match: re.Match) -> int:
    return text.count("\n", 0, match.start()) + 1


def status(text: str) -> str:
    match = STATUS.search(text)
    return match.group(1).lower().rstrip(".,;:") if match else "none"


def in_folder(files: dict[str, str], folder: str) -> dict[str, str]:
    return {path: text for path, text in files.items() if str(PurePosixPath(path).parent) == folder}


def features(files: dict[str, str]) -> list[str]:
    """Each open feature in the new shape."""
    names = sorted({path.split("/")[1] for path in files if path.count("/") >= 2})
    new = [name for name in names if {f".scratch/{name}/MAP.md", f".scratch/{name}/ACCEPTANCE.md"} & files.keys()]
    return [name for name in new if not (tickets := in_folder(files, f".scratch/{name}/issues"))
            or any(status(text) not in CLOSED for text in tickets.values())]


def section(text: str, heading: str) -> re.Match | None:
    return re.search(rf"^## {heading}[ \t]*\n(.*?)(?=^## |\Z)", text, re.MULTILINE | re.DOTALL)


def missing_lines(path: str, text: str, labels: tuple[str, ...], kind: str, rule_id: str) -> list[Offense]:
    return [Offense(path, 1, rule_id, f"The {kind} has no line that starts with {label}.",
                    f"each {kind} starts with the lines {', '.join(labels)}", f"add the line {label}.")
            for label in labels if not re.search(rf"^{re.escape(label)}", text, re.MULTILINE)]


def report(offenses_of: Callable[[dict[str, str]], list[Offense]]) -> int:
    """Print the offenses of the tracked files under argv[1], or under the current folder. Return the exit code."""
    found = offenses_of(tracked(Path(sys.argv[1] if len(sys.argv) > 1 else ".")))
    print("\n".join(str(offense) for offense in found), end="\n" if found else "")
    return 1 if found else 0
