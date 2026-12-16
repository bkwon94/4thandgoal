"""
Tests of the free data tools and the Start or sit fact in the playoffs. The standings read the saved weeks 1 to 17 of
the finished CPC season 2025 of the pipeline fixture playoffs-2025, and the week results read its golden page.json of
week 15. The Start or sit fact reads the recorded live week 15 of cpc 2026.
"""
import json
import shutil
from pathlib import Path
from zoneinfo import ZoneInfo

from test_start_sit import BEFORE_KICKOFF, bracket, espn_scoreboard, playoff_raw, sleeper_scores

from cornerstone_api.free_tools import SeasonData, standings, week_results
from cornerstone_api.game_lock import week_kickoffs
from cornerstone_api.start_sit import LiveWeek
from cornerstone_api.start_sit_fact import start_sit_fact
from league.paths import site_week_dir

PIPELINE_TESTS = Path(__file__).parents[2] / "pipeline" / "tests"
FIXTURE_HISTORY = PIPELINE_TESTS / "fixtures" / "playoffs-2025" / "history"
GOLDEN = PIPELINE_TESTS / "fixtures" / "golden" / "playoffs-2025"
TEAMS = {1: "Pukachu", 2: "To Infinity and Bijan", 3: "toot toot", 4: "Mr. Steinfeld & Sons",
         5: "Lieutenant Dan's Legs", 6: "Super Lamario Bros", 7: "Hooked on BoNix", 8: "Tet2 Holiday",
         9: "Woody's World", 10: "TOP HEAVY", 11: "Worst Chase Scenario", 12: "Lil Fridge"}
ET = ZoneInfo("America/New_York")


def _data(week: int, folder: Path | None = None) -> SeasonData:
    return SeasonData(season=2025, week=week, teams=TEAMS, history_root=FIXTURE_HISTORY, points_key="pts_half_ppr",
                      median_game=False, last_regular_week=14, fetch_raw=lambda: None, client_folder=folder)


def test_the_standings_of_a_saved_playoff_week_count_the_14_regular_weeks():
    table = standings(_data(17))
    assert table["through_week"] == 14
    for row in table["teams"]:
        wins, losses = map(int, row["record"].split("-"))
        assert wins + losses == 14
    assert next(row["record"] for row in table["teams"] if row["team"] == "Pukachu") == "9-5"


def _published_week_15(folder: Path) -> Path:
    week = site_week_dir(folder / "published", 2025, 15)
    week.mkdir(parents=True)
    shutil.copy(GOLDEN / "week-15" / "page.json", week / "page.json")
    return folder


def test_the_results_of_a_playoff_week_name_the_bracket_and_the_team_that_goes_on_with_no_median(tmp_path):
    results = week_results(_data(15, _published_week_15(tmp_path)), 15)
    assert "median_score" not in results and "beat_the_median" not in results
    games = {tuple(t["team"] for t in game["teams"]): game for game in results["games"]}
    assert set(games) == {("Mr. Steinfeld & Sons", "TOP HEAVY"), ("Lil Fridge", "Tet2 Holiday"),
                          ("Woody's World", "Lieutenant Dan's Legs"), ("Super Lamario Bros", "Worst Chase Scenario")}
    winners = games[("Mr. Steinfeld & Sons", "TOP HEAVY")]
    assert (winners["bracket"], winners["game"], winners["goes_on"]) == (
        "winners bracket", "round 1 of the winners bracket", "Mr. Steinfeld & Sons")
    toilet = games[("Woody's World", "Lieutenant Dan's Legs")]
    assert (toilet["bracket"], toilet["goes_on"]) == ("toilet bowl", "Lieutenant Dan's Legs")
    assert results["byes"] == ["Pukachu", "To Infinity and Bijan", "toot toot", "Hooked on BoNix"]
    assert results["high_score"] == {"team": "Woody's World", "score": 158.9}


def test_a_game_with_a_side_that_waits_for_sleeper_names_only_the_set_team_and_says_the_other_waits(tmp_path):
    folder = _published_week_15(tmp_path)
    path = site_week_dir(folder / "published", 2025, 15) / "page.json"
    page = json.loads(path.read_text())
    game = next(g for r in page["bracket"]["losers"] if r["week"] == 15 for g in r["games"] if g["id"] == 102)
    game.update({"b": None, "goes_on": None, "source": "open"})
    path.write_text(json.dumps(page))
    results = week_results(_data(15, folder), 15)
    waiting = next(g for g in results["games"] if g["teams"] == [{"team": "Super Lamario Bros", "score": 142.8}])
    assert waiting["goes_on"] is None
    assert waiting["other_team"] == "The other team of this game waits for a result from Sleeper."


def test_a_playoff_week_with_no_published_report_has_no_results(tmp_path):
    assert "error" in week_results(_data(15, tmp_path), 15)


def test_the_results_of_a_regular_week_keep_the_median():
    assert "median_score" in week_results(_data(14), 14)


def _live_week_15() -> LiveWeek:
    return LiveWeek(raw=playoff_raw(), now=BEFORE_KICKOFF, tz=ET, losers_bracket=bracket("losers"),
                    kickoffs=week_kickoffs(2026, 10, sleeper_scores, espn_scoreboard))


def test_the_start_or_sit_fact_of_a_team_with_no_game_names_no_kickoff():
    # Roster 3 has no game of round 1 in either bracket, and roster 6 plays in the losers bracket.
    week = _live_week_15()
    assert start_sit_fact(week, 3) is None
    assert start_sit_fact(week, 6) is not None
