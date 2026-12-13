"""
Tests of Trades closed: closed at the Lock and after it, open before it, and never closed with no Lock. The Lock of a
client is the Lock of its current season.
"""
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from test_api import CLIENT

from cornerstone_api import trades_closed as closed
from cornerstone_api.trades_closed import client_closed, trades_closed
from cornerstone_api.value_models import VALUE_MODELS
from league.client import Client, read_client_values

EASTERN = ZoneInfo("America/New_York")
LOCK = datetime(2026, 11, 24, 0, 0, tzinfo=EASTERN)
CLIENTS = Path(__file__).resolve().parents[3] / "clients"
NEXT_TABLE = '[seasons.2027]\nprovider = "sleeper"\nleague_id = "2"\n\n[seasons.2026]'


def test_a_client_with_no_lock_is_never_closed():
    assert not trades_closed(None, datetime(2026, 11, 24, 12, 0, tzinfo=EASTERN))
    assert not trades_closed(None, datetime(2027, 6, 1, 12, 0, tzinfo=EASTERN))


def test_it_is_open_one_second_before_the_lock_and_closed_at_it():
    assert not trades_closed(LOCK, datetime(2026, 11, 23, 23, 59, 59, tzinfo=EASTERN))
    assert trades_closed(LOCK, LOCK)
    assert trades_closed(LOCK, datetime(2026, 11, 24, 0, 0, 1, tzinfo=EASTERN))


def test_the_lock_and_deadline_week_of_the_real_clients_come_from_their_season_table():
    norcal = read_client_values(CLIENTS / "norcal", VALUE_MODELS).seasons[2026]
    cpc = read_client_values(CLIENTS / "cpc", VALUE_MODELS).seasons[2026]
    assert norcal.lock == datetime(2026, 12, 15, 0, 0, tzinfo=EASTERN)
    assert not norcal.deadline_week
    assert cpc.lock == LOCK
    assert cpc.deadline_week


def _cpc_with_2027(tmp_path: Path, published: list[int]) -> Client:
    """CPC with a table of 2027 that has no Lock, and one published week in each season of `published`."""
    folder = tmp_path / "cpc"
    folder.mkdir()
    toml = (CLIENTS / "cpc" / "client.toml").read_text(encoding="utf-8").replace("[seasons.2026]", NEXT_TABLE)
    (folder / "client.toml").write_text(toml, encoding="utf-8")
    for season in published:
        page = folder / "published" / str(season) / "week-01" / "page.json"
        page.parent.mkdir(parents=True)
        page.write_text("{}", encoding="utf-8")
    return Client(slug="cpc", folder=folder, nfl_dir=CLIENT.nfl_dir, values=read_client_values(folder, VALUE_MODELS),
                  settings=CLIENT.settings)


def test_a_current_season_with_no_lock_is_open_after_the_2026_lock(tmp_path, monkeypatch):
    monkeypatch.setattr(closed, "wall_clock", lambda: datetime(2027, 9, 15, 12, 0, tzinfo=EASTERN))
    client = _cpc_with_2027(tmp_path, [2026, 2027])
    assert client.lock is None
    assert not client_closed(client)


def test_the_2026_lock_still_closes_2026_while_2026_is_the_current_season(tmp_path, monkeypatch):
    monkeypatch.setattr(closed, "wall_clock", lambda: datetime(2027, 9, 15, 12, 0, tzinfo=EASTERN))
    client = _cpc_with_2027(tmp_path, [2026])
    assert client.lock == LOCK
    assert client_closed(client)
