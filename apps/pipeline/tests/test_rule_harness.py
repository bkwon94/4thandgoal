"""
Checks that each CLAUDE.md holds only @AGENTS.md, so the rules of each folder have one source. See ADR 0014.
"""
from pathlib import Path

from rule_report import Offense, repo_root, report, tracked_files

ROOT = repo_root()
ADR = "docs/adr/0014-the-rules-are-checks.md"

CLAUDE_MD_RULE = "each CLAUDE.md holds the one line @AGENTS.md"
CLAUDE_MD_FIX = "make the file hold only the line @AGENTS.md, and move the rest to the AGENTS.md of the same folder."


def _import_line_offenses(root: Path, tracked: list[str]) -> list[Offense]:
    offenses: list[Offense] = []
    for path in tracked:
        if Path(path).name != "CLAUDE.md":
            continue
        lines = (root / path).read_text().splitlines()
        if [line.strip() for line in lines] != ["@AGENTS.md"]:
            offenses.append(Offense(
                path=path,
                line=1,
                rule_id="harness/claude-md",
                what=f"{path} holds {len(lines)} lines, and not only @AGENTS.md.",
                rule=CLAUDE_MD_RULE,
                adr=ADR,
                fix=CLAUDE_MD_FIX,
            ))
    return offenses


def test_each_claude_md_holds_only_the_agents_import():
    offenses = _import_line_offenses(ROOT, tracked_files(ROOT))
    assert not offenses, report(offenses)


def test_the_rule_finds_a_claude_md_with_an_extra_line(tmp_path):
    (tmp_path / "apps" / "site").mkdir(parents=True)
    (tmp_path / "CLAUDE.md").write_text("@AGENTS.md\n")
    (tmp_path / "apps" / "site" / "CLAUDE.md").write_text("@AGENTS.md\nExtra rule.\n")
    offenses = _import_line_offenses(tmp_path, ["CLAUDE.md", "apps/site/CLAUDE.md", "AGENTS.md"])
    assert [(offense.path, offense.line, offense.rule_id) for offense in offenses] == [
        ("apps/site/CLAUDE.md", 1, "harness/claude-md")]


def test_the_rule_finds_a_claude_md_with_no_import(tmp_path):
    (tmp_path / "CLAUDE.md").write_text("Rules of the repo.\n")
    assert [offense.rule_id for offense in _import_line_offenses(tmp_path, ["CLAUDE.md"])] == ["harness/claude-md"]
