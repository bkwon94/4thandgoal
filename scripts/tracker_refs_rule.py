"""
Fails on a bad ticket file name, a Blocked by number with no ticket, and a state row that skips the lowest open ticket.
Run `python3 scripts/tracker_refs_rule.py [root]`. The exit code is 1 when a tracked file breaks a rule. See ADR 0016.
"""
import re
import sys
from pathlib import PurePosixPath

from tracker_files import CLOSED, Offense, features, in_folder, line_of, report, status

BLOCKED_BY = re.compile(r"^(?:\*\*)?Blocked by:(?:\*\*)?(.*)$", re.MULTILINE)
# A ticket number has two digits. A PR number such as #13 and a part of a date such as 2026-11-10 are no ticket number.
NUMBER = re.compile(r"(?<![#\w-])(\d{2})(?![\w-])")
TICKET_NAME = re.compile(r"^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$")


def blocked_by_offenses(folder: dict[str, str]) -> list[Offense]:
    numbers = {PurePosixPath(path).name[:2] for path in folder}
    offenses = []
    for path, text in folder.items():
        for match in BLOCKED_BY.finditer(text):
            for number in sorted(set(NUMBER.findall(match.group(1))) - numbers):
                offenses.append(Offense(path, line_of(text, match), "tracker/blocked-by",
                                        f"The Blocked by line names {number}, and this folder has no ticket {number}.",
                                        "each Blocked by number names a ticket of the same folder",
                                        "correct the number, or remove it."))
    return offenses


def name_offenses(tickets: dict[str, str]) -> list[Offense]:
    return [Offense(path, 1, "tracker/ticket-name", "The ticket file name has no two-digit number and slug.",
                    "a ticket file is issues/<NN>-<slug>.md", "rename the file, such as 03-fix-the-draw.md.")
            for path in tickets if not TICKET_NAME.match(PurePosixPath(path).name)]


def state_offenses(files: dict[str, str], names: list[str]) -> list[Offense]:
    text = files.get("docs/agents/state.md", "")
    found = []
    for number, row in enumerate(text.splitlines(), start=1):
        cells = [cell.strip().strip("`") for cell in row.strip().strip("|").split("|")]
        if not row.startswith("|") or len(cells) < 3 or cells[0] not in names:
            continue
        tickets = in_folder(files, f".scratch/{cells[0]}/issues")
        lowest = min(PurePosixPath(path).name[:2] for path, ticket in tickets.items() if status(ticket) not in CLOSED)
        if not cells[2].startswith(lowest):
            found.append(Offense("docs/agents/state.md", number, "tracker/next-ticket",
                                 f"The row of {cells[0]} names {cells[2][:2]}, and the lowest open ticket is {lowest}.",
                                 "the Next ticket of a row is the lowest open ticket of the feature",
                                 f"set the Next ticket to {lowest} and its title."))
    return found


def offenses(files: dict[str, str]) -> list[Offense]:
    names = features(files)
    found = state_offenses(files, [name for name in names if in_folder(files, f".scratch/{name}/issues")])
    for name in names:
        tickets = in_folder(files, f".scratch/{name}/issues")
        found += name_offenses(tickets) + blocked_by_offenses(tickets)
        found += blocked_by_offenses(in_folder(files, f".scratch/{name}/decisions"))
    return found


if __name__ == "__main__":
    sys.exit(report(offenses))
