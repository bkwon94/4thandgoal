"""
Tests of the wrapped-facts command: it reads the season through the season fetch, writes wrapped-facts.json into the
build folder of the season, and prints one line per card. The fetch gives the saved Sleeper sample of cpc 2025.
"""
import json
from pathlib import Path

import pytest
from cpc import cli_root, cpc_client

from league.provider.raw import RawSeason
from wrapped.kickoff import Kickoffs, season_kickoffs

FIXTURES = Path(__file__).resolve().parents[3] / "packages" / "wrapped" / "python" / "tests" / "fixtures"
SAMPLE = FIXTURES / "cpc-2025.json"
SCHEDULE = FIXTURES / "games-2025.csv"


def kickoffs(season: int) -> Kickoffs:
    return season_kickoffs(SCHEDULE, season)


def test_the_wrapped_facts_command_writes_the_facts_and_prints_one_line_per_card(tmp_path, monkeypatch, capsys):
    from cornerstone import cli

    cli_root(tmp_path)
    monkeypatch.chdir(tmp_path)
    asked: list[tuple[str, int]] = []

    def fetch(newest: str, season: int) -> RawSeason:
        asked.append((newest, season))
        return RawSeason.model_validate_json(SAMPLE.read_text(encoding="utf-8"))

    assert cli.main(["wrapped-facts", "--client", "cpc", "--season", "2025"], fetch_season=fetch, fetch_kickoffs=kickoffs) == 0
    seasons = cpc_client(root=tmp_path).values.seasons
    assert asked == [(seasons[max(seasons)].league_id, 2025)]
    lines = capsys.readouterr().out.splitlines()
    out = tmp_path / "clients" / "cpc" / "build" / "2025" / "wrapped-facts.json"
    assert [line.split(" ")[0] for line in lines[:13]] == [*(f"L{n}" for n in range(1, 13)), "L14"]
    assert len(lines) == 26 and lines[25] == str(out)
    assert any(line.startswith("dkim475 (Woody's World): 6-8") for line in lines[13:25])
    written = json.loads(out.read_text(encoding="utf-8"))
    league = written["league"]
    assert len(written["managers"]) == 12
    assert written["managers"]["9"]["team"]["manager"] == "dkim475"
    assert written["managers"]["9"]["bad_breaks"]["count"] == 7
    assert {row["team"]["roster_id"]: row["count"] for row in league["bad_breaks"]["teams"]} == {
        int(rid): manager["bad_breaks"]["count"] for rid, manager in written["managers"].items()}
    assert league["champion"]["final"]["winner"]["team"] == "Tet2 Holiday"
    assert [fee["amount"] for fee in league["bottom"]["fees"]] == [50, 25]
    assert not (tmp_path / "clients" / "cpc" / "data" / "2025").exists()


def test_the_wrapped_facts_command_needs_a_season(tmp_path, monkeypatch, capsys):
    from cornerstone import cli

    cli_root(tmp_path)
    monkeypatch.chdir(tmp_path)
    with pytest.raises(SystemExit) as stop:
        cli.main(["wrapped-facts", "--client", "cpc"])
    assert stop.value.code == 2
    assert "--season" in capsys.readouterr().err
