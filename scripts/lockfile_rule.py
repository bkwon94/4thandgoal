"""
Fails on each tracked lock file other than the root uv.lock and pnpm-lock.yaml, because each language has one workspace
and one lock file at the root (ADR 0023). A second lock file pins a second set of versions that no install at the root reads.
Run `python3 scripts/lockfile_rule.py [root]`. The exit code is 1 when a tracked file breaks the rule.
"""
import os
import subprocess
import sys
from pathlib import Path

ROOT_LOCKS = {"uv.lock", "pnpm-lock.yaml"}
LOCK_NAMES = ROOT_LOCKS | {
    "package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "bun.lock", "bun.lockb", "poetry.lock", "Pipfile.lock",
}
RULE = (
    "Rule: each language has one workspace and one lock file at the root, uv.lock and pnpm-lock.yaml "
    "(docs/adr/0023-a-package-holds-one-domain-in-both-languages.md)."
)
FIX = "Fix: delete the file, and install from the root with uv sync --all-packages or pnpm install."


def tracked(root: Path) -> list[str]:
    env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
    return subprocess.run(
        ["git", "ls-files"], cwd=root, capture_output=True, text=True, check=True, env=env,
    ).stdout.splitlines()


def offenses(root: Path) -> list[str]:
    return [
        f"{path}:1  lockfile/second\n"
        f"  {path} is a lock file outside the root.\n"
        f"  {RULE}\n"
        f"  {FIX}"
        for path in tracked(root)
        if Path(path).name in LOCK_NAMES and path not in ROOT_LOCKS
    ]


if __name__ == "__main__":
    found = offenses(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
    if found:
        print(f"{len(found)} offense{'' if len(found) == 1 else 's'}.\n")
        print("\n\n".join(found))
    sys.exit(1 if found else 0)
