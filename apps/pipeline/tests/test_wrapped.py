"""
Tests of the wrapped and the wrapped-publish commands: the build writes the facts, wrapped.json, and wrapped-review.md
of a finished season, refuses a season in progress, and the publish commits only wrapped.json. The fetch gives the
saved Sleeper sample of cpc 2025, and the writer is the FakeWriter, so no test calls Claude.
"""
import io
import json
import subprocess
from pathlib import Path

from cpc import cli_root, cpc_client
from fakes import FakeWriter
from rule_report import clean_git_env

from cornerstone.publish import run_wrapped_publish
from league.provider.raw import RawSeason
from wrapped.kickoff import Kickoffs, season_kickoffs

FIXTURES = Path(__file__).resolve().parents[3] / "packages" / "wrapped" / "python" / "tests" / "fixtures"
SAMPLE = FIXTURES / "cpc-2025.json"
SCHEDULE = FIXTURES / "games-2025.csv"
ARGS = ["wrapped", "--client", "cpc", "--season", "2025"]


def kickoffs(season: int) -> Kickoffs:
    return season_kickoffs(SCHEDULE, season)


def finished(newest: str, season: int) -> RawSeason:
    return RawSeason.model_validate_json(SAMPLE.read_text(encoding="utf-8"))


def in_progress(newest: str, season: int) -> RawSeason:
    raw = finished(newest, season)
    return raw.model_copy(update={
        "league": raw.league.model_copy(update={"status": "in_season"}),
        "weeks": {n: week for n, week in raw.weeks.items() if n <= 14}})


def _git(cwd: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True,
                          env=clean_git_env()).stdout


def _build(tmp_path, monkeypatch, capsys) -> tuple[int, str]:
    from cornerstone import cli

    cli_root(tmp_path)
    monkeypatch.chdir(tmp_path)
    code = cli.main(ARGS, writer=FakeWriter(), fetch_season=finished, fetch_kickoffs=kickoffs)
    return code, capsys.readouterr().out


def test_the_wrapped_command_writes_both_decks_and_the_review_and_prints_the_prompt_sizes(
        tmp_path, monkeypatch, capsys):
    code, out = _build(tmp_path, monkeypatch, capsys)
    assert code == 0
    build = tmp_path / "clients" / "cpc" / "build" / "2025"
    written = json.loads((build / "wrapped.json").read_text(encoding="utf-8"))
    assert [card["id"] for card in written["league"]["cards"]] == [*(f"L{n}" for n in range(1, 13)), "L14", "L13"]
    assert len(written["managers"]) == 12
    assert (build / "wrapped-facts.json").exists()
    review = (build / "wrapped-review.md").read_text(encoding="utf-8")
    assert "Writer: FakeWriter." in review
    assert "make wrapped-publish CLIENT=cpc SEASON=2025" in review
    lines = out.splitlines()
    assert lines[0] == "Writer: FakeWriter."
    assert sum(line.startswith("Prompt size of ") for line in lines) == 13
    largest = next(line for line in lines if line.startswith("Largest prompt of a deck: "))
    assert 0 < int(largest.split(": ")[1].split()[0]) < 120_000
    assert any(line.startswith("Template cards: ") for line in lines)
    assert lines[-1] == "Meter: 0 calls, $0.00."
    assert not (tmp_path / "clients" / "cpc" / "data" / "2025").exists()


def test_the_wrapped_cards_command_writes_again_only_the_named_cards_and_keeps_the_text_of_each_other_card(
        tmp_path, monkeypatch, capsys):
    from cornerstone import cli

    code, _ = _build(tmp_path, monkeypatch, capsys)
    assert code == 0
    build = tmp_path / "clients" / "cpc" / "build" / "2025"
    before = json.loads((build / "wrapped.json").read_text(encoding="utf-8"))
    writer = FakeWriter()
    args = ["wrapped-cards", "--client", "cpc", "--season", "2025", "--cards", "L9"]
    assert cli.main(args, writer=writer, fetch_season=finished, fetch_kickoffs=kickoffs) == 0
    out = capsys.readouterr().out.splitlines()
    assert "Cards written again: 1." in out
    assert "- the league deck L9" in out
    after = json.loads((build / "wrapped.json").read_text(encoding="utf-8"))
    assert after["managers"] == before["managers"]
    assert [c for c in after["league"]["cards"] if c["id"] != "L9"] == [
        c for c in before["league"]["cards"] if c["id"] != "L9"]
    assert writer.calls


def test_the_wrapped_command_refuses_a_season_in_progress_and_names_its_last_scored_week(
        tmp_path, monkeypatch, capsys):
    from cornerstone import cli

    cli_root(tmp_path)
    monkeypatch.chdir(tmp_path)
    writer = FakeWriter()
    assert cli.main(ARGS, writer=writer, fetch_season=in_progress, fetch_kickoffs=kickoffs) == 2
    out = capsys.readouterr().out
    assert "The 2025 season of cpc is not finished" in out
    assert "The last scored week is week 14." in out
    assert not (tmp_path / "clients" / "cpc" / "build" / "2025").exists()
    assert writer.calls == []


def test_the_publish_commits_only_wrapped_json_of_the_season(tmp_path, monkeypatch, capsys):
    for name in ("GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"):
        monkeypatch.delenv(name, raising=False)
    code, _ = _build(tmp_path, monkeypatch, capsys)
    assert code == 0
    _git(tmp_path, "init", "-b", "main")
    _git(tmp_path, "config", "user.email", "test@example.com")
    _git(tmp_path, "config", "user.name", "Test")
    client = cpc_client(root=tmp_path)
    assert run_wrapped_publish(tmp_path, 2025, client=client, site_repo=tmp_path, push=False) == (
        "https://cpc.4thandgoal.app/")
    assert _git(tmp_path, "diff-tree", "--no-commit-id", "--name-only", "-r", "--root", "HEAD").split() == [
        "clients/cpc/published/2025/wrapped.json"]
    assert _git(tmp_path, "log", "-1", "--format=%s").strip() == "Wrapped 2025"
    build = tmp_path / "clients" / "cpc" / "build" / "2025" / "wrapped.json"
    assert (tmp_path / "clients" / "cpc" / "published" / "2025" / "wrapped.json").read_bytes() == build.read_bytes()


def test_the_publish_with_no_build_refuses_and_commits_nothing(tmp_path, monkeypatch, capsys):
    from cornerstone import cli

    cli_root(tmp_path)
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr("sys.stdin", io.StringIO("y\n"))
    assert cli.main(["wrapped-publish", "--client", "cpc", "--season", "2025"]) == 2
    assert "Run make wrapped CLIENT=cpc SEASON=2025 first." in capsys.readouterr().out
    assert not (tmp_path / "clients" / "cpc" / "published" / "2025").exists()
