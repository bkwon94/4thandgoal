"""
Checks a PR title and body, or the text of a queue task, for the name of a league manager or a team.

The repo is public, so no PR and no queue task names a league manager or a team (ADR 0021). GitHub keeps the edit
history of a PR body, so the PR steps of the 4ag skills run this check before `gh pr create`. The verdict workflow
runs it again on each PR, and `queue.py add` runs it on each new task. The quick file may hold a name. The PR may not.

The names are the display name and the team name of each user in clients/*/data/**/users.json. A name matches as a
whole word, in any case. The output names the place of each hit and never the name.

Usage: python3 scripts/names.py <body file> ["<title>"]
"""
import argparse
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USERS = "clients/*/data/**/users.json"
ADR = "docs/adr/0021-the-tracker-is-local-markdown.md"
RULE_ID = "names/manager-name"
RULE = "no PR and no queue task names a league manager or a team"
WHAT = "The line holds the name of a league manager or a team."
FIX = "write the line in terms of code and behavior, never a person. Then run the check again."


@dataclass(frozen=True)
class Hit:
    """One line that holds a name. It keeps the place and never the name."""
    where: str
    line: int

    def format(self) -> str:
        return "\n".join([f"{self.where}:{self.line}  {RULE_ID}", f"  {WHAT}", f"  Rule: {RULE} ({ADR}).",
                          f"  Fix: {FIX}"])


def load_names(root: Path = ROOT) -> set[str]:
    names = set()
    for path in sorted(root.glob(USERS)):
        for user in json.loads(path.read_text()):
            names.add(user.get("display_name") or "")
            names.add((user.get("metadata") or {}).get("team_name") or "")
    names.discard("")
    return names


def find_hits(texts: dict[str, str], names: set[str]) -> list[Hit]:
    """Each line of each text that holds a name. The key of a text names its place, such as `the body`."""
    if not names:
        return []
    words = "|".join(re.escape(name) for name in sorted(names, key=len, reverse=True))
    pattern = re.compile(rf"(?<!\w)(?:{words})(?!\w)", re.IGNORECASE)
    return [Hit(where, number) for where, text in texts.items()
            for number, line in enumerate(text.splitlines(), start=1) if pattern.search(line)]


def report(hits: list[Hit], count: int) -> str:
    tail = f"Checked {count} names. Hits: {len(hits) or 'none'}."
    return "\n\n".join([hit.format() for hit in hits] + [tail])


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Check a PR title and body for a manager name or a team name.")
    parser.add_argument("body", help="the path of the body file")
    parser.add_argument("title", nargs="?", default="", help="the title")
    args = parser.parse_args(argv)
    names = load_names()
    if not names:
        print(f"No name in {USERS}. Fix: run the check at the root of a checkout that holds clients/.")
        return 1
    hits = find_hits({"the title": args.title, "the body": Path(args.body).read_text()}, names)
    print(report(hits, len(names)))
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
