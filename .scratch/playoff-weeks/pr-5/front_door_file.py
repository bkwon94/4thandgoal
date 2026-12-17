"""Rebuild the front door file of cpc 2026 week 14 in a temp root, and print each team that has a schedule block."""
import json
import shutil
import sys
import tempfile
from pathlib import Path

from cornerstone.topics import write_topics
from league.parse import parse_week
from league.provider.sleeper import load_raw

repo = Path(sys.argv[1])
cpc = repo / "clients" / "cpc"
with tempfile.TemporaryDirectory() as tmp:
    build = Path(tmp) / "build"
    shutil.copytree(cpc / "build" / "2026" / "week-14", build / "2026" / "week-14")
    for name in ("rankings.json", "managers.json"):
        shutil.copy(cpc / "build" / "2026" / name, build / "2026" / name)
    raw = load_raw(cpc / "data" / "2026" / "week-14" / "raw")
    league_week = parse_week(raw, week=14, team_count=12, points_key="pts_half_ppr")
    out = write_topics(build, 2026, 14, league_week)
    topics = json.loads(out.read_text())
    print(f"rebuilt {out.relative_to(tmp)} in a temp root, week {topics['week']}, {len(topics['teams'])} teams")
    with_schedule = []
    for rid, answers in sorted(topics["teams"].items(), key=lambda item: int(item[0])):
        season = next(a for a in answers if a["topic"] == "your_season")
        kind = (season["block"] or {}).get("kind")
        print(f"roster {rid:>2}: your_season fact {season['fact']!r}, block {kind}")
        if kind == "schedule":
            with_schedule.append(rid)
    print("teams with a schedule block:", with_schedule or "none")
