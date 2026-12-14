"""
Tests of the current season of a client: the newest season of client.toml that has a published week, else the newest
season table. Each test lays out one season state of the CLI verify in a temp client folder (ADR 0045).
"""
from pathlib import Path

from league.client import current_season


def _week(folder: Path, season: int, week: str) -> None:
    page = folder / "published" / str(season) / week / "page.json"
    page.parent.mkdir(parents=True)
    page.write_text("{}", encoding="utf-8")


def test_a_season_table_with_an_empty_folder_keeps_the_season_with_a_week(tmp_path):
    _week(tmp_path, 2026, "week-13")
    (tmp_path / "published" / "2027").mkdir()
    assert current_season(tmp_path, [2026, 2027]) == 2026


def test_the_first_published_week_of_a_season_makes_it_the_current_season(tmp_path):
    _week(tmp_path, 2026, "week-13")
    _week(tmp_path, 2027, "week-07")
    assert current_season(tmp_path, [2026, 2027]) == 2027


def test_a_past_season_with_a_week_is_the_current_season(tmp_path):
    _week(tmp_path, 2025, "week-13")
    assert current_season(tmp_path, [2025]) == 2025


def test_a_season_file_with_no_week_page_is_no_published_week(tmp_path):
    _week(tmp_path, 2026, "week-13")
    (tmp_path / "published" / "2027").mkdir()
    (tmp_path / "published" / "2027" / "rankings.json").write_text("{}", encoding="utf-8")
    assert current_season(tmp_path, [2026, 2027]) == 2026


def test_a_client_with_no_published_week_takes_the_newest_season_table(tmp_path):
    assert current_season(tmp_path, [2026, 2027]) == 2027
