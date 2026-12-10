"""
Tests for the fair cache of decision 19: the fair state names no asker, a press reads the answers that another press or
the warm-up stored, a moved player gives new keys only for his offers, and the warm-up waits while a press is live.
"""
import logging
import shutil
import threading
import time
import zlib
from contextlib import ExitStack
from pathlib import Path

import pytest
from cpc import cpc_client
from fakes import FakeJev

from analyzer.fair_cache import FairCache, fair_key
from analyzer.finder_search import fair_requests, offer_id, search, value_offers, warm_fair
from analyzer.jev_waves import WAVE_SECONDS, JevWaves, Pacer
from league.chart import match_chart
from league.models import ChartRead, week_lines
from league.parse import parse_week
from league.provider.sleeper import load_raw
from league.slow_sources import load_slow_sources
from league.snapshot import load_snapshot

CLIENT = cpc_client()
TEAM_A, TEAM_B = 4, 12


def _snapshot(raw_dir, history_root, chart, nflverse_dir, tmp: Path):
    # The week 6 chart holds too few values for the Value screen, so the tests read the week 9 trade values.
    cache = tmp / "nflverse"
    shutil.copytree(nflverse_dir, cache)
    slow = load_slow_sources(cache, 2026, 6, history_root)
    return load_snapshot(raw_dir, history_root, chart, slow, client=CLIENT)


@pytest.fixture
def snap(fixture_raw_dir, fixture_history_root, chart_week9, fixture_nflverse_dir, tmp_path):
    return _snapshot(fixture_raw_dir, fixture_history_root, chart_week9, fixture_nflverse_dir, tmp_path)


class _Clock:
    """A test clock for the pacer of the shared warm-up. The autouse pacer_clock fixture has function scope, so it does
    not reach a fixture of module scope, and the real clock would wait about one second per request."""

    def __init__(self) -> None:
        self.now = 0.0

    def __call__(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.now += seconds


@pytest.fixture(scope="module")
def warm(tmp_path_factory):
    """One warm-up of every team pair into a cache folder, with each answer 0.7, as (folder, keys, asked). A warm-up of
    66 pairs costs seconds, so the tests share this one and each test loads its own copy of the folder."""
    tests = Path(__file__).parent
    raw_dir, history_root = tests / "fixtures" / "2026" / "week-06" / "raw", tests / "fixtures" / "2026" / "history"
    chart = match_chart(ChartRead.model_validate_json((tests / "fixtures" / "charts" / "read-week-09.json").read_text(
        encoding="utf-8")), week_lines(parse_week(load_raw(raw_dir))))
    snapshot = _snapshot(raw_dir, history_root, chart, tests / "fixtures" / "nflverse", tmp_path_factory.mktemp("snap"))
    folder = tmp_path_factory.mktemp("warm") / "fair"
    clock = _Clock()
    keys, asked = warm_fair(snapshot, FairCache(folder), JevWaves(FakeJev(yes=0.7), pacer=Pacer(clock=clock,
                                                                                               sleep=clock.sleep)))
    return folder, keys, asked


def _warm_copy(warm, tmp_path) -> FairCache:
    """A cache loaded from a copy of the shared warm folder, so a test that changes it leaves the other tests alone."""
    folder = tmp_path / "fair"
    shutil.copytree(warm[0], folder)
    return FairCache(folder)


def test_the_fair_state_names_no_asker_so_a_press_of_either_team_sends_the_same_state(snap):
    # A real Jev run on 2026-11-20 moved the mean of the two side orders by 0.047 on average when the labels `asker`
    # and `partner` swapped, against 0.018 between two runs of the same request. So the fair state names no asker.
    offers = value_offers(TEAM_A, TEAM_B, snap)[:20]
    # The same offers as a press of team B builds them: the side of team B first.
    flipped = [trade.model_copy(update={"asker": TEAM_B, "sides": list(reversed(trade.sides))}) for trade in offers]
    for order, other in (("asker", "partner"), ("partner", "asker")):
        [from_a] = fair_requests(snap, TEAM_A, TEAM_B, offers, order)
        [from_b] = fair_requests(snap, TEAM_B, TEAM_A, flipped, other)
        assert from_a.state == from_b.state
        assert from_a.questions == from_b.questions
        assert from_a.state["teams"] == [snap.teams[TEAM_A].name, snap.teams[TEAM_B].name]


def test_the_fair_state_holds_only_the_team_names_and_the_players_chart_values_and_sums_of_each_side(snap):
    # The key holds only the chart week and the players of each side, so the state holds no lineup (decision 19).
    offers = value_offers(TEAM_A, TEAM_B, snap)[:20]
    [request] = fair_requests(snap, TEAM_A, TEAM_B, offers, "asker")
    assert set(request.state) == {"teams", "offers"}
    for line in request.state["offers"].values():
        assert set(line) == {"sides"}
        for side in line["sides"]:
            assert set(side) == {"team", "gives", "chart_sum"}
            assert all(set(player) == {"name", "chart_value"} for player in side["gives"])


def test_an_injury_and_a_roster_move_outside_the_offers_leave_the_fair_request_the_same(snap):
    offers = value_offers(TEAM_A, TEAM_B, snap)[:20]
    in_offers = {pid for trade in offers for side in trade.sides for pid in side.player_ids}
    benched = next(pid for pid in snap.rosters[TEAM_A] if pid not in in_offers)
    added = next(pid for rid, roster in snap.rosters.items() if rid not in (TEAM_A, TEAM_B) for pid in roster)
    players = {**snap.players, benched: snap.players[benched].model_copy(update={"injury_status": "Out"})}
    rosters = {rid: list(roster) for rid, roster in snap.rosters.items()}
    rosters[TEAM_B].append(added)
    changed = snap.model_copy(update={"players": players, "rosters": rosters})
    for order in ("asker", "partner"):
        assert fair_requests(changed, TEAM_A, TEAM_B, offers, order) == fair_requests(snap, TEAM_A, TEAM_B, offers,
                                                                                     order)


def _fair_questions(jev) -> int:
    """The count of fair questions that the Jev got: each fair request lists the sides of its offers."""
    return sum(len(r.questions) for r in jev.requests
               if any("sides" in line for line in r.state.get("offers", {}).values()))


def _by_words(key, question, state):
    """A fair answer from the words of the question, so each side order of each offer gets its own answer, and the same
    words get the same answer. Each answer is above NO_AT. Each other question gets a clear yes."""
    if not key.endswith("|fair"):
        return 0.9
    return 0.4 + zlib.crc32(question.instructions.split(": ", 1)[1].encode()) % 50 / 100


def _flipped(oid: str) -> str:
    """The id of the same offer from a press of the other team: the side of that team first."""
    return "-".join(reversed(oid.split("-")))


def test_a_press_of_team_b_reads_the_answers_that_a_press_of_team_a_stored(snap):
    cache = FairCache()
    found_a = search(TEAM_A, TEAM_B, snap, FakeJev(answer=_by_words), fair_cache=cache)
    # A second Jev that says no to each fair question, so an answer asked again would show.
    later = FakeJev(answer=lambda key, question, state: 0.05 if key.endswith("|fair") else 0.9)
    found_b = search(TEAM_B, TEAM_A, snap, later, fair_cache=cache)
    assert found_a.offers and _fair_questions(later) == 0
    assert {_flipped(offer_id(trade)) for trade in found_a.offers} == {offer_id(trade) for trade in found_b.offers}
    assert len(set(found_a.fair_means.values())) > 10
    assert {_flipped(oid): mean for oid, mean in found_a.fair_means.items()} == found_b.fair_means


def test_a_press_drops_the_answers_of_its_client_from_an_old_chart_week_and_keeps_those_of_another_client(snap):
    # A client that the worker never warms, such as norcal, gets each answer from a press, so a press keeps the cache
    # small too.
    cache = FairCache()
    other = ("norcal", snap.season, snap.as_of.chart_week, ("1",), ("2",))
    cache.put(other, 0.5)
    search(TEAM_A, TEAM_B, snap, FakeJev(), fair_cache=cache)
    old_week = len(cache) - 1
    assert old_week > 0
    next_week = snap.model_copy(update={"as_of": snap.as_of.model_copy(update={"chart_week": 10})})
    search(TEAM_A, TEAM_B, next_week, FakeJev(), fair_cache=cache)
    assert len(cache) == old_week + 1
    assert other in cache


def _asked_offers(jev) -> list[list[str]]:
    """The player names of each offer that a fair question of the Jev asked about."""
    return [[player["name"] for side in line["sides"] for player in side["gives"]]
            for r in jev.requests for line in r.state.get("offers", {}).values() if "sides" in line]


def test_the_warm_up_asks_each_fair_question_of_every_team_pair_once(snap, warm, tmp_path):
    _, keys, asked = warm
    # 12 teams make 66 pairs, and each offer has two side orders.
    pairs = [(a, b) for a in sorted(snap.rosters) for b in sorted(snap.rosters) if a < b]
    assert len(pairs) == 66
    assert keys == 2 * sum(len(value_offers(a, b, snap)) for a, b in pairs) > 1000
    assert asked == keys == len(_warm_copy(warm, tmp_path))


def test_a_new_chart_week_gives_new_keys_and_the_answers_of_the_old_week_leave_the_cache(snap, warm, tmp_path):
    _, keys, _ = warm
    cache = _warm_copy(warm, tmp_path)
    next_week = snap.model_copy(update={"as_of": snap.as_of.model_copy(update={"chart_week": 10})})
    assert warm_fair(next_week, cache, JevWaves(FakeJev())) == (keys, keys) and len(cache) == keys


def test_a_press_with_a_trade_block_after_the_warm_up_asks_no_fair_question(snap, warm, tmp_path):
    cache = _warm_copy(warm, tmp_path)
    # Each block offer is a Value offer that the warm-up already holds, so the Fair cache key of each is the same.
    block = [max(pid for pid in snap.rosters[TEAM_A] if pid in snap.chart.values and any(
        pid in trade.sides[0].player_ids for trade in value_offers(TEAM_A, TEAM_B, snap)))]
    later = FakeJev()
    found = search(TEAM_A, None, snap, later, fair_cache=cache, trade_block=block)
    assert found.offers and all(block[0] in trade.sides[0].player_ids for trade in found.offers)
    assert _fair_questions(later) == 0
    print(f"{len(found.offers)} block offers, 0 new fair asks")


def test_a_moved_player_gives_new_keys_only_for_the_offers_that_hold_him(snap, warm, tmp_path):
    cache = _warm_copy(warm, tmp_path)
    # A wide receiver of team A with a chart value moves to team B. A wide receiver is never a handcuff, so the move
    # changes no other offer.
    moved = next(pid for pid in snap.rosters[TEAM_A]
                 if snap.players[pid].position == "WR" and snap.chart.values.get(pid, 0) >= 5)
    rosters = {rid: list(roster) for rid, roster in snap.rosters.items()}
    rosters[TEAM_A].remove(moved)
    rosters[TEAM_B].append(moved)
    jev = FakeJev()
    _, asked = warm_fair(snap.model_copy(update={"rosters": rosters}), cache, JevWaves(jev))
    name = snap.players[moved].name
    offers = _asked_offers(jev)
    assert asked == len(offers) > 0
    assert all(name in players for players in offers)


def test_the_warm_up_sends_no_request_while_a_press_is_live(snap):
    now = [0.0]
    jev = FakeJev()
    press = ExitStack()
    # The count of requests sent at each sleep of the warm-up, with the time of the clock.
    seen: list[tuple[float, int]] = []

    def sleep(seconds):
        seen.append((now[0], len(jev.requests)))
        now[0] += seconds
        # The press ends after the warm-up waits three times.
        if len(seen) == 3:
            press.close()

    pacer = Pacer(clock=lambda: now[0], sleep=sleep)
    press.enter_context(pacer.press())
    keys, asked = warm_fair(snap, FairCache(), JevWaves(jev, pacer=pacer, background=True))
    assert seen[:3] == [(0.0, 0), (1.0, 0), (2.0, 0)]
    assert asked == keys and len(jev.requests) > 0


def test_a_background_wave_waits_while_a_search_asks_jev(snap):
    # The background wave starts while the search asks Jev. It waits one second at a time until the search ends.
    waits: list[float] = []
    went = threading.Event()

    def sleep(seconds):
        waits.append(seconds)
        time.sleep(0.005)

    pacer = Pacer(sleep=sleep)

    def background():
        pacer.reserve(1, 1, background=True)
        went.set()

    started: list[threading.Thread] = []

    def answer(key, question, state):
        if not started:
            started.append(threading.Thread(target=background))
            started[0].start()
        return 0.9

    jev = FakeJev(answer=answer)
    search(TEAM_A, TEAM_B, snap, jev, waves=JevWaves(jev, pacer=pacer))
    started[0].join(timeout=5)
    assert went.is_set()
    assert WAVE_SECONDS in waits


def test_the_cache_saves_the_answers_of_a_client_to_its_file_and_a_new_cache_loads_them(snap, warm, tmp_path):
    folder, keys, asked = warm
    assert asked == keys > 1000
    assert (folder / "cpc.json").is_file()
    # A new process reads the file, so its warm-up asks nothing.
    reloaded = _warm_copy(warm, tmp_path)
    assert len(reloaded) == keys and reloaded.loaded("cpc") == keys
    again = FakeJev()
    assert warm_fair(snap, reloaded, JevWaves(again)) == (keys, 0) and again.requests == []
    key = fair_key(snap, value_offers(TEAM_A, TEAM_B, snap)[0], "asker")
    assert reloaded.get(key) == pytest.approx(0.7)


@pytest.mark.parametrize("content", [None, "", "{not json", '{"answers": "no"}', '[[1, 2]]'])
def test_a_missing_empty_or_broken_file_starts_the_cache_empty(tmp_path, caplog, content):
    folder = tmp_path / "fair"
    folder.mkdir()
    if content is not None:
        (folder / "cpc.json").write_text(content)
    with caplog.at_level(logging.INFO, logger="analyzer.fair_cache"):
        cache = FairCache(folder)
    assert len(cache) == 0 and cache.loaded("cpc") == 0
    # A broken file is no error, and a later save replaces it.
    key = ("cpc", 2026, 9, ("1",), ("2",))
    cache.put(key, 0.25)
    cache.save("cpc")
    assert FairCache(folder).get(key) == 0.25


def test_a_warm_up_after_a_load_asks_only_the_keys_the_file_did_not_hold(snap, warm, tmp_path):
    folder = tmp_path / "fair"
    shutil.copytree(warm[0], folder)
    # A moved player gives new keys only for his offers, so the loaded cache asks only those.
    moved = next(pid for pid in snap.rosters[TEAM_A]
                 if snap.players[pid].position == "WR" and snap.chart.values.get(pid, 0) >= 5)
    rosters = {rid: list(roster) for rid, roster in snap.rosters.items()}
    rosters[TEAM_A].remove(moved)
    rosters[TEAM_B].append(moved)
    jev = FakeJev()
    reloaded = FairCache(folder)
    _, asked = warm_fair(snap.model_copy(update={"rosters": rosters}), reloaded, JevWaves(jev))
    assert asked == len(_asked_offers(jev)) > 0
    assert all(snap.players[moved].name in players for players in _asked_offers(jev))
    # The press saved its new answers, so the next start holds them too.
    assert len(FairCache(folder)) == len(reloaded)


def test_a_save_drops_the_old_weeks_of_the_client_from_the_file_and_keeps_another_client(tmp_path):
    folder = tmp_path / "fair"
    cache = FairCache(folder)
    old, new = ("cpc", 2026, 8, ("1",), ("2",)), ("cpc", 2026, 9, ("1",), ("3",))
    other = ("norcal", 2026, 8, ("1",), ("2",))
    for key in (old, new, other):
        cache.put(key, 0.5)
    cache.save("norcal")
    cache.keep_week("cpc", 2026, 9)
    cache.save("cpc")
    reloaded = FairCache(folder)
    assert old not in reloaded and new in reloaded and other in reloaded


def test_a_failed_write_leaves_the_old_file_whole_and_no_partial_file(tmp_path, monkeypatch):
    folder = tmp_path / "fair"
    cache = FairCache(folder)
    first, second = ("cpc", 2026, 9, ("1",), ("2",)), ("cpc", 2026, 9, ("3",), ("4",))
    cache.put(first, 0.5)
    cache.save("cpc")
    cache.put(second, 0.6)
    # A crash after the temp file is full and before the rename.
    def crash(*args, **kwargs):
        raise OSError("disk crash")
    monkeypatch.setattr("os.replace", crash)
    cache.save("cpc")
    monkeypatch.undo()
    assert [path.name for path in folder.iterdir()] == ["cpc.json"]
    assert len(FairCache(folder)) == 1 and FairCache(folder).get(first) == 0.5
    cache.save("cpc")
    assert len(FairCache(folder)) == 2
