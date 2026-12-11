"""
The record rules of a spec PR. scripts/verdict.py runs them on the files and the commits of the PR head.

Each rule keeps the record of a spec true for the Judge and for main:

- No ticket reaches main with `Status: in-review`. The last commit before the push sets each one to `done`.
- EVIDENCE.md states what the instrument showed. Each test block has `App:`, `Then:`, `Files:`, and
  `Observation:`, names only files that exist, and holds no verdict word outside a quote and the copied Then line.
  Only the Judge gives a Test verdict.
- No Evidence flag is open when the Judge runs. Each `Action:` of FLAGS.md is `recorded again`, `fix group`, or
  `disagree: <why>` (ADR 0031).
- Each Judge round is one commit that changes only VERDICTS.md, so each change of a Test verdict leaves a trace.
- A spec gets at most two Judge rounds after the last change of its test file: the first round and one fix round.
  Only Brian changes a test, and that change starts a new count.
- A test of ACCEPTANCE.md changes only with Brian, and each change adds a dated line under `## Revisions`.
"""
import re
import subprocess
from pathlib import Path, PurePosixPath
from typing import NamedTuple

ADR = "docs/adr/0026-the-judge-gives-the-test-verdicts.md"
FLAGS_ADR = "docs/adr/0031-the-evidence-goes-to-typesafe-and-a-flag-is-not-a-verdict.md"
ROUND_LIMIT = 2
FIELDS = ("App:", "Then:", "Files:", "Observation:")
ACTIONS = ("recorded again", "fix group", "disagree:")
VERDICT_WORD = re.compile(r"\b(PASS|FAIL|BLOCKED)\b")
# A quote of a file or a log may hold a verdict word, so the check skips text in backticks or double quotes.
QUOTED = re.compile(r'`[^`]*`|"[^"]*"')
# A Files entry with one of these characters names a set of files, not one file.
PATTERN = re.compile(r"[*{}<>|]|^/")
DATED = re.compile(r"\d{4}-\d{2}-\d{2}")


class Finding(NamedTuple):
    """One break of a record rule, in the field order of verdict.Offense."""
    path: str
    line: int
    rule_id: str
    what: str
    fix: str
    rule: str
    adr: str = ADR


def tickets_in_review(feature: Path) -> list[Finding]:
    rule = "no ticket reaches main with Status in-review"
    fix = "set the Status of each in-review ticket to done in the last commit before the push."
    found = []
    for path in sorted([*feature.glob("issues/*.md"), *feature.glob("*/issues/*.md")]):
        for number, line in enumerate(path.read_text().splitlines(), start=1):
            if re.match(r"^\**Status:?\**:?\s*in-review\b", line):
                found.append(Finding(str(path), number, "tickets/in-review", "The ticket has Status in-review.", fix, rule))
    return found


def _blocks(text: str, start: re.Pattern, ends_at_blank: bool) -> dict[str, list[tuple[int, str]]]:
    """The numbered lines of each block whose first line matches start, keyed by its AT id. A heading ends a block."""
    blocks, current = {}, None
    for number, line in enumerate(text.splitlines(), start=1):
        match = start.match(line)
        if match:
            current = blocks.setdefault(f"AT-{match.group(1)}", [])
        elif line.startswith("#") or (ends_at_blank and not line.strip()):
            current = None
        if current is not None:
            current.append((number, line))
    return blocks


def evidence_shape(evidence: Path) -> list[Finding]:
    rule = "EVIDENCE.md states what the instrument showed, in the shape of the evidence stage, and gives no Test verdict"
    found = []
    blocks = _blocks(evidence.read_text(), re.compile(r"^##\s+AT-(\d+)\b"), ends_at_blank=False)
    for test, lines in blocks.items():
        head = lines[0][0]
        for field in FIELDS:
            if not any(line.startswith(field) for _, line in lines):
                found.append(Finding(str(evidence), head, "evidence/shape", f"{test} has no `{field}` line.",
                                     f"add the line `{field} ...` to the block of {test}.", rule))
        for number, line in lines[1:]:
            if not line.startswith("Then:") and VERDICT_WORD.search(QUOTED.sub("", line)):
                found.append(Finding(str(evidence), number, "evidence/verdict-word",
                                     f"{test} holds a verdict word: `{line.strip()}`.",
                                     "state what the files show. Put a verdict word of a file or a log in backticks.", rule))
            if line.startswith("Files:"):
                for name in re.findall(r"`([^`]+)`", line):
                    if not PATTERN.search(name) and not (evidence.parent / name).exists():
                        found.append(Finding(str(evidence), number, "evidence/missing-file",
                                             f"{test} names `{name}`, and no such file exists.",
                                             f"record {test} again, or name only files under `evidence/`.", rule))
    return found


def open_flags(flags: Path) -> list[Finding]:
    rule = "each Evidence flag has an Action before the Judge runs: recorded again, fix group, or disagree"
    found, test = [], "a test"
    for number, line in enumerate(flags.read_text().splitlines(), start=1):
        heading = re.match(r"^##\s+(AT-\d+)", line)
        test = heading.group(1) if heading else test
        action = re.match(r"^Action:\s*(.*)$", line)
        if action and not action.group(1).startswith(ACTIONS):
            found.append(Finding(str(flags), number, "flags/open", f"The flag of {test} has `Action: {action.group(1)}`.",
                                 "set the Action to `recorded again`, `fix group`, or `disagree: <why>`.", rule,
                                 FLAGS_ADR))
    return found


def _git(repo: Path, *args: str) -> str | None:
    """The output of the git command. A failed show, of a file that the commit does not hold, gives None. Any other
    failed read stops the script with the command and the words of git."""
    run = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True)
    if run.returncode and args[0] != "show":
        raise SystemExit(f"verdict.py: git {' '.join(args)} failed in {repo}: {run.stderr.strip()}")
    return None if run.returncode else run.stdout


def judge_commits(repo: Path, base: str, head: str, tests: Path, section: bool = False) -> list[Finding]:
    """The record offenses of the Judge rounds of base..head. tests is the test file: PLAN.md or ACCEPTANCE.md. The
    test file sits in the folder of VERDICTS.md, or one folder up for a section. The file system copy of the test file
    can sit outside repo, so only its name counts."""
    prefix = PurePosixPath(_git(repo, "rev-parse", "--show-prefix").strip())
    verdicts = str(prefix / "VERDICTS.md")
    tests_path = str((prefix.parent if section else prefix) / tests.name)
    log = _git(repo, "log", "--reverse", "--format=%x00%h", "--name-only", f"{base}..{head}")
    rounds, found = [], []
    for entry in log.split("\0")[1:]:
        sha, *paths = entry.split()
        if tests_path in paths:
            rounds = []
        if verdicts not in paths:
            continue
        rounds.append(sha)
        if others := [path for path in paths if path != verdicts]:
            found.append(Finding(verdicts, 0, "judge/shared-commit", f"Commit {sha} changes VERDICTS.md and {others[0]}.",
                                 "commit VERDICTS.md alone, one commit per Judge round.",
                                 "each Judge round is one commit that changes only VERDICTS.md"))
    if len(rounds) > ROUND_LIMIT:
        found.append(Finding(verdicts, 0, "judge/rounds", f"VERDICTS.md has {len(rounds)} Judge rounds after the last "
                             f"change of {tests.name}: {', '.join(rounds)}. The limit is {ROUND_LIMIT}.",
                             f"tell Brian each test with no PASS. He decides on the work, or changes {tests.name}.",
                             "a spec gets at most two Judge rounds after the last change of its test file: the first "
                             "round and one fix round"))
    return found


def acceptance_revisions(repo: Path, base: str, head: str) -> list[Finding]:
    path = _git(repo, "rev-parse", "--show-prefix").strip() + "ACCEPTANCE.md"
    old = _git(repo, "show", f"{base}:{path}")
    if old is None:
        first = _git(repo, "log", "--reverse", "--format=%H", f"{base}..{head}", "--", f":(top){path}").split()
        old = _git(repo, "show", f"{first[0]}:{path}") if first else None
    new = _git(repo, "show", f"{head}:{path}")
    if old is None or new is None:
        return []
    before, after = (_blocks(text, re.compile(r"^AT-(\d+):"), True) for text in (old, new))
    changed = [test for test in {**before, **after}
               if [line for _, line in before.get(test, [])] != [line for _, line in after.get(test, [])]]
    revisions = lambda text: {line for line in text.partition("## Revisions")[2].splitlines() if DATED.search(line)}
    if not changed or revisions(new) - revisions(old):
        return []
    return [Finding(path, after.get(test, before.get(test))[0][0], "acceptance/no-revision",
                    f"{test} changed, and `## Revisions` has no new dated line.",
                    "get the approval of Brian, then add the line `- <date>: <the change>`.",
                    "a test of ACCEPTANCE.md changes only with Brian, and each change adds a dated Revision line")
            for test in sorted(changed, key=lambda test: int(test[3:]))]
