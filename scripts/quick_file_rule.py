"""
Fails on a quick file with more than five items, a Kind that is not one kind of its folder, and a bad Test verdict value.
Run `python3 scripts/quick_file_rule.py [root]`. The exit code is 1 when a tracked file breaks a rule. See ADR 0016.
"""
import re
import sys
from pathlib import PurePosixPath

from tracker_files import Offense, line_of, report

KIND_OF_FOLDER = {"bugs": "bug", "quick-wins": "quick-win"}
ITEM_LIMIT = 5
ITEM = re.compile(r"^### \d+\.", re.MULTILINE)
KIND = re.compile(r"^Kind:[ \t]*(.*?)[ \t]*$", re.MULTILINE)
VERDICT = re.compile(r"^Test verdict:[ \t]*(\S*)(.*)$", re.MULTILINE)
VERDICT_WORDS = {"PASS", "FAIL", "BLOCKED", "pending", "none"}


def quick_offenses(path: str, text: str) -> list[Offense]:
    kind = KIND_OF_FOLDER[PurePosixPath(path).parent.name]
    found = []
    items = ITEM.findall(text)
    if len(items) > ITEM_LIMIT:
        found.append(Offense(path, 1, "quick/item-count", f"The quick file has {len(items)} items, and the limit is {ITEM_LIMIT}.",
                             f"a quick file has up to {ITEM_LIMIT} items", "move the last items to a second quick run."))
    for match in KIND.finditer(text):
        if match.group(1) != kind:
            found.append(Offense(path, line_of(text, match), "quick/kind", f"The Kind is {match.group(1)!r}, and the folder wants {kind!r}.",
                                 f"a quick file in this folder has one kind, {kind}", f"write Kind: {kind}, and move any other item to its own run."))
    if not KIND.search(text):
        found.append(Offense(path, 1, "quick/kind", "The quick file has no Kind line.", f"a quick file has the line Kind: {kind}", f"add Kind: {kind}."))
    for match in VERDICT.finditer(text):
        if match.group(1) not in VERDICT_WORDS:
            found.append(Offense(path, line_of(text, match), "quick/verdict", f"The Test verdict value is {match.group(1)!r}.",
                                 "a Test verdict is PASS, FAIL, BLOCKED, pending, or none", "write one of the five words."))
    return found


def offenses(files: dict[str, str]) -> list[Offense]:
    return [offense for path, text in files.items() if PurePosixPath(path).parent.name in KIND_OF_FOLDER and path.count("/") == 2
            for offense in quick_offenses(path, text)]


if __name__ == "__main__":
    sys.exit(report(offenses))
