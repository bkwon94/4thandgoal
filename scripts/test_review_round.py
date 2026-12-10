"""
Tests the review round Step script scripts/review_round.py with the saved GitHub data of real PRs.
pr-109.json and pr-70.json hold the threads, the review bodies, and the PR comments that `threads --save` wrote.
"""
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from typing import NamedTuple

from review_round import main

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "review_round"


class Run(NamedTuple):
    returncode: int
    stdout: str
    stderr: str = ""


def run(*args: str) -> Run:
    out = io.StringIO()
    with redirect_stdout(out):
        code = main(list(args))
    return Run(code, out.getvalue())


class TheThreadsCommand(unittest.TestCase):

    def test_a_pr_with_no_comments_is_round_1_with_none_open(self):
        result = run("threads", "109", "--data", str(FIXTURES / "pr-109.json"))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "Round 1 of PR 109.\nNo thread or comment of Brian is open.\n")

    def test_a_pr_after_round_1_is_round_2_and_its_answered_comment_is_closed(self):
        result = run("threads", "70", "--data", str(FIXTURES / "pr-70.json"))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "Round 2 of PR 70.\nNo thread or comment of Brian is open.\n")

    def test_it_lists_an_open_thread_a_review_body_and_a_comment_after_the_last_round(self):
        data = json.loads((FIXTURES / "pr-70.json").read_text())
        brian = data["comments"][0]
        data["comments"].append({**brian, "id": 1, "created_at": "2026-11-20T09:00:00Z", "body": "Why port 0?\n"})
        data["reviews"] = [{"id": 2, "state": "COMMENTED", "body": "Rename the flag.", "submitted_at": "2026-11-20T09:01:00Z"},
                           {"id": 3, "state": "COMMENTED", "body": "Old note.", "submitted_at": "2026-11-19T10:00:00Z"}]
        reply = {"databaseId": 5, "author": {"login": "bkwon94"}, "body": "Done.\n\n<!-- cpc:agent -->", "createdAt": "2026-11-20T09:03:00Z"}
        data["threads"] = [
            {"isResolved": False, "path": "scripts/a.py", "line": 4, "comments": {"nodes": [
                {"databaseId": 4, "author": {"login": "bkwon94"}, "body": "Use a free port.", "createdAt": "2026-11-20T09:02:00Z"}]}},
            {"isResolved": False, "path": "scripts/b.py", "line": 9, "comments": {"nodes": [
                {"databaseId": 6, "author": {"login": "bkwon94"}, "body": "Answered.", "createdAt": "2026-11-20T09:02:00Z"}, reply]}},
            {"isResolved": True, "path": "scripts/c.py", "line": 1, "comments": {"nodes": [
                {"databaseId": 7, "author": {"login": "bkwon94"}, "body": "Resolved.", "createdAt": "2026-11-20T09:02:00Z"}]}},
        ]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "data.json"
            path.write_text(json.dumps(data))
            result = run("threads", "70", "--data", str(path))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "\n".join([
            "Round 2 of PR 70.",
            "thread 4 scripts/a.py:4",
            "  Use a free port.",
            "review 2",
            "  Rename the flag.",
            "comment 1",
            "  Why port 0?",
            "",
        ]))

    def test_it_writes_the_comments_file_of_the_verdict_script(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "comments.json"
            result = run("threads", "70", "--data", str(FIXTURES / "pr-70.json"), "--comments-out", str(out))
            self.assertEqual(result.returncode, 0, result.stderr)
            comments = json.loads(out.read_text())
        self.assertEqual([c["id"] for c in comments], [7015301311, 7017144909, 7017145566])
        self.assertEqual(comments[0]["user"]["login"], "bkwon94")


class TheCommandsThatWriteToGitHub(unittest.TestCase):

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.body = Path(self.tmp.name) / "body.md"
        self.body.write_text("- Change request: built in `8e3baa6d`.\n")

    def tearDown(self):
        self.tmp.cleanup()

    def test_a_thread_reply_goes_to_the_replies_endpoint_with_the_agent_marker(self):
        result = run("reply", "70", "--thread", "4", "--body-file", str(self.body), "--dry-run")
        self.assertEqual(result.returncode, 0, result.stderr)
        lines = result.stdout.splitlines()
        self.assertEqual(lines[0], "gh api 'repos/{owner}/{repo}/pulls/70/comments/4/replies' -F body=@-")
        self.assertEqual(lines[1:], ["- Change request: built in `8e3baa6d`.", "", "<!-- cpc:agent -->"])

    def test_a_pr_comment_reply_goes_to_gh_pr_comment_with_the_agent_marker(self):
        result = run("reply", "70", "--body-file", str(self.body), "--dry-run")
        self.assertEqual(result.returncode, 0, result.stderr)
        lines = result.stdout.splitlines()
        self.assertEqual(lines[0], "gh pr comment 70 --body-file -")
        self.assertEqual(lines[-1], "<!-- cpc:agent -->")

    def test_the_round_comment_names_the_next_round(self):
        result = run("round", "70", "--body-file", str(self.body), "--data", str(FIXTURES / "pr-70.json"), "--dry-run")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.splitlines(), [
            "gh pr comment 70 --body-file -",
            "Feedback round 2",
            "",
            "- Change request: built in `8e3baa6d`.",
            "",
            "<!-- cpc:agent -->",
        ])


if __name__ == "__main__":
    unittest.main()
