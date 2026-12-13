"""
Fails on a season year in a Makefile, a workflow, or a recipe of the verify map, because each of them must follow the
current season (ADR 0045). A new season then needs no edit of a command, a workflow, or a recipe. A date such as
2026-11-21 is no season year. docs/agents/new-season.md lists the steps of a new season.
Run `python3 scripts/season_year_rule.py [root]`. The exit code is 1 when a file breaks the rule.
"""
import os
import re
import sys
from pathlib import Path

# Folders of dependencies, builds, data, and notes hold no Makefile of ours. .claude holds the worktrees of the checkout.
SKIPPED = {"node_modules", ".git", ".venv", ".next", ".scratch", ".pnpm-store", ".claude", "dist", "build", "clients",
           "data", "out"}

WORKFLOWS = Path(".github", "workflows")
RECIPES = Path(".claude", "plugin", "skills", "verify", "features")

SEASON_YEAR = re.compile(r"(?<![\w.-])20[2-9]\d(?![\w-])")


def ruled_files(root: Path) -> list[Path]:
    """Each Makefile, each workflow, and each file of the verify map under `root`."""
    files = []
    for folder, names, found in os.walk(root):
        names[:] = [n for n in names if n not in SKIPPED]
        files += [Path(folder) / name for name in found if name == "Makefile"]
    for folder, suffixes in ((WORKFLOWS, (".yml", ".yaml")), (RECIPES, (".md",))):
        if (root / folder).is_dir():
            files += [path for path in (root / folder).iterdir() if path.suffix in suffixes]
    return sorted(files)


def check_season_years(root: Path) -> list[str]:
    offenses = []
    for path in ruled_files(root):
        for number, line in enumerate(path.read_text(errors="replace").splitlines(), start=1):
            if SEASON_YEAR.search(line):
                offenses.append(f"{path.relative_to(root)}:{number}: {line.strip()}")
    return offenses


if __name__ == "__main__":
    offenses = check_season_years(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
    for offense in offenses:
        print(offense)
    sys.exit(1 if offenses else 0)
