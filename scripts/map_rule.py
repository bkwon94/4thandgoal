"""
Fails on a map with a missing heading, a decision ticket with a bad name or a missing header line, a done decision
ticket with no decision, and a done decision ticket that the map does not list.
Run `python3 scripts/map_rule.py [root]`. The exit code is 1 when a tracked file breaks a rule. See ADR 0016.
"""
import re
import sys
from pathlib import PurePosixPath

from tracker_files import Offense, features, in_folder, line_of, missing_lines, report, section, status

DECISION_NAME = re.compile(r"^\d{2}-(?:grill|research|prototype|spec)-[a-z0-9]+(?:-[a-z0-9]+)*\.md$")
MAP_HEADINGS = ("DESTINATION", "DECISIONS SO FAR", "NOT YET SPECIFIED", "OUT OF SCOPE")
DECISION_LINES = ("Map:", "**Kind:**", "**Blocked by:**", "**Status:**")


def map_offenses(path: str, text: str) -> list[Offense]:
    return [Offense(path, 1, "plan/map", f"The map has no heading ## {heading}.",
                    "a map has the headings " + ", ".join(MAP_HEADINGS), f"add ## {heading}, with \"None.\" if it has no item.")
            for heading in MAP_HEADINGS if not section(text, heading)]


def decision_offenses(decisions: dict[str, str], map_text: str) -> list[Offense]:
    found = []
    listed = section(map_text, "DECISIONS SO FAR")
    for path, text in decisions.items():
        name = PurePosixPath(path).name
        if not DECISION_NAME.match(name):
            found.append(Offense(path, 1, "plan/decision-name", "The decision ticket file name has no number, kind, and slug.",
                                 "a decision ticket is decisions/<NN>-<kind>-<slug>.md, with the kind grill, research, "
                                 "prototype, or spec", "rename the file, such as 02-grill-the-cap.md."))
        found += missing_lines(path, text, DECISION_LINES, "decision ticket", "plan/decision-header")
        if status(text) != "done":
            continue
        decision = section(text, "Decision")
        if not decision or decision.group(1).strip() in {"", "None yet."}:
            found.append(Offense(path, line_of(text, decision) if decision else 1, "plan/decision",
                                 "The decision ticket is done, and its ## Decision holds no decision.",
                                 "a done decision ticket holds the decision, the reason, and who decided it",
                                 "replace \"None yet.\" with the decision."))
        if map_text and not (listed and f"decisions/{name}" in listed.group(1)):
            found.append(Offense(path, 1, "plan/map-line", "The decision ticket is done, and the map has no line for it.",
                                 "the map lists each done decision ticket under ## DECISIONS SO FAR",
                                 f"move its line to ## DECISIONS SO FAR, with the path decisions/{name}."))
    return found


def offenses(files: dict[str, str]) -> list[Offense]:
    found = []
    for name in features(files):
        base = f".scratch/{name}"
        map_text = files.get(f"{base}/MAP.md", "")
        found += decision_offenses(in_folder(files, f"{base}/decisions"), map_text)
        if map_text:
            found += map_offenses(f"{base}/MAP.md", map_text)
    return found


if __name__ == "__main__":
    sys.exit(report(offenses))
