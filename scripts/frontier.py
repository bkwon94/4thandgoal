"""
Names the frontier of a feature: each ticket of .scratch/<slug>/issues/ whose Status is open and whose blockers are each
done or in-review. With --decisions, names the next decision ticket of .scratch/<slug>/decisions/: the lowest open number
whose blockers are each done, with a spec ticket last. See 4ag:implement build.md and stage 2 of 4ag:plan.

Run it at the root of the Spec worktree. It prints one ticket path per line, and nothing when no ticket is ready.
Exit code 0 means the output is the answer.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

LINE = re.compile(r"^\*\*(Kind|Blocked by|Status):\*\*[ \t]*(.*?)\s*$", re.MULTILINE)
NUMBER = re.compile(r"^(\d+)-")
TICKET_SHUT = ("done", "in-review", "blocked", "wontfix")
TICKET_CLEAR = ("done", "in-review")
DECISION_SHUT = ("done", "wontfix")
DECISION_CLEAR = ("done",)


def read(folder: Path) -> dict[int, tuple[Path, dict[str, str]]]:
    tickets = {}
    for path in sorted(folder.glob("*.md")):
        number = NUMBER.match(path.name)
        if number:
            lines = {key: value for key, value in LINE.findall(path.read_text())}
            lines["Status"] = lines.get("Status", "").lower().rstrip(".")
            tickets[int(number.group(1))] = (path, lines)
    return tickets


def blockers(lines: dict[str, str]) -> list[int]:
    return [int(n) for n in re.findall(r"\d+", lines.get("Blocked by", ""))]


def ready(tickets: dict, shut: tuple[str, ...], clear: tuple[str, ...]) -> list[Path]:
    def clear_of(n: int) -> bool:
        return n in tickets and tickets[n][1]["Status"] in clear

    return [path for _, (path, lines) in sorted(tickets.items())
            if lines["Status"] not in shut and all(clear_of(n) for n in blockers(lines))]


def next_decision(tickets: dict) -> list[Path]:
    """The first ready decision ticket, with each spec ticket after the others."""
    kinds = {path: lines.get("Kind") for path, lines in tickets.values()}
    order = sorted(ready(tickets, DECISION_SHUT, DECISION_CLEAR), key=lambda path: kinds[path] == "spec")
    return order[:1]


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Name the next tickets of a feature or the next decision ticket.")
    parser.add_argument("slug", help="the feature slug, the folder .scratch/<slug>/")
    parser.add_argument("--decisions", action="store_true", help="name the next decision ticket of the map")
    args = parser.parse_args(argv)
    folder = Path(".scratch") / args.slug
    if args.decisions:
        paths = next_decision(read(folder / "decisions"))
    else:
        paths = ready(read(folder / "issues"), TICKET_SHUT, TICKET_CLEAR)
    for path in paths:
        print(path)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
