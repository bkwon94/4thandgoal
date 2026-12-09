"""
Merges one Ticket branch into its Spec branch, in a fixed order: the merge, the check, the reset on red, the status, the
queue push, and the remove of the ticket worktree and branch. Run it in the Spec worktree. See 4ag:implement build.md.

A red check never stays on the Spec branch, so a failed check resets the branch to its head from before the merge. The
reset comes before the send-back, and the ticket keeps its status, worktree, and branch for the fix. An uncommitted
change in the Spec worktree stops the script before the merge, and a merge that git refuses stops it with no reset.

A Ticket branch is <slug>-<NN>. A green merge sets its ticket to in-review, commits the status line, and pushes the
ticket to the queue. Any other branch, such as a fix branch <slug>-fix-<letter>, merges with no status change.

A conflict stops the script with the merge in progress. The agent resolves it, commits the merge with the hook, and
runs the script again with --head, so a red check still resets to the head from before the merge.

Exit code 0 means merged. Exit code 1 means a conflict or a red check, and the output gives the fix.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

CHECK = ["make", "check-fast", "BASE=main"]
QUEUE = Path(__file__).resolve().parent / "queue.py"
STATUS_LINE = re.compile(r"^(\*\*Status:\*\*|Status:)[ \t]*\S.*$", re.MULTILINE)


def git(*args: str, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], capture_output=True, text=True, check=check)


def worktree_of(branch: str) -> str | None:
    """The path of the worktree that has the branch checked out, or None."""
    path = None
    for line in git("worktree", "list", "--porcelain").stdout.splitlines():
        if line.startswith("worktree "):
            path = line.removeprefix("worktree ")
        elif line == f"branch refs/heads/{branch}":
            return path
    return None


def ticket_path(slug: str, number: str) -> Path:
    matches = sorted(Path(f".scratch/{slug}/issues").glob(f"{number}-*.md"))
    if len(matches) != 1:
        raise SystemExit(f"Expected one ticket file .scratch/{slug}/issues/{number}-*.md, found {len(matches)}.")
    return matches[0]


def mark_in_review(slug: str, number: str, dry_run: bool) -> None:
    path = ticket_path(slug, number)
    text = path.read_text()
    if not STATUS_LINE.search(text):
        raise SystemExit(f"{path} has no Status line.")
    path.write_text(STATUS_LINE.sub(lambda m: f"{m.group(1)} in-review", text, count=1))
    git("add", str(path))
    git("commit", "-q", "-m", f"Mark {slug} {number} in-review")
    push = ["python3", str(QUEUE), "push", str(path)]
    print("Queue: " + " ".join(["python3", "scripts/queue.py", "push", str(path)]), flush=True)
    if not dry_run:
        subprocess.run(push)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Merge one Ticket branch into the Spec branch of this worktree.")
    parser.add_argument("branch", help="the Ticket branch, such as <slug>-<NN>, or a fix branch")
    parser.add_argument("--head", help="the head of the Spec branch before the merge, after a resolved conflict")
    parser.add_argument("--dry-run", action="store_true", help="print the queue push and send nothing")
    args = parser.parse_args(argv)

    slug = git("branch", "--show-current").stdout.strip()
    head = args.head or git("rev-parse", "HEAD").stdout.strip()
    if git("status", "--porcelain", "--untracked-files=no").stdout.strip():
        print("The Spec worktree has uncommitted changes. Commit them or put them back, then run the script again.")
        return 1
    merge = git("merge", "--no-edit", args.branch, check=False)
    print(merge.stdout + merge.stderr, end="")
    if merge.returncode != 0:
        if git("rev-parse", "-q", "--verify", "MERGE_HEAD", check=False).returncode == 0:
            print(f"Conflict. Resolve it with the skill resolving-merge-conflicts, and commit the merge. Then run: "
                  f"python3 scripts/merge_ticket.py {args.branch} --head {head}")
            return 1
        print("The merge failed, and the Spec branch is unchanged. Fix the cause in the output above, and run it again.")
        return 1

    check = subprocess.run(CHECK, capture_output=True, text=True)
    print(check.stdout + check.stderr, end="")
    if check.returncode != 0:
        return reset(head, "The check failed.")

    number = args.branch.removeprefix(f"{slug}-")
    if args.branch.startswith(f"{slug}-") and number.isdigit():
        mark_in_review(slug, number, args.dry_run)
    tree = worktree_of(args.branch)
    if tree:
        git("worktree", "remove", tree)
    git("branch", "-d", args.branch)
    print(f"Merged {args.branch} into {slug}.")
    return 0


def reset(head: str, reason: str) -> int:
    git("merge", "--abort", check=False)
    git("reset", "--hard", head)
    print(f"{reason} The Spec branch is back at {head}. Send the output above to the agent of the ticket.")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
