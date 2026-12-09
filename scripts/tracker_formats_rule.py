"""
Fails on an acceptance test that no ticket names, and on a ticket or a spec with a missing header line.
Run `python3 scripts/tracker_formats_rule.py [root]`. The exit code is 1 when a tracked file breaks a rule. See ADR 0016.
"""
import re
import sys

from tracker_files import Offense, features, in_folder, line_of, missing_lines, report

TEST_LINE = re.compile(r"^AT-(\d+):(.*)$", re.MULTILINE)
TEST_RANGE = re.compile(r"AT-(\d+) to AT-(\d+)")
TICKET_LINES = ("Spec:", "**App:**", "**What to build:**", "**Blocked by:**", "**Status:**")
SPEC_LINES = ("Status:", "Date:", "Apps:", "Spec branch:", "Source:", "Tickets:")


def untested_offenses(path: str, text: str, tickets: dict[str, str]) -> list[Offense]:
    """One offense for each live acceptance test that no Spec line of a ticket names. A Retired test needs no ticket."""
    named = set()
    for spec in re.findall(r"^Spec:.*$", "\n".join(tickets.values()), re.MULTILINE):
        named |= {int(n) for n in re.findall(r"AT-(\d+)", spec)}
        named |= {n for low, high in TEST_RANGE.findall(spec) for n in range(int(low), int(high) + 1)}
    return [Offense(path, line_of(text, match), "tracker/test-ticket", f"No ticket names AT-{match.group(1)}.",
                    "each acceptance test has a ticket whose Spec line names it",
                    f"add AT-{match.group(1)} to the Spec line of the ticket that makes it pass.")
            for match in TEST_LINE.finditer(text)
            if int(match.group(1)) not in named and not re.search(r"\bRetired\b", match.group(2))]


def offenses(files: dict[str, str]) -> list[Offense]:
    found = []
    for name in features(files):
        base = f".scratch/{name}"
        tickets = in_folder(files, f"{base}/issues")
        for path, text in tickets.items():
            found += missing_lines(path, text, TICKET_LINES, "ticket", "tracker/ticket-header")
        if f"{base}/ACCEPTANCE.md" in files and tickets:
            found += untested_offenses(f"{base}/ACCEPTANCE.md", files[f"{base}/ACCEPTANCE.md"], tickets)
        if f"{base}/PRD.md" in files:
            found += missing_lines(f"{base}/PRD.md", files[f"{base}/PRD.md"], SPEC_LINES, "spec", "tracker/spec-header")
    return found


if __name__ == "__main__":
    sys.exit(report(offenses))
