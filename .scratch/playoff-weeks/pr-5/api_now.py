"""The answers of the API for cpc now: the published week 14 of 2026 and the live NFL week 15 of Sleeper."""
import sys
from pathlib import Path

from cornerstone_api.app import _real_sources, load_clients
from cornerstone_api.free_tools import SeasonData, standings, week_results
from cornerstone_api.next_matchup import no_game, opponent
from cornerstone_api.start_sit import load_live_week, playoff_round
from cornerstone_api.start_sit_fact import start_sit_fact
from league.paths import history_root

repo = Path(sys.argv[1])
client = next(c for c in load_clients(repo) if c.slug == "cpc")
season = client.current_season
sources = _real_sources(client)
week = load_live_week(sources, season, fact_sheets=False)
print(f"season {season}, Sleeper week {week.raw.state.display_week}, playoff round {playoff_round(week.raw)}, "
      f"losers bracket loaded: {week.losers_bracket is not None}")
names = {rid: week.team_name(rid) for rid in sorted(week.rosters)}
for rid, name in names.items():
    fact = start_sit_fact(week, rid)
    other = opponent(week, rid)
    print(f"roster {rid:>2} {name}: no game {no_game(week, rid)}, opponent {names.get(other)}, "
          f"start or sit fact {fact.text if fact else None}")
data = SeasonData(season=season, week=14, teams=names, history_root=history_root(client.folder, season),
                  points_key=client.settings.points_key, median_game=client.settings.median_game,
                  last_regular_week=client.settings.last_regular_week, fetch_raw=lambda: None,
                  client_folder=client.folder)
table = standings(data)
print("standings through week", table["through_week"], "|", table["how_records_count"])
for row in table["teams"]:
    print(f"  {row['rank']:>2} {row['team']}: {row['record']}")
print("week 15 results:", week_results(data, 15))
