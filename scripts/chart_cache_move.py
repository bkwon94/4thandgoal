"""
Move each chart file of the old cache layout into the folder of its season.
The old layout held data/nfl/cache/charts/<chart>/week-NN.json and .png. The cache now holds
data/nfl/cache/charts/<chart>/<season>/week-NN.json and .png. A file that already sits in the season folder wins.
A second run moves nothing. The API entrypoint runs it one time on the Fly volume.
Run: python3 scripts/chart_cache_move.py <season> [--root <charts folder>]
"""
import argparse
import re
import sys
from pathlib import Path

DEFAULT_ROOT = Path(__file__).resolve().parent.parent / "data" / "nfl" / "cache" / "charts"
CHART_FILE = re.compile(r"week-\d{2}\.(json|png)")


def move(root: Path, season: int) -> tuple[list[Path], list[Path]]:
    """Each file moved into the season folder, and each file kept beside it because the season folder holds one."""
    moved, kept = [], []
    if not root.is_dir():
        return moved, kept
    for chart in sorted(path for path in root.iterdir() if path.is_dir()):
        for old in sorted(path for path in chart.iterdir() if path.is_file() and CHART_FILE.fullmatch(path.name)):
            target = chart / str(season) / old.name
            if target.exists():
                kept.append(old)
                continue
            target.parent.mkdir(exist_ok=True)
            old.rename(target)
            moved.append(target)
    return moved, kept


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Move each old chart file into the folder of its season.")
    parser.add_argument("season", type=int, help="the season of each old chart file, such as 2026")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="the charts folder of the cache")
    args = parser.parse_args(argv)
    moved, kept = move(args.root, args.season)
    for path in moved:
        print(f"moved {path.relative_to(args.root)}")
    for path in kept:
        print(f"kept {path.relative_to(args.root)}: the season folder already holds {path.name}")
    print(f"moved {len(moved)} chart files into {args.season}/")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
