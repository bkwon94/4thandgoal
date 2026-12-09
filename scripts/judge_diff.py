"""
Checks the edit of a Judge: the diff of its file holds only its verdict lines, only for the items of its brief,
and each verdict word is PASS, FAIL, or BLOCKED. The orchestrator built the work, so it never writes a verdict word.
The Judge writes its own lines, and this check stops a Judge that edits an item, a done condition, or another test.

Run `python3 scripts/judge_diff.py <quick file> <n>...` for the quick Judge, with the item numbers of the brief.
Run `python3 scripts/judge_diff.py .scratch/<slug>/VERDICTS.md AT-<n>...` for the spec Judge on some tests only.
There the two SHA lines may change too. The diff is against HEAD. The exit code is 1 on an Offense.
It uses only the Python standard library. See ADR 0033 and ADR 0026.
"""
import re
import subprocess
import sys
from pathlib import Path

RULE = "a Judge changes only its own verdict lines, for the items of its brief (ADR 0033, ADR 0026)"
WORDS = {"PASS", "FAIL", "BLOCKED"}
HUNK = re.compile(r"^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@")
ITEM_HEADING = re.compile(r"^###\s+(?:Item\s+)?(\d+)[.:]")
QUICK_VERDICT = re.compile(r"^Test verdict:\s*(\S*)")
SPEC_VERDICT = re.compile(r"^(AT-\d+):\s*(\S*)")
SHA_LINE = re.compile(r"^(ACCEPTANCE|EVIDENCE)\.md:")


def git(*args: str) -> str:
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def changes(diff: str):
    """Yield (old line no, old text, new line no, new text) for each changed line; a missing side is None."""
    lines = diff.splitlines()
    for i, line in enumerate(lines):
        match = HUNK.match(line)
        if not match:
            continue
        old_no, new_no = int(match[1]), int(match[3])
        body = []
        for line in lines[i + 1:]:
            if not line.startswith(("-", "+")) or line.startswith(("--- ", "+++ ")):
                break
            body.append(line)
        old = [l[1:] for l in body if l.startswith("-")]
        new = [l[1:] for l in body if l.startswith("+")]
        for k in range(max(len(old), len(new))):
            yield (old_no + k if k < len(old) else None, old[k] if k < len(old) else None,
                   new_no + k if k < len(new) else None, new[k] if k < len(new) else None)


def quick_item(text_lines: list[str], line_no: int) -> str | None:
    for line in reversed(text_lines[:line_no]):
        match = ITEM_HEADING.match(line)
        if match:
            return match[1]
    return None


def verdict_of(path: str, text_lines: list[str], line_no: int, line: str):
    """Return (item id, word) when the line is a verdict line, "sha" for a SHA line of VERDICTS.md, else None."""
    if Path(path).name == "VERDICTS.md":
        if SHA_LINE.match(line):
            return "sha"
        match = SPEC_VERDICT.match(line)
        return (match[1], match[2]) if match else None
    match = QUICK_VERDICT.match(line)
    return (quick_item(text_lines, line_no), match[1]) if match else None


def check(path: str, ids: list[str]) -> list[tuple[int, str, str]]:
    brief = {i if i.startswith("AT-") or Path(path).name != "VERDICTS.md" else f"AT-{i}" for i in ids}
    old_text = git("show", f"HEAD:./{path}").splitlines()
    new_text = Path(path).read_text().splitlines()
    offenses = []
    for old_no, old, new_no, new in changes(git("diff", "-U0", "--no-color", "HEAD", "--", path)):
        line_no = new_no if new is not None else old_no
        sides = [verdict_of(path, old_text, old_no, old) if old is not None else "absent",
                 verdict_of(path, new_text, new_no, new) if new is not None else "absent"]
        named = old if old is not None else new
        if None in sides:
            offenses.append((line_no, "judge-diff/other-line", f"The line \"{named}\" changed. It is no verdict line."))
            continue
        if "sha" in sides:
            continue
        item = next(side[0] for side in sides if side != "absent")
        if item not in brief:
            offenses.append((line_no, "judge-diff/outside-brief",
                             f"The verdict line of item {item} changed. The brief holds only {', '.join(ids)}."))
        elif sides[1] == "absent" or sides[1][1] not in WORDS:
            offenses.append((line_no, "judge-diff/bad-word",
                             f"The verdict line of item {item} is \"{new}\". Its word must be PASS, FAIL, or BLOCKED."))
    return offenses


def main(argv: list[str]) -> int:
    if argv[:1] in (["-h"], ["--help"]):
        print(__doc__.strip())
        return 0
    if not argv:
        print("usage: python3 scripts/judge_diff.py <file> [<item id> ...]", file=sys.stderr)
        return 2
    path, ids = argv[0], argv[1:]
    offenses = check(path, ids)
    for line_no, rule_id, what in offenses:
        print(f"{path}:{line_no}  {rule_id}\n  {what}\n  Rule: {RULE}.\n"
              f"  Fix: run `git checkout -- {path}`. Then start a fresh Judge on the items of the brief.")
    print("1 offense." if len(offenses) == 1 else f"{len(offenses)} offenses.")
    return 1 if offenses else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
