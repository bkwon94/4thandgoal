"""
The guard of main: fails each commit on main, from an agent or from Brian, because main holds only work that passed review.
The one exception is a commit of only the season folders of a client, which the weekly publish makes. The path list is the
one of the rule publish/scope in apps/pipeline/tests/test_rule_publish.py. No variable and no flag opens the guard.
The prek hook runs `python3 scripts/main_guard.py`. The exit code is 1 when the commit breaks the rule. See ADRs 0019 and 0040.
"""
import re
import subprocess
import sys

PUBLISH_FOLDER = re.compile(r"clients/[^/]+/(published|data|build)/[0-9]{4}/")
RULE = (
    "Rule: a commit on main stages only clients/<slug>/published/, data/, or build/ of a season "
    "(docs/adr/0019-main-is-the-record-branch.md)."
)
FIX = "Fix: make a branch, commit there, and open a PR."


def git(*args: str) -> str:
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def offenses(branch: str, staged: list[str]) -> list[str]:
    if branch != "main":
        return []
    outside = [path for path in staged if not PUBLISH_FOLDER.match(path)] if staged else ["(no staged path)"]
    return [
        f"{path}:1  main/guard\n"
        f"  The guard of main stops this commit: {path} is outside the publish folders.\n"
        f"  {RULE}\n"
        f"  {FIX}"
        for path in outside
    ]


if __name__ == "__main__":
    found = offenses(git("branch", "--show-current").strip(), git("diff", "--cached", "--name-only").splitlines())
    if found:
        print(f"{len(found)} offense{'' if len(found) == 1 else 's'}.\n")
        print("\n\n".join(found))
    sys.exit(1 if found else 0)
