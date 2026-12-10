"""
Tests the record rules of a spec PR in scripts/verdict.py, on a copy of the files of the Judge.
Each rule has one clean case and one case of its offense. See scripts/pr_record.py.
The rules of the commits of a PR run git, so their tests sit in scripts/slow/test_pr_record_commits.py.
"""
import contextlib
import io
import os
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import verdict

JUDGE = Path(__file__).resolve().parent / "fixtures" / "verdict" / "judge"
TICKET = "# 01: The bye week\n\n**Blocked by:** none\n\n**Status:** {status}\n\n- [x] The row reads the week.\n"
FLAG = "## AT-2, question (the-row)\n\nQuestion: Does the row show the week?\nProbability: 0.2\nAction: {action}\n"
# A commit hook sets GIT_INDEX_FILE and GIT_DIR. Each test drops them, so its git commands never touch the real repo.
GIT_ENV = {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")},
           "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}


def run(*args: str) -> tuple[int, str]:
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = verdict.main(list(args))
    return code, out.getvalue()


def rule_ids(output: str) -> list[str]:
    return [line.split()[-1] for line in output.splitlines() if line and not line.startswith(" ") and ":" in line
            and "  " in line]


def rejudge(feature: Path) -> None:
    """Set the SHA lines of VERDICTS.md to the files at hand, as a Judge round does."""
    text = (feature / "VERDICTS.md").read_text().splitlines()
    for name in ("ACCEPTANCE.md", "EVIDENCE.md"):
        sha = verdict.blob_sha((feature / name).read_bytes())
        text = [f"{name}: {sha}" if line.startswith(f"{name}: ") else line for line in text]
    (feature / "VERDICTS.md").write_text("\n".join(text) + "\n")


class TheHeadOfThePr(unittest.TestCase):
    def setUp(self):
        self.enterContext(mock.patch.dict(os.environ, GIT_ENV, clear=True))
        root = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, root)
        self.feature = root / ".scratch" / "demo"
        shutil.copytree(JUDGE, self.feature)
        (self.feature / "issues").mkdir()
        self.ticket = self.feature / "issues" / "01-bye-week.md"
        self.ticket.write_text(TICKET.format(status="done"))

    def check(self) -> tuple[int, str]:
        rejudge(self.feature)
        return run(str(self.feature / "ACCEPTANCE.md"), "--verdicts", str(self.feature / "VERDICTS.md"),
                   "--feature", str(self.feature))

    def change_evidence(self, old: str, new: str) -> None:
        path = self.feature / "EVIDENCE.md"
        self.assertIn(old, path.read_text())
        path.write_text(path.read_text().replace(old, new))

    def test_a_feature_with_done_tickets_and_a_clean_record_passes(self):
        code, output = self.check()
        self.assertEqual(code, 0, output)

    def test_at_13_an_in_review_ticket_is_one_offense_with_the_rule_and_the_fix(self):
        self.ticket.write_text(TICKET.format(status="in-review"))
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["tickets/in-review"], output)
        self.assertIn(f"{self.ticket}:5  tickets/in-review", output)
        self.assertIn("Rule: no ticket reaches main with Status in-review", output)
        self.assertIn("Fix: set the Status of each in-review ticket to done", output)

    def test_at_14_a_verdict_word_in_the_evidence_is_an_offense(self):
        self.change_evidence("App: pipeline\n", "App: pipeline\nTest verdict: PASS\n")
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["evidence/verdict-word"], output)
        self.assertIn("AT-1 holds a verdict word: `Test verdict: PASS`", output)

    def test_a_quoted_verdict_word_and_the_then_line_pass(self):
        self.change_evidence("on one line at each width.", 'on one line, and smoke.log reads "PASS Manager page".')
        self.change_evidence("Then: each team row", "Then: no row reads FAIL, and each team row")
        code, output = self.check()
        self.assertEqual(code, 0, output)

    def test_at_15_a_missing_evidence_file_is_an_offense(self):
        self.change_evidence("`evidence/AT-2/rows.txt`", "`evidence/AT-2/out.txt`")
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["evidence/missing-file"], output)
        self.assertIn("AT-2 names `evidence/AT-2/out.txt`, and no such file exists.", output)

    def test_a_block_with_no_observation_is_an_offense(self):
        self.change_evidence("Observation: each of the 12", "Note: each of the 12")
        code, output = self.check()
        self.assertEqual(rule_ids(output), ["evidence/shape"], output)
        self.assertIn("AT-3 has no `Observation:` line.", output)

    def test_at_16_an_open_evidence_flag_is_an_offense(self):
        (self.feature / "FLAGS.md").write_text(FLAG.format(action="open"))
        code, output = self.check()
        self.assertEqual(code, 1, output)
        self.assertEqual(rule_ids(output), ["flags/open"], output)
        self.assertIn("The flag of AT-2 has `Action: open`.", output)

    def test_each_of_the_three_actions_passes(self):
        actions = ["recorded again", "fix group", "disagree: the row shows Bye 10"]
        (self.feature / "FLAGS.md").write_text("\n".join(FLAG.format(action=action) for action in actions))
        code, output = self.check()
        self.assertEqual(code, 0, output)


if __name__ == "__main__":
    unittest.main()
