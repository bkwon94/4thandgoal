"""
Finds the run of one Retro, and prints its record, its session logs, and the time of each stage. It uses only the Python
standard library.

    python3 scripts/retro_run.py [<PR number> | <quick file> | <feature slug>] [--save <file>] [--data <file>] [--logs <dir> ...]

With no argument, the run is the current branch. A branch `bug-<slug>` or `win-<slug>` is a quick run. Any other branch
is the Spec branch of a spec build. The output names the branch, the kind, the worktree, the PR, each record file at the
merge commit, the PR comments, each CI run, and each session log that names the branch in the time window.

The time window runs from the first build commit to the merge, or to now for an open PR. The build of a spec build starts
after its commit `<slug>: the tickets`. A log is a `.jsonl` file under ~/.claude/projects/ or ~/.codex/sessions/, or under
each `--logs` folder. It counts when it names the branch and its `timestamp` fields overlap the window.

The stage times come from the commit messages that the 4ag skills set, and from the log timestamps. The first stage
of a quick run starts at the first timestamp of the earliest session log. The first stage of a spec build starts at
its first build commit. Each stage ends at its last commit, and the stage
`PR to a green check` ends when the last green CI run of the last commit ends. Each stage prints one line
`<stage>: <minutes> min`, then the line `Total: <minutes> min`. With no log in the window, the output says
"No log matched the run." and gives no stage times.

`--save` writes the fetched GitHub data, and `--data` reads saved data in place of GitHub.
"""
import argparse
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

LOG_ROOTS = ["~/.claude/projects", "~/.codex/sessions"]
TIMESTAMP = re.compile(r'"timestamp":\s*"([^"]+)"')
STAGES = [
    (r"^Quick run:", "boundary and go"),
    (r"^Mark \S+ (\d+) in-review", "ticket {}"),
    (r"\bitem (\d+)\b", "item {}"),
    (r"smoke run", "smoke run"),
    (r"\b(?:STD|SPEC)-\w+", "review"),
    (r"^Record the evidence", "evidence"),
    (r"^Record the Test verdicts", "Judge"),
]


def run(*command: str) -> str:
    return subprocess.run(command, capture_output=True, text=True, check=True).stdout.strip()


def is_quick(branch: str) -> bool:
    return branch.startswith(("bug-", "win-"))


def branch_of(argument: str | None) -> str:
    if not argument:
        return run("git", "branch", "--show-current")
    path = Path(argument)
    if path.is_file():
        return re.search(r"^Branch: `?([^`.\s]+)", path.read_text(), re.M).group(1)
    return argument


def fetch(argument: str | None) -> dict:
    number = argument if argument and argument.isdigit() else None
    if not number:
        head = branch_of(argument)
        prs = json.loads(run("gh", "pr", "list", "--state", "all", "--head", head, "--json", "number"))
        number = str(prs[0]["number"]) if prs else sys.exit(f"No PR has the head branch {head}.")
    pr = json.loads(run("gh", "pr", "view", number, "--json", "number,url,headRefName,headRefOid,mergeCommit,mergedAt,commits"))
    pr["commits"] = [{"committedDate": c["committedDate"], "messageHeadline": c["messageHeadline"]} for c in pr["commits"]]
    branch = pr["headRefName"]
    ref = (pr["mergeCommit"] or {}).get("oid") or pr["headRefOid"]
    if is_quick(branch):
        found = subprocess.run(["git", "grep", "-l", "-e", f"^Branch: `{branch}`", ref, "--", ".scratch/bugs", ".scratch/quick-wins"],
                               capture_output=True, text=True).stdout.split()
        record = [line.split(":", 1)[1] for line in found]
    else:
        record = [f".scratch/{branch}/{name}" for name in ("PRD.md", "EVIDENCE.md", "VERDICTS.md")]
    runs = json.loads(run("gh", "run", "list", "--branch", branch, "--json", "databaseId,conclusion,name,createdAt,updatedAt"))
    return {"pr": pr, "ref": ref, "record": record, "runs": runs}


def moment(text: str) -> datetime:
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def build_commits(pr: dict) -> list[dict]:
    commits = pr["commits"]
    tickets = [i for i, c in enumerate(commits) if re.search(r": the tickets\b", c["messageHeadline"])]
    return commits[tickets[-1]:] if tickets else commits


def find_logs(branch: str, roots: list[str], start: datetime, end: datetime) -> dict[str, list[datetime]]:
    recent = [str(path) for root in roots for path in Path(root).expanduser().rglob("*.jsonl")
              if path.stat().st_mtime >= start.timestamp()]
    named = subprocess.run(["grep", "-lF", "-e", branch, *recent], capture_output=True, text=True).stdout.split() if recent else []
    logs = {}
    for path in sorted(named):
        times = sorted(moment(t) for t in TIMESTAMP.findall(Path(path).read_text(errors="replace")))
        if times and times[0] <= end and times[-1] >= start:
            logs[path] = times
    return logs


def stage_of(headline: str) -> str | None:
    for pattern, name in STAGES:
        if match := re.search(pattern, headline):
            return name.format(*match.groups())
    return None


def stage_times(commits: list[dict], session_start: datetime, green: datetime | None) -> list[tuple[str, float]]:
    marks = [(stage_of(c["messageHeadline"]), moment(c["committedDate"])) for c in commits]
    marks = [mark for mark in marks if mark[0]] + [("PR to a green check", green or marks[-1][1])]
    totals, previous = {}, min(session_start, moment(commits[0]["committedDate"]))
    for name, end in marks:
        totals[name] = totals.get(name, 0) + (end - previous).total_seconds() / 60
        previous = end
    return list(totals.items())


def report(data: dict, roots: list[str]) -> None:
    pr, branch = data["pr"], data["pr"]["headRefName"]
    commits = build_commits(pr)
    start = moment(commits[0]["committedDate"])
    end = moment(pr["mergedAt"]) if pr["mergedAt"] else datetime.now(timezone.utc)
    print(f"Branch: {branch}")
    print(f"Kind: {'quick run' if is_quick(branch) else 'spec build'}")
    print(f"Worktree: .claude/worktrees/{branch}")
    print(f"PR: {pr['number']} {pr['url']}")
    print(f"Window: {start.isoformat()} to {end.isoformat()}")
    print("".join(f"Record: git show {data['ref'][:8]}:{path}\n" for path in data["record"]), end="")
    print(f"Comments: gh pr view {pr['number']} --comments")
    print("".join(f"CI run: {ci['databaseId']} {ci['name']} {ci['conclusion']}\n" for ci in data["runs"]), end="")
    logs = find_logs(branch, roots, start, end)
    print("".join(f"Log: {path}\n" for path in logs), end="")
    if not logs:
        print("No log matched the run.")
        return
    last = moment(commits[-1]["committedDate"])
    greens = [moment(ci["updatedAt"]) for ci in data["runs"] if ci["conclusion"] == "success" and moment(ci["createdAt"]) >= last]
    sessions = [times[0] for path, times in logs.items() if "/subagents/" not in path]
    session_start = min(sessions) if sessions and is_quick(branch) else start
    stages = stage_times(commits, session_start, max(greens, default=None))
    for name, minutes in stages:
        print(f"{name}: {round(minutes)} min")
    print(f"Total: {round(sum(minutes for _, minutes in stages))} min")


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.strip().splitlines()[0])
    parser.add_argument("run", nargs="?")
    parser.add_argument("--save")
    parser.add_argument("--data")
    parser.add_argument("--logs", nargs="+", default=LOG_ROOTS)
    args = parser.parse_args(argv)
    data = json.loads(Path(args.data).read_text()) if args.data else fetch(args.run)
    if args.save:
        Path(args.save).write_text(json.dumps(data, indent=2) + "\n")
    report(data, args.logs)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
