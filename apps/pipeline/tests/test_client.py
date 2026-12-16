"""
Tests for the check of the client files: the kernel keys of clients/<slug>/client.toml, each [values.<package>] table,
and the exported JSON Schemas. Each bad file fails with a plain message that names the file and the bad value.
"""
import json
import shutil
from datetime import datetime
from pathlib import Path
from typing import get_args
from zoneinfo import ZoneInfo

import pytest

from analyzer.values import AnalyzerValues
from cornerstone.value_models import VALUE_MODELS
from league.client import (
    CLIENT_SCHEMA,
    ClientError,
    ClientValues,
    PackageName,
    check_schema_file,
    read_client_values,
    schema_file,
)
from league.values import LeagueValues
from midseason.values import MidseasonValues
from week.values import WeekValues

ROOT = Path(__file__).parents[3]
CPC = ROOT / "clients" / "cpc"


def _copy(tmp_path: Path, old: str, new: str) -> Path:
    """A copy of the CPC client folder with one text change in client.toml."""
    folder = tmp_path / "clients" / "cpc"
    folder.mkdir(parents=True)
    text = (CPC / "client.toml").read_text(encoding="utf-8")
    assert old in text
    (folder / "client.toml").write_text(text.replace(old, new), encoding="utf-8")
    return folder


def _drop_sim_menu_item(folder: Path) -> None:
    """Remove the sim items from both menus of the client.toml in the folder."""
    path = folder / "client.toml"
    text = path.read_text(encoding="utf-8")
    item = '  { package = "sim" },\n'
    assert item in text
    path.write_text(text.replace(item, ""), encoding="utf-8")


def test_the_cpc_client_reads_the_values_of_the_spec():
    values = read_client_values(CPC, VALUE_MODELS)
    assert values.packages == ["week", "rankings", "managers", "analyzer", "midseason", "sim"]
    assert values.timezone == "America/New_York"
    assert values.usage_code == "cpcfantasy"
    assert values.seasons[2026].provider == "sleeper"
    assert values.seasons[2026].league_id == "1386167364424318976"
    assert values.package(AnalyzerValues).finder is True
    assert values.package(LeagueValues).chart == "1QB0.5PPR4pt"
    assert [item.package or item.page for item in values.menu.items] == [
        "home", "week", "rankings", "sim", "midseason", "managers", "analyzer"]
    assert values.front_door is True
    assert [item.package or item.page for item in values.menu.front_door_items or []] == [
        "home", "week", "rankings", "sim", "managers", "analyzer"]


def test_each_client_of_the_repo_turns_the_front_door_on():
    # Both live sites run the front door at / and the shorter menu of front_door_items.
    for slug in ["cpc", "norcal"]:
        assert read_client_values(ROOT / "clients" / slug, VALUE_MODELS).front_door is True, slug


def test_a_front_door_that_is_not_true_or_false_fails(tmp_path):
    folder = _copy(tmp_path, "front_door = true", 'front_door = "yes"')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "front_door" in str(err.value)


def test_a_front_door_menu_item_for_an_omitted_package_fails(tmp_path):
    folder = _copy(tmp_path, "front_door_items = [\n", 'front_door_items = [\n  { package = "waiver" },\n')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "waiver" in str(err.value)


def test_a_client_with_no_chart_value_has_no_chart(tmp_path):
    # The default of the league package is no chart, and then each chart value is 0.
    folder = _copy(tmp_path, '[values.league]\nchart = "1QB0.5PPR4pt"\n', "")
    assert read_client_values(folder, VALUE_MODELS).package(LeagueValues).chart is None


def test_the_lock_is_00_00_eastern_on_tue_2026_11_24_for_cpc_and_on_tue_2026_12_15_for_norcal():
    # AT-24, AT-50: the Lock is one value of the season table. Each client sets its own Lock.
    lock = read_client_values(CPC, VALUE_MODELS).seasons[2026].lock
    assert lock == datetime(2026, 11, 24, 0, 0, tzinfo=ZoneInfo("America/New_York"))
    norcal_lock = read_client_values(ROOT / "clients" / "norcal", VALUE_MODELS).seasons[2026].lock
    assert norcal_lock == datetime(2026, 12, 15, 0, 0, tzinfo=ZoneInfo("America/New_York"))


def test_each_season_table_holds_its_own_lock_and_deadline_week(tmp_path):
    folder = _copy(tmp_path, "[seasons.2026]", '[seasons.2027]\nprovider = "sleeper"\nleague_id = "2"\n\n[seasons.2026]')
    seasons = read_client_values(folder, VALUE_MODELS).seasons
    assert seasons[2026].lock == datetime(2026, 11, 24, 0, 0, tzinfo=ZoneInfo("America/New_York"))
    assert seasons[2026].deadline_week is True
    assert seasons[2027].lock is None
    assert seasons[2027].deadline_week is False


def test_a_lock_with_no_utc_offset_fails(tmp_path):
    # A time with no offset could be any timezone, so the check asks for the offset.
    folder = _copy(tmp_path, 'lock = "2026-11-24T00:00:00-05:00"', 'lock = "2026-11-24T00:00:00"')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "seasons.2026.lock" in str(err.value)


def test_a_lock_under_values_analyzer_fails_and_names_the_season_table(tmp_path):
    folder = _copy(tmp_path, "finder = true", 'finder = true\nlock = "2026-11-24T00:00:00-05:00"\ndeadline_week = true')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "- values.analyzer.lock: sits in the season table. Move it to [seasons.2026]." in str(err.value)
    assert "- values.analyzer.deadline_week: sits in the season table. Move it to [seasons.2026]." in str(err.value)


def test_an_unknown_key_fails_with_the_key_and_the_file(tmp_path):
    # AT-20: a typo never passes as a default.
    folder = _copy(tmp_path, "finder = true", "finder = true\nfinderr = true")
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "- values.analyzer.finderr: is not a known key" in str(err.value)
    assert str(folder / "client.toml") in str(err.value)


def test_a_table_of_a_package_off_the_list_fails_with_the_table(tmp_path):
    folder = _copy(tmp_path, "[values.analyzer]", "[values.waiver]\n\n[values.analyzer]")
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "- values.waiver: names a package that is not in the package list" in str(err.value)
    assert str(folder / "client.toml") in str(err.value)


def test_a_package_of_the_list_with_no_table_takes_the_defaults_of_its_model():
    values = read_client_values(CPC, VALUE_MODELS)
    assert values.package(MidseasonValues) == MidseasonValues()


def test_cpc_sets_both_fees_of_the_toilet_bowl():
    assert read_client_values(CPC, VALUE_MODELS).package(WeekValues) == WeekValues(
        last_place_fee=50, second_last_place_fee=25)


def test_one_fee_with_no_other_fails(tmp_path):
    folder = _copy(tmp_path, "second_last_place_fee = 25\n", "")
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "Set both last_place_fee and second_last_place_fee, or neither." in str(err.value)


def test_the_pipeline_has_one_values_model_for_each_package():
    assert sorted(model.package for model in VALUE_MODELS) == sorted(["league", *get_args(PackageName)])


def test_a_menu_item_for_an_omitted_package_fails_with_the_item_and_the_package(tmp_path):
    # AT-21: the menu names only a package of the list.
    folder = _copy(tmp_path, '{ package = "week" },', '{ package = "week" },\n  { package = "waiver" },')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "waiver" in str(err.value)
    assert "menu" in str(err.value)


def test_a_client_with_midseason_and_no_sim_fails_and_names_sim(tmp_path):
    # AT-48: the report ends on the sim, so a client that takes midseason takes sim too.
    folder = _copy(tmp_path, 'packages = ["week", "rankings", "managers", "analyzer", "midseason", "sim"]',
                   'packages = ["week", "rankings", "managers", "analyzer", "midseason"]')
    # The menu items for sim go too, so only the midseason rule fails.
    _drop_sim_menu_item(folder)
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert "- The midseason package needs the sim package. Add sim to the package list." in str(err.value)
    assert str(folder / "client.toml") in str(err.value)


def test_a_client_with_midseason_and_sim_passes(tmp_path):
    folder = _copy(tmp_path, 'packages = ["week", "rankings", "managers", "analyzer", "midseason", "sim"]',
                   'packages = ["week", "rankings", "managers", "analyzer", "sim", "midseason"]')
    assert read_client_values(folder, VALUE_MODELS).packages[-2:] == ["sim", "midseason"]


def test_a_client_with_the_eggs_package_fails_and_names_eggs(tmp_path):
    # AT-14: the repo has no eggs package, so the client check does not accept it.
    folder = _copy(tmp_path, '"midseason", "sim"]', '"midseason", "sim", "eggs"]')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    # The temp path holds the test name, so the check reads the line of the rule, not the whole message.
    assert "- packages.6: 'eggs' is not a value it accepts. Input should be 'week', 'rankings', 'managers', " \
        "'waiver', 'analyzer', 'sim' or 'midseason'" in str(err.value)
    assert str(folder / "client.toml") in str(err.value)


def test_the_client_schema_accepts_no_eggs_package():
    # AT-14: the exported schema of the kernel keys lists each package that a client may take, and eggs is not one.
    assert "eggs" not in get_args(PackageName)
    assert '"eggs"' not in (ROOT / "packages" / "league" / "python" / "src" / "league" / "client.schema.json").read_text(
        encoding="utf-8")


def test_a_roast_outside_the_four_levels_fails_and_names_them(tmp_path):
    # AT-62: the roast setting of midseason takes four levels only.
    folder = _copy(tmp_path, "[values.analyzer]", '[values.midseason]\nroast = "nuclear"\n\n[values.analyzer]')
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    message = str(err.value)
    assert "values.midseason.roast" in message
    for level in ("'off'", "'warm'", "'hot'", "'savage'"):
        assert level in message


def test_a_client_with_no_roast_value_takes_savage(tmp_path):
    # AT-41: savage is the default of the roast setting.
    assert read_client_values(CPC, VALUE_MODELS).package(MidseasonValues).roast == "savage"


def test_a_missing_timezone_fails_with_the_key(tmp_path):
    folder = _copy(tmp_path, 'timezone = "America/New_York"\n', "")
    with pytest.raises(ClientError, match="timezone"):
        read_client_values(folder, VALUE_MODELS)


def test_an_unknown_timezone_fails_with_the_value(tmp_path):
    folder = _copy(tmp_path, "America/New_York", "America/Nowhere")
    with pytest.raises(ClientError, match="America/Nowhere"):
        read_client_values(folder, VALUE_MODELS)


def test_a_menu_layout_fails_because_the_look_owns_the_navigation(tmp_path):
    folder = _copy(tmp_path, "[menu]\n", '[menu]\nlayout = "hamburger"\n')
    with pytest.raises(ClientError, match="layout"):
        read_client_values(folder, VALUE_MODELS)


def test_a_client_with_no_seasons_fails(tmp_path):
    folder = _copy(tmp_path, '[seasons.2026]\nprovider = "sleeper"\nleague_id = "1386167364424318976"\n', "")
    with pytest.raises(ClientError, match="seasons"):
        read_client_values(folder, VALUE_MODELS)


def test_a_file_that_is_not_toml_fails_with_the_file(tmp_path):
    folder = _copy(tmp_path, "[menu]", "[menu")
    with pytest.raises(ClientError) as err:
        read_client_values(folder, VALUE_MODELS)
    assert str(folder / "client.toml") in str(err.value)


def test_a_missing_client_folder_names_the_slug_folder(tmp_path):
    with pytest.raises(ClientError, match="nope"):
        read_client_values(tmp_path / "clients" / "nope", VALUE_MODELS)


def test_the_kernel_schema_forbids_an_unknown_key_and_each_package_schema_sits_in_its_package():
    assert ClientValues.model_json_schema()["additionalProperties"] is False
    analyzer = schema_file(AnalyzerValues)
    assert analyzer.parts[-6:] == ("packages", "analyzer", "python", "src", "analyzer", "values.schema.json")
    assert "finder" in analyzer.read_text(encoding="utf-8")


def test_a_stale_schema_file_fails_with_the_file_and_the_command(tmp_path, monkeypatch):
    # The kernel schema of league: the site and the pipeline check against the same rules, so a stale export fails.
    stale = tmp_path / "client.schema.json"
    shutil.copy(CLIENT_SCHEMA, stale)
    data = json.loads(stale.read_text(encoding="utf-8"))
    data["title"] = "Old"
    stale.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(ClientError) as err:
        check_schema_file(ClientValues, stale)
    assert str(stale) in str(err.value)
    assert "make schema in packages/league/python" in str(err.value)


def test_a_new_analyzer_value_with_no_export_names_the_stale_schema_file_of_analyzer():
    # AT-22: a new package value in the model of analyzer, with no new export of its JSON Schema.
    class AnalyzerWithNewValue(AnalyzerValues):
        reasons: bool = True

    AnalyzerWithNewValue.__module__ = AnalyzerValues.__module__
    with pytest.raises(ClientError) as err:
        check_schema_file(AnalyzerWithNewValue, schema_file(AnalyzerValues))
    assert str(schema_file(AnalyzerValues)) in str(err.value)
    assert "of analyzer is stale" in str(err.value)
    assert "make schema in packages/analyzer/python" in str(err.value)


def test_the_model_rejects_an_extra_top_level_key():
    with pytest.raises(ClientError, match="theme"):
        ClientValues.from_toml_text('packages = []\ntimezone = "UTC"\ntheme = "dark"\n[seasons.2026]\n'
                                    'provider = "sleeper"\nleague_id = "1"\n', Path("client.toml"),
                                    VALUE_MODELS)
