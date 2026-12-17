"""Print each record of the free standings tool on the saved weeks 1 to 17 of the fixture playoffs-2025, with no model."""
from pathlib import Path

from cornerstone_api.free_tools import SeasonData, standings

HISTORY = Path("apps/pipeline/tests/fixtures/playoffs-2025/history")
saved = sorted(int(p.name.removeprefix("week-")) for p in HISTORY.glob("week-*"))
print(f"saved weeks: {saved[0]} to {saved[-1]}")
TEAMS = {1: "Pukachu", 2: "To Infinity and Bijan", 3: "toot toot", 4: "Mr. Steinfeld & Sons",
         5: "Lieutenant Dan's Legs", 6: "Super Lamario Bros", 7: "Hooked on BoNix", 8: "Tet2 Holiday",
         9: "Woody's World", 10: "TOP HEAVY", 11: "Worst Chase Scenario", 12: "Lil Fridge"}
data = SeasonData(season=2025, week=17, teams=TEAMS, history_root=HISTORY, points_key="pts_half_ppr",
                  median_game=False, last_regular_week=14, fetch_raw=lambda: None)
table = standings(data)
print("through_week:", table["through_week"], "|", table["how_records_count"])
for row in table["teams"]:
    wins, losses = map(int, row["record"].split("-"))
    print(f"{row['rank']:>2} {row['team']}: {row['record']} ({wins + losses} games)")
