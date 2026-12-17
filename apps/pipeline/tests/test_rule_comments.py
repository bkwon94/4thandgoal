"""
Checks that Python code holds no comment, so a name, a type, or a test carries each fact.
A comment may hold only a lint or type directive, a shebang, or one line "# WARNING: <text>" about a behavior that an
outside tool forces. It reads each tracked Python file of the repo except .scratch/ with tokenize, so a "#" in a
string never counts. See ADR 0014.
"""
import io
import re
import tokenize
from pathlib import Path

from rule_report import Offense, repo_root, report, tracked_files

ADR = "docs/adr/0014-the-rules-are-checks.md"
RULE = "Python code holds no comment, except a directive, a shebang, or one WARNING line about an outside tool"
FIX = 'express it in a name, a type, or a test, and keep only "# WARNING: <text>" for an outside tool'
SKIPPED = (".scratch/",)

DIRECTIVE = re.compile("^#\\s*(" + "no" + "qa\\b|type" + ":\\s*ignore|pyright:|ruff:|fmt:)")
WARNING = re.compile(r"^# WARNING: \S")


def python_files(root: Path) -> list[str]:
    """Each tracked Python file of the repo, as a path from the root, except the files under .scratch/."""
    return [path for path in tracked_files(root) if path.endswith(".py") and not path.startswith(SKIPPED)]


def _comments(source: str) -> list[tuple[int, str]]:
    """Each comment token of the source: its line and its text."""
    tokens = tokenize.generate_tokens(io.StringIO(source).readline)
    return [(token.start[0], token.string) for token in tokens if token.type == tokenize.COMMENT]


def _offense(path: str, line: int, what: str) -> Offense:
    return Offense(path=path, line=line, rule_id="comments/python", what=what, rule=RULE, adr=ADR, fix=FIX)


def _file_offenses(path: str, source: str) -> list[Offense]:
    offenses: list[Offense] = []
    warning_line: int | None = None
    for line, text in _comments(source):
        if WARNING.match(text):
            if warning_line is not None and line == warning_line + 1:
                offenses.append(_offense(path, line, f"The WARNING runs on past one line: {text}"))
            warning_line = line
        elif not DIRECTIVE.match(text) and not (line == 1 and text.startswith("#!")):
            offenses.append(_offense(path, line, f"The line holds a comment: {text}"))
    return offenses


def comment_offenses(root: Path, paths: list[str]) -> list[Offense]:
    """The offenses of each Python file of paths, from the root."""
    return [offense for path in paths for offense in _file_offenses(path, (root / path).read_text())]


def test_python_code_holds_no_comment():
    root = repo_root()
    offenses = comment_offenses(root, python_files(root))
    assert not offenses, report(offenses)


def _plant(tmp_path: Path, source: str) -> list[Offense]:
    (tmp_path / "module.py").write_text(source)
    return comment_offenses(tmp_path, ["module.py"])


def test_the_rule_finds_a_planted_comment(tmp_path):
    assert _plant(tmp_path, "value = 1\n# the value is one\n") == [
        _offense("module.py", 2, "The line holds a comment: # the value is one")]


def test_the_rule_reads_no_hash_in_a_string(tmp_path):
    assert _plant(tmp_path, 'url = "https://example.com/#top"\ntext = """\n# not a comment\n"""\n') == []


def test_the_rule_keeps_a_directive_a_shebang_and_one_warning_line(tmp_path):
    source = ("#!/usr/bin/env python3\n"
              "import os  # " + "no" + "qa: E402 - the path must come first\n"
              "value: int = os.sep  # type" + ": ignore[assignment]\n"
              "# WARNING: Sleeper sends the week as a string.\n"
              "week = 1\n")
    assert _plant(tmp_path, source) == []


def test_the_rule_finds_a_warning_of_two_lines(tmp_path):
    source = "# WARNING: Sleeper sends the week as a string.\n# WARNING: and it can be empty.\nweek = 1\n"
    assert _plant(tmp_path, source) == [
        _offense("module.py", 2, "The WARNING runs on past one line: # WARNING: and it can be empty.")]


def test_the_rule_finds_a_shebang_past_the_first_line(tmp_path):
    assert [offense.line for offense in _plant(tmp_path, "week = 1\n#!/usr/bin/env python3\n")] == [2]
