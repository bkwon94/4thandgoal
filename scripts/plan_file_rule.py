"""
Fails on a PR section of a plan file with a missing box, and on a test of a Live box with no feature of pick.json, no When, or no Then.
It also fails on a Then line that says what main does when the When line records no evidence/AT-<n>/main/.
The plans of PLANS_BEFORE_MAIN_EVIDENCE came before that rule and skip it.
Run `python3 scripts/plan_file_rule.py [root]`. The exit code is 1 when a tracked file breaks a rule. See ADR 0042.
"""
import json
import re
import sys
from pathlib import Path

from tracker_files import Offense, line_of, report

BOXES = ("Depends on", "Files", "Change", "Result", "Unit", "Live", "Perf")
LABELS = ("Flow:", "When:", "Then:")
PLAN = re.compile(r"^\.scratch/[^/]+/PLAN\.md$")
PR_SECTION = re.compile(r"^## (PR-\d+):.*?(?=^## |\Z)", re.MULTILINE | re.DOTALL)
BOX = re.compile(r"^- \[[ x]\] ([^:\n]+):[ \t]*(.*)$", re.MULTILINE)
NOT_APPLICABLE = re.compile(r"^n/a: \S")
NO_FLOW = re.compile(r"^none: \S")
TEST_BLOCK = re.compile(r"^AT-.*?(?=\n\n|\Z)", re.MULTILINE | re.DOTALL)
GOOD_ID = re.compile(r"^AT-([1-9]\d*): \S")
NAMES_MAIN = re.compile(r"`main`|\bon main\b", re.IGNORECASE)
PLANS_BEFORE_MAIN_EVIDENCE = {".scratch/multi-season/PLAN.md"}
PICK = Path(__file__).resolve().parent.parent / "verify-map" / "pick.json"


def feature_names() -> set[str]:
    return {feature["name"] for feature in json.loads(PICK.read_text())}


def test_offenses(path: str, text: str, block: re.Match, flows: set[str]) -> list[Offense]:
    lines = block.group(0).splitlines()
    line = line_of(text, block)
    good = GOOD_ID.match(lines[0])
    if not good:
        return [Offense(path, line, "plan/test-id", f"The test line {lines[0]!r} has no id and title in the form AT-<n>: <title>.",
                        "a test id is AT-<n>, with no leading zero, and a title follows it", "write the line as AT-<n>: <title>.")]
    name = f"AT-{good.group(1)}"
    if re.search(r"\bRetired\b", lines[0]):
        return []
    found = [Offense(path, line, "plan/test-line", f"{name} has no line that starts with {label}",
                     f"each test of a Live box has the lines {', '.join(LABELS)}", f"add the line {label}")
             for label in LABELS if not any(item.startswith(label) for item in lines)]
    for number, item in enumerate(lines, start=line):
        flow = item.removeprefix("Flow:").strip().strip("`").rstrip(".")
        if item.startswith("Flow:") and flow not in flows and not NO_FLOW.match(flow):
            found.append(Offense(path, number, "plan/flow", f"{name} names the feature {flow!r}, and pick.json has no such feature.",
                                 "each test of a Live box names a feature of verify-map/pick.json, or none: <reason>",
                                 "write the name of a feature of pick.json, or none: <reason> for a test with no site feature."))
    return found + main_evidence_offenses(path, name, lines, line)


def main_evidence_offenses(path: str, name: str, lines: list[str], line: int) -> list[Offense]:
    if path in PLANS_BEFORE_MAIN_EVIDENCE:
        return []
    main_folder = f"evidence/{name}/main/"
    when = " ".join(item for item in lines if item.startswith("When:"))
    return [Offense(path, number, "plan/main-evidence", f"{name} says what main does, and its When line records no {main_folder}.",
                    "a Then line that says what main does needs a When line that records it, so the Judge has evidence",
                    f"add to the When line: record what main does in {main_folder}, from a detached checkout of main. Or cut the sentence about main.")
            for number, item in enumerate(lines, start=line)
            if item.startswith("Then:") and NAMES_MAIN.search(item) and main_folder not in when]


def live_offenses(path: str, text: str, pr: str, box: re.Match, end: int, flows: set[str]) -> list[Offense]:
    if NOT_APPLICABLE.match(box.group(2)):
        return []
    blocks = list(TEST_BLOCK.finditer(text, box.end(), end))
    if not blocks:
        return [Offense(path, line_of(text, box), "plan/live-test", f"The Live box of {pr} has no test and no n/a reason.",
                        "a Live box holds tests AT-<n>: <title>, or says n/a: <reason>",
                        "add a test with the lines Flow:, When:, and Then:, or write n/a: <reason>.")]
    return [offense for block in blocks for offense in test_offenses(path, text, block, flows)]


def plan_offenses(path: str, text: str, flows: set[str]) -> list[Offense]:
    found = []
    for section in PR_SECTION.finditer(text):
        pr = section.group(1)
        boxes = list(BOX.finditer(text, section.start(), section.end()))
        names = {box.group(1) for box in boxes}
        found += [Offense(path, line_of(text, section), "plan/box", f"{pr} has no box {name}:",
                          f"each PR section has the boxes {', '.join(BOXES)}", f"add the line - [ ] {name}: <text>.")
                  for name in BOXES if name not in names]
        for box, after in zip(boxes, boxes[1:] + [None]):
            if box.group(1) == "Live":
                found += live_offenses(path, text, pr, box, after.start() if after else section.end(), flows)
    ids = [good.group(1) for line in text.splitlines() if (good := GOOD_ID.match(line))]
    found += [Offense(path, 1, "plan/test-id", f"AT-{number} appears {ids.count(number)} times.",
                      "a test id is unique in its plan file", "renumber the second test.")
              for number in sorted(set(ids), key=int) if ids.count(number) > 1]
    return found


def offenses(files: dict[str, str]) -> list[Offense]:
    plans = {path: text for path, text in files.items() if PLAN.match(path)}
    flows = feature_names() if plans else set()
    return [offense for path, text in plans.items() for offense in plan_offenses(path, text, flows)]


if __name__ == "__main__":
    sys.exit(report(offenses))
