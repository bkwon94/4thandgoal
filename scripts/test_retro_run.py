"""
Tests the Retro run Step script scripts/retro_run.py with the saved GitHub data of the real quick run of PR 109 (AT-47).
pr-109.json holds what `retro_run.py 109 --save` wrote. Each case writes its session logs in a temporary folder.
"""
import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from retro_run import main

DATA = Path(__file__).resolve().parent / "fixtures" / "retro_run" / "pr-109.json"
BRANCH = "win-stale-agent-text"


def write_log(path: Path, times: list[str], text: str = BRANCH) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("".join(json.dumps({"timestamp": t, "message": text}) + "\n" for t in times))
    return path


def run(*args: str) -> tuple[int, str]:
    out = io.StringIO()
    with redirect_stdout(out):
        code = main(list(args))
    return code, out.getvalue()


class TheRetroRun(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)

    def retro(self) -> tuple[int, str]:
        return run("109", "--data", str(DATA), "--logs", str(self.root))

    def test_pr_109_prints_its_branch_its_pr_and_one_line_per_stage(self):
        write_log(self.root / "-Users-me-repos-4thandgoal" / "session.jsonl",
                  ["2026-12-08T02:42:16.140Z", "2026-12-08T03:53:20.304Z"])
        code, out = self.retro()
        self.assertEqual(code, 0)
        self.assertIn(f"Branch: {BRANCH}\n", out)
        self.assertIn("PR: 109 ", out)
        self.assertIn("Kind: quick run\n", out)
        self.assertIn(f"Worktree: .claude/worktrees/{BRANCH}\n", out)
        stages = [line for line in out.splitlines() if line.endswith(" min")]
        self.assertEqual(stages, [
            "boundary and go: 14 min", "item 1: 2 min", "item 2: 6 min", "item 3: 8 min", "item 4: 7 min",
            "smoke run: 5 min", "Judge: 15 min", "PR to a green check: 10 min", "Total: 66 min",
        ])


    def test_a_log_out_of_the_window_or_with_no_branch_gives_no_log_and_no_stage_times(self):
        write_log(self.root / "a" / "early.jsonl", ["2026-12-07T10:00:00.000Z", "2026-12-07T11:00:00.000Z"])
        write_log(self.root / "a" / "other.jsonl", ["2026-12-08T03:00:00.000Z"], text="bug-other-run")
        code, out = self.retro()
        self.assertEqual(code, 0)
        self.assertIn("No log matched the run.\n", out)
        self.assertNotIn("Log: ", out)
        self.assertNotRegex(out, r"(?m) min$")

    def test_it_finds_logs_without_a_grep_argument_list(self):
        log = write_log(self.root / "a" / "s.jsonl", ["2026-12-08T02:42:16.140Z", "2026-12-08T03:10:00.000Z"])
        with patch("retro_run.subprocess.run", side_effect=OSError("Argument list too long")):
            code, out = self.retro()
        self.assertEqual(code, 0)
        self.assertIn(f"Log: {log}\n", out)

    def test_with_no_log_folder_it_reads_the_claude_log_and_the_codex_log_of_home(self):
        claude = write_log(self.root / ".claude" / "projects" / "-Users-me-repos-4thandgoal" / "s.jsonl",
                           ["2026-12-08T02:42:16.140Z", "2026-12-08T03:10:00.000Z"])
        codex = write_log(self.root / ".codex" / "sessions" / "2026" / "12" / "08" / "rollout.jsonl",
                          ["2026-12-08T03:20:00.000Z"])
        with home_at(self.root):
            code, out = run("109", "--data", str(DATA))
        self.assertEqual(code, 0)
        self.assertIn(f"Log: {claude}\n", out)
        self.assertIn(f"Log: {codex}\n", out)

    def test_each_record_file_and_each_ci_run_is_named(self):
        write_log(self.root / "a" / "s.jsonl", ["2026-12-08T03:00:00.000Z"])
        out = self.retro()[1]
        self.assertIn("Record: git show a05e89c5:.scratch/quick-wins/stale-agent-text.md\n", out)
        self.assertIn("Comments: gh pr view 109 --comments\n", out)
        self.assertEqual(out.count("CI run: "), 4)

    def test_the_spec_build_of_pr_106_starts_at_its_tickets_and_times_each_ticket_and_stage(self):
        write_log(self.root / "a" / "s.jsonl", ["2026-12-06T10:00:00.000Z", "2026-12-07T19:00:00.000Z"], "ui-sdk-everywhere")
        code, out = run("--data", str(DATA.with_name("pr-106.json")), "--logs", str(self.root))
        self.assertEqual(code, 0)
        self.assertIn("Kind: spec build\n", out)
        self.assertIn("Window: 2026-12-07T03:14:49+00:00 to 2026-12-07T19:08:59+00:00\n", out)
        stages = [line.split(":")[0] for line in out.splitlines() if line.endswith(" min")]
        self.assertEqual(stages[0], "ticket 01")
        self.assertEqual(stages[-5:], ["review", "evidence", "Judge", "PR to a green check", "Total"])
        self.assertIn("ticket 01: 21 min\n", out)


class home_at:
    """Points HOME at a folder, so that ~ in the default log folders reads it."""

    def __init__(self, home: Path):
        self.home = str(home)

    def __enter__(self):
        self.saved = os.environ.get("HOME")
        os.environ["HOME"] = self.home

    def __exit__(self, *_):
        os.environ["HOME"] = self.saved


if __name__ == "__main__":
    unittest.main()
