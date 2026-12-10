"""
Does the GitHub steps of one review round of 4ag:review on a spec PR. It uses only the Python standard library.

    python3 scripts/review_round.py threads <PR> [--comments-out <file>] [--save <file>] [--data <file>]
    python3 scripts/review_round.py reply <PR> --body-file <file> [--thread <databaseId>] [--dry-run]
    python3 scripts/review_round.py round <PR> --body-file <file> [--data <file>] [--dry-run]

`threads` prints the number of this round, then each item that needs an action: a review thread that is not
resolved and whose last comment has no agent marker, and each review body or PR comment with no marker that is later
than the last round comment. `--comments-out` writes the PR comments in the shape that `verdict.py --comments` reads.
`--save` writes the fetched data, and `--data` reads saved data in place of GitHub.

`reply` posts a reply in a review thread, or a PR comment. `round` posts the comment `Feedback round <n>` with
the lines of the body file. Each body gets the agent marker on its own last line. `--dry-run` prints the command
and the body, and posts nothing.
"""
import argparse
import json
import re
import shlex
import subprocess
import sys
from pathlib import Path

from verdict import AGENT_MARKER

ROUND_LINE = re.compile(r"^Feedback round (\d+)")
THREADS_QUERY = """
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes { isResolved path line
          comments(first: 50) { nodes { databaseId author { login } body createdAt } } }
      }
    }
  }
}"""


def gh(*args: str) -> str:
    return subprocess.run(["gh", *args], capture_output=True, text=True, check=True).stdout


def fetch(pr: str) -> dict:
    threads = json.loads(gh("api", "graphql", "-F", "owner={owner}", "-F", "name={repo}", "-F", f"number={pr}",
                            "-f", f"query={THREADS_QUERY}"))
    reviews = gh("api", f"repos/{{owner}}/{{repo}}/pulls/{pr}/reviews", "--jq", "[.[] | {id, state, body, submitted_at}]")
    comments = gh("api", "--paginate", "--slurp", f"repos/{{owner}}/{{repo}}/issues/{pr}/comments?per_page=100")
    return {
        "threads": threads["data"]["repository"]["pullRequest"]["reviewThreads"]["nodes"],
        "reviews": json.loads(reviews),
        "comments": [{"id": c["id"], "user": {"login": c["user"]["login"]}, "created_at": c["created_at"], "body": c["body"]}
                     for page in json.loads(comments) for c in page],
    }


def load(args: argparse.Namespace) -> dict:
    return json.loads(Path(args.data).read_text()) if args.data else fetch(args.pr)


def last_round(comments: list[dict]) -> dict | None:
    rounds = [c for c in comments if AGENT_MARKER in c["body"] and ROUND_LINE.match(c["body"])]
    return max(rounds, key=lambda c: c["created_at"], default=None)


def round_number(comments: list[dict]) -> int:
    last = last_round(comments)
    return int(ROUND_LINE.match(last["body"]).group(1)) + 1 if last else 1


def open_items(data: dict) -> list[tuple[str, str]]:
    last = last_round(data["comments"])
    since = last["created_at"] if last else ""
    items = [(f"thread {t['comments']['nodes'][0]['databaseId']} {t['path']}:{t['line']}", t["comments"]["nodes"][-1]["body"])
             for t in data["threads"] if not t["isResolved"] and AGENT_MARKER not in t["comments"]["nodes"][-1]["body"]]
    items += [(f"review {r['id']}", r["body"]) for r in data["reviews"]
              if r["body"] and AGENT_MARKER not in r["body"] and r["submitted_at"] > since]
    items += [(f"comment {c['id']}", c["body"]) for c in data["comments"]
              if AGENT_MARKER not in c["body"] and c["created_at"] > since]
    return items


def threads(args: argparse.Namespace) -> None:
    data = load(args)
    if args.save:
        Path(args.save).write_text(json.dumps(data, indent=2) + "\n")
    if args.comments_out:
        Path(args.comments_out).write_text(json.dumps(data["comments"], indent=2) + "\n")
    print(f"Round {round_number(data['comments'])} of PR {args.pr}.")
    items = open_items(data)
    for head, body in items:
        print(head)
        print("\n".join(f"  {line}" if line else "" for line in body.strip().splitlines()))
    if not items:
        print("No thread or comment of Brian is open.")


def post(command: list[str], body: str, dry_run: bool) -> None:
    body = f"{body.rstrip()}\n\n{AGENT_MARKER}\n"
    if dry_run:
        print(shlex.join(command))
        print(body, end="")
        return
    subprocess.run(command, input=body, text=True, check=True)


def reply(args: argparse.Namespace) -> None:
    command = (["gh", "api", f"repos/{{owner}}/{{repo}}/pulls/{args.pr}/comments/{args.thread}/replies", "-F", "body=@-"]
               if args.thread else ["gh", "pr", "comment", args.pr, "--body-file", "-"])
    post(command, Path(args.body_file).read_text(), args.dry_run)


def round_comment(args: argparse.Namespace) -> None:
    number = round_number(load(args)["comments"])
    post(["gh", "pr", "comment", args.pr, "--body-file", "-"],
         f"Feedback round {number}\n\n{Path(args.body_file).read_text()}", args.dry_run)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.strip().splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    for name, run in [("threads", threads), ("reply", reply), ("round", round_comment)]:
        command = commands.add_parser(name)
        command.set_defaults(run=run)
        command.add_argument("pr")
        if name == "threads":
            command.add_argument("--comments-out")
            command.add_argument("--save")
        else:
            command.add_argument("--body-file", required=True)
            command.add_argument("--dry-run", action="store_true")
        if name == "reply":
            command.add_argument("--thread")
        else:
            command.add_argument("--data")
    args = parser.parse_args(argv)
    try:
        args.run(args)
    except subprocess.CalledProcessError as error:
        print(f"{shlex.join(error.cmd)} failed: {(error.stderr or '').strip()}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
