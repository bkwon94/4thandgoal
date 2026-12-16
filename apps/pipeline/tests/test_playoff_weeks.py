"""
Tests of the playoff weeks on the saved weeks 14 to 17 of the finished CPC season 2025, trimmed to the players of the
rosters. A playoff week takes its games from both brackets, and no playoff score changes a record or a season file.
"""
import difflib
import hashlib
import json
import re
import shutil
import time
import tomllib
from pathlib import Path

import playoffs
import pytest
from conftest import build_bundle
from cpc import ROOT, cpc_client
from fakes import no_news

from facts.writer import template_blurb
from league.bracket import Brackets, bracket_rounds
from league.client import Client
from league.history import load_saved_weeks
from league.models import BracketMatch, History, Week
from league.parse import parse_week
from league.paths import build_dir, history_root, raw_dir
from league.provider.raw import RawLeague
from league.provider.sleeper import fetch_live_raw, fetch_losers_bracket, league_settings, load_raw
from league.standings_table import season_records, standings_order
from week.page import build_context
from week.sheet.assemble import read_bundle

FIXTURE = Path(__file__).parent / "fixtures" / "playoffs-2025"
SEASON = 2025
# The final places of CPC 2025 on Sleeper, from 1st to 12th.
FINAL_PLACES = [
    "Tet2 Holiday", "Pukachu", "To Infinity and Bijan", "Mr. Steinfeld & Sons", "TOP HEAVY", "Lil Fridge",
    "Woody's World", "Super Lamario Bros", "Worst Chase Scenario", "Lieutenant Dan's Legs", "Hooked on BoNix",
    "toot toot",
]
# The rosters with a bye in round 1 of each bracket: Pukachu, To Infinity and Bijan, toot toot, and Hooked on BoNix.
WEEK_15_BYES = {1, 2, 3, 7}
# The toilet bowl teams of round 1.
WEEK_15_TOILET_BOWL = {5, 6, 9, 11}


def _client(at: Path) -> Client:
    shutil.copytree(FIXTURE, at / "data" / str(SEASON))
    league = RawLeague.model_validate_json((FIXTURE / "league.json").read_text(encoding="utf-8"))
    return cpc_client(at=at, **dict(league_settings(league)))


@pytest.fixture(scope="module")
def client(tmp_path_factory) -> Client:
    return _client(tmp_path_factory.mktemp("playoffs-2025"))


def _week(client: Client, week: int) -> tuple[Week, History]:
    raw = load_raw(raw_dir(client.folder, SEASON, week))
    parsed = parse_week(raw, week=week, team_count=client.settings.team_count, points_key=client.settings.points_key)
    weeks = load_saved_weeks(history_root(client.folder, SEASON), week, client.settings.points_key)
    return parsed, History(week=week, weeks=weeks)


def _bundle(client: Client, week: int):
    parsed, history = _week(client, week)
    return build_bundle(parsed, news=no_news, history=history, client=client)


def _sleeper_places(slots: list[BracketMatch], winners: bool, teams: int) -> dict[int, int]:
    """The final places from the result that Sleeper set on each place game."""
    out = {}
    for s in slots:
        if s.place is None or s.goes_on is None:
            continue
        other = s.t2 if s.goes_on == s.t1 else s.t1
        if winners:
            out[s.goes_on], out[other] = s.place, s.place + 1
        else:
            out[s.goes_on], out[other] = teams + 1 - s.place, teams - s.place
    return out


def test_the_final_places_of_cpc_2025_from_the_scores_only_match_the_places_of_sleeper(client, capsys):
    week, history = _week(client, 17)
    settings = client.settings
    records = season_records(history, settings.last_regular_week, median_game=settings.median_game)
    seeds = {rid: i + 1 for i, rid in enumerate(standings_order(records))}
    scores = {n: history.weeks[n].scores for n in range(settings.last_regular_week + 1, 18)}
    brackets = Brackets(**{
        kind: bracket_rounds([s.model_copy(update={"goes_on": None}) for s in slots], kind, seeds=seeds,
                             scores=scores, first_week=settings.last_regular_week + 1, reseed=settings.reseed)
        for kind, slots in (("winners", week.winners_bracket), ("losers", week.losers_bracket))
    })
    mine = brackets.places(settings.team_count)
    sleeper = {**_sleeper_places(week.winners_bracket, True, settings.team_count),
               **_sleeper_places(week.losers_bracket, False, settings.team_count)}
    name = {rid: team.name for rid, team in week.teams.items()}
    by_place = [(place, next(name[r] for r, p in mine.items() if p == place),
                 next(name[r] for r, p in sleeper.items() if p == place)) for place in range(1, 13)]
    with capsys.disabled():
        print(f"\n{'place':<6}{'from the scores only':<26}from the Sleeper results")
        for place, ours, theirs in by_place:
            print(f"{place:<6}{ours:<26}{theirs}")
    assert all(g.source == "scores" for kind in ("winners", "losers") for r in getattr(brackets, kind) for g in r.games)
    assert [ours for _, ours, _ in by_place] == FINAL_PLACES
    assert [theirs for _, _, theirs in by_place] == FINAL_PLACES


def test_week_15_takes_its_games_from_both_brackets(client):
    bundle = _bundle(client, 15)
    games = {m.matchup_id: tuple(sorted((m.a.roster_id, m.b.roster_id))) for m in _week_games(client, 15)}
    assert games == {1: (4, 10), 2: (8, 12), 101: (5, 9), 102: (6, 11)}
    assert [f.matchup_id for f in bundle.data.matchups] == [1, 2, 101, 102]


def _week_games(client: Client, week: int):
    from week.sheet.base import Context

    parsed, history = _week(client, week)
    return Context(parsed, no_news, history, client=client).week.matchups


def test_a_team_with_a_bye_is_in_no_award_no_leader_list_and_no_season_line(client):
    bundle = _bundle(client, 15)
    data = bundle.data
    assert WEEK_15_BYES.isdisjoint({a.roster_id for a in data.awards})
    assert WEEK_15_BYES.isdisjoint({lead.roster_id for lead in data.leaders})
    assert WEEK_15_BYES.isdisjoint({h.roster_id for h in data.history})
    assert not [fid for fid in bundle.sheet.facts for rid in WEEK_15_BYES if fid.startswith(f"H.{rid}.")]


def test_a_streak_stops_at_a_toilet_bowl_game_and_at_a_bye(client):
    week_15 = {h.roster_id: h.streak for h in _bundle(client, 15).data.history}
    assert {rid: week_15[rid] for rid in WEEK_15_TOILET_BOWL} == dict.fromkeys(WEEK_15_TOILET_BOWL, 0)
    week_16 = {h.roster_id: h.streak for h in _bundle(client, 16).data.history}
    # Pukachu won its semifinal after its bye, and To Infinity and Bijan lost its semifinal after its bye.
    assert (week_16[1], week_16[2]) == (1, -1)
    assert (week_16[3], week_16[7]) == (0, 0)


def test_the_season_average_of_a_playoff_week_is_the_average_of_the_regular_season(client):
    regular = {h.roster_id: h.average for h in _bundle(client, 14).data.history}
    playoff = {h.roster_id: (h.average, h.trend) for h in _bundle(client, 16).data.history}
    assert {rid: average for rid, (average, _) in playoff.items()} == {rid: regular[rid] for rid in playoff}
    assert {trend for _, trend in playoff.values()} == {None}


@pytest.mark.live
@pytest.mark.parametrize("slug", ["cpc", "norcal"])
def test_the_week_15_games_of_2026_come_from_the_live_brackets(slug, tmp_path, capsys):
    values = tomllib.loads((ROOT / "clients" / slug / "client.toml").read_text(encoding="utf-8"))
    league_id = values["seasons"]["2026"]["league_id"]
    raw, _ = fetch_live_raw(league_id, tmp_path / "players.json")
    raw = raw.model_copy(update={"losers_bracket": fetch_losers_bracket(league_id)})
    week = parse_week(raw, week=15)
    settings = league_settings(raw.league)
    records = {r.roster_id: (-r.settings.wins, -(r.settings.fpts + r.settings.fpts_decimal / 100)) for r in raw.rosters}
    seeds = {rid: i + 1 for i, rid in enumerate(sorted(records, key=records.__getitem__))}
    brackets = Brackets(**{
        kind: bracket_rounds(slots, kind, seeds=seeds, scores={}, first_week=settings.last_regular_week + 1,
                             reseed=settings.reseed)
        for kind, slots in (("winners", week.winners_bracket), ("losers", week.losers_bracket))
    })
    games = [(g.kind, g.t1, g.t2) for g in brackets.games(15)]
    byes = [(r.kind, r.byes) for r in brackets.rounds(15)]
    with capsys.disabled():
        print(f"\n{slug} 2026 week 15, by roster id, from the live brackets:")
        for kind, a, b in games:
            print(f"  game of the {kind} bracket: {a} v {b}")
        for kind, teams in byes:
            print(f"  byes of the {kind} bracket: {', '.join(map(str, teams))}")
    assert len(games) == 4
    assert all(a is not None and b is not None for _, a, b in games)
    assert sum(len(teams) for _, teams in byes) == 4


def _none(rows: list[dict]) -> list[dict]:
    return [{**row, "matchup_id": None} for row in rows]


def _wrong_pairs(rows: list[dict]) -> list[dict]:
    """Every roster in a pair, by roster id, as live Sleeper gives a playoff week before it corrects the pairs."""
    return [{**row, "matchup_id": (row["roster_id"] + 1) // 2} for row in rows]


def _half_corrected(rows: list[dict]) -> list[dict]:
    """A group of 1 row, a group of 3 rows, and pairs for the rest."""
    groups = {1: 1, 2: 2, 3: 2, 4: 2}
    return [{**row, "matchup_id": groups.get(row["roster_id"], 3 + row["roster_id"] // 2)} for row in rows]


def _facts(client: Client, week: int) -> dict[str, str]:
    return {fid: f.text for fid, f in _bundle(client, week).sheet.facts.items()}


@pytest.mark.parametrize("rows_of", [_none, _wrong_pairs, _half_corrected], ids=lambda f: f.__name__.strip("_"))
def test_the_matchup_id_of_a_playoff_week_changes_no_fact(client, rows_of, tmp_path):
    changed = _client(tmp_path)
    week_15 = [raw_dir(changed.folder, SEASON, 15) / "matchups.json",
               history_root(changed.folder, SEASON) / "week-15" / "matchups.json"]
    week_16 = [raw_dir(changed.folder, SEASON, 16) / "matchups.json",
               history_root(changed.folder, SEASON) / "week-16" / "matchups.json"]
    for path in week_15 + week_16:
        path.write_text(json.dumps(rows_of(json.loads(path.read_text(encoding="utf-8")))), encoding="utf-8")
    assert _facts(changed, 15) == _facts(client, 15)
    assert _facts(changed, 16) == _facts(client, 16)


def _sha1(path: Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()


def test_playoff_weeks_leave_the_records_and_the_season_files_alone(tmp_path, capsys):
    from cornerstone.pipeline import _write_season_files, _write_week_sim_or_warn

    client = _client(tmp_path)
    season_dir = build_dir(client.folder) / str(SEASON)
    wins, sha = {}, {}
    for week in range(14, 18):
        bundle = _bundle(client, week)
        raw_path = raw_dir(client.folder, SEASON, week)
        _write_season_files(client, SEASON, week, raw_path, load_raw(raw_path), bundle, {})
        _write_week_sim_or_warn(SEASON, week, {rid: t.name for rid, t in bundle.data.teams.items()}, client, 10)
        wins[week] = sum(s.wins for s in bundle.data.table)
        if week in (14, 17):
            sha[week] = {name: _sha1(season_dir / name) for name in ("rankings.json", "managers.json")}
    with capsys.disabled():
        print()
        for week, total in wins.items():
            print(f"week {week}: the sum of all wins is {total}")
        for week, files in sha.items():
            for name, digest in files.items():
                print(f"after week {week}: SHA-1 of {name} is {digest}")
    assert wins == dict.fromkeys(range(14, 18), 84)
    assert sha[14] == sha[17]
    assert [p.name for p in season_dir.glob("week-*/sim.json")] == ["sim.json"]
    assert (season_dir / "week-14" / "sim.json").exists()


@pytest.fixture(scope="module")
def built(tmp_path_factory) -> Client:
    """Weeks 14 to 17 of the fixture, built by the weekly build with the values of clients/cpc/client.toml."""
    folder = tmp_path_factory.mktemp("built")
    client = playoffs.fixture_client(folder, folder / "nfl", ROOT / "clients" / "cpc")
    playoffs.build_weeks(client, 17)
    return client


@pytest.mark.parametrize("week", playoffs.PLAYOFF_WEEKS)
@pytest.mark.parametrize("name", playoffs.GOLDEN_FILES)
def test_each_playoff_week_matches_its_golden_file(built, week, name):
    golden = playoffs.GOLDEN_DIR / f"week-{week}" / name
    assert golden.exists(), f"{golden} is missing. Run make golden."
    got = playoffs.golden_files(built, week)[name].read_bytes()
    if got != golden.read_bytes():
        diff = difflib.unified_diff(golden.read_text(encoding="utf-8").splitlines(keepends=True),
                                    got.decode("utf-8").splitlines(keepends=True), f"golden/{name}", f"built/{name}", n=2)
        pytest.fail(f"week {week} {name} differs from the golden copy:\n" + "".join(list(diff)[:60]))


def _page(client: Client, week: int) -> dict:
    return json.loads(playoffs.golden_files(client, week)["page.json"].read_text(encoding="utf-8"))


def _built_facts(client: Client, week: int) -> dict[str, str]:
    bundle = read_bundle(playoffs.golden_files(client, week)["facts.json"])
    return {fid: f.text for fid, f in bundle.sheet.facts.items()}


def test_the_week_15_page_holds_both_brackets_with_the_byes(built):
    page = _page(built, 15)
    rounds = {kind: next(r for r in page["bracket"][kind] if r["week"] == 15) for kind in ("winners", "losers")}
    games = {kind: {(g["a"]["team"]["name"], g["a"]["score"], g["b"]["team"]["name"], g["b"]["score"],
                     page["teams"][str(g["goes_on"])]["name"]) for g in r["games"]} for kind, r in rounds.items()}
    assert (page["edition"], page["pick"], page["summary"]) == ("playoff", None, "Week 15 · Playoffs, round 1")
    assert games["winners"] == {("Mr. Steinfeld & Sons", 98.12, "TOP HEAVY", 69.26, "Mr. Steinfeld & Sons"),
                                ("Lil Fridge", 80.8, "Tet2 Holiday", 115.8, "Tet2 Holiday")}
    assert games["losers"] == {("Woody's World", 158.9, "Lieutenant Dan's Legs", 137.92, "Lieutenant Dan's Legs"),
                               ("Super Lamario Bros", 142.8, "Worst Chase Scenario", 101.4, "Worst Chase Scenario")}
    assert [b["team"]["name"] for kind in ("winners", "losers") for b in rounds[kind]["byes"]] == [
        "Pukachu", "To Infinity and Bijan", "toot toot", "Hooked on BoNix"]
    assert len(page["table"]) == 12


def test_the_fee_rule_shows_in_each_playoff_week(built):
    rule = "The two teams of the toilet bowl final pay a fee: last place pays $50, and 11th place pays $25."
    assert [_built_facts(built, week)["FEE.rule"] for week in playoffs.PLAYOFF_WEEKS] == [rule] * 3


def test_the_fees_are_set_after_week_16_and_final_after_week_17(built):
    def fees(week: int) -> dict[str, str]:
        return {fid: text for fid, text in _built_facts(built, week).items() if fid.startswith("FEE.") and fid != "FEE.rule"}

    assert fees(15) == {}
    assert fees(16) == {"FEE.3": "toot toot plays in the toilet bowl final and owes at least $25.",
                        "FEE.7": "Hooked on BoNix plays in the toilet bowl final and owes at least $25."}
    assert fees(17) == {"FEE.3": "toot toot finishes last, in 12th place, and pays $50.",
                        "FEE.7": "Hooked on BoNix finishes 11th and pays $25."}
    assert [(p["place"], p["team"]["name"], p["fee"]) for p in _page(built, 17)["places"]][-2:] == [
        (11, "Hooked on BoNix", 25), (12, "toot toot", 50)]


def test_no_fact_of_a_playoff_week_names_a_median_playoff_odds_or_a_matchup_of_the_week(built):
    for week in playoffs.PLAYOFF_WEEKS:
        facts = _built_facts(built, week)
        assert not [fid for fid in facts if fid.startswith(("MED.", "ODDS.", "PICK", "PR.", "SOS.", "SW."))]
        words = ("median", "odds", "matchup of the week", "top of the table", "rival", "revenge")
        assert not [(fid, word) for fid, text in facts.items() for word in words if word in text.lower()]


def test_no_toilet_bowl_fact_calls_the_higher_score_a_win(built):
    for week in playoffs.PLAYOFF_WEEKS:
        page, facts = _page(built, week), _built_facts(built, week)
        toilet = {g["id"] for r in page["bracket"]["losers"] if r["week"] == week for g in r["games"]}
        texts = [text for fid, text in facts.items() for gid in toilet if fid.startswith(f"M{gid}.")]
        assert texts
        assert not [text for text in texts if " beat " in text or " won" in text or " win" in text]


def test_topics_holds_each_of_the_12_teams_in_each_playoff_week(built):
    for week in playoffs.PLAYOFF_WEEKS:
        topics = json.loads((build_dir(built.folder) / str(SEASON) / f"week-{week}" / "topics.json").read_text())
        assert sorted(topics["teams"], key=int) == [str(rid) for rid in range(1, 13)]
        assert all(topics["teams"].values())


def test_week_17_has_the_champion_the_final_places_and_no_next_week(built):
    page = _page(built, 17)
    assert page["next"] == []
    assert [p["team"]["name"] for p in page["places"]] == FINAL_PLACES
    champion = page["champion"]
    assert (champion["team"]["name"], champion["seed"]) == ("Tet2 Holiday", 3)
    assert [(g["opponent"]["name"], g["score"], g["opponent_score"]) for g in champion["road"]] == [
        ("Lil Fridge", 115.8, 80.8), ("To Infinity and Bijan", 124.5, 106.96), ("Pukachu", 143.92, 80.04)]


def _values_without_fees(at: Path) -> Path:
    """A client folder with the client.toml of cpc and no fee keys."""
    text = (ROOT / "clients" / "cpc" / "client.toml").read_text(encoding="utf-8")
    at.mkdir(parents=True, exist_ok=True)
    (at / "client.toml").write_text(re.sub(r"\[values\.week\]\n(?:[a-z_]+ = \d+\n)+", "", text), encoding="utf-8")
    return at


def _fixture_bundle(client: Client, week: int):
    parsed, history = _week(client, week)
    return build_bundle(parsed, news=no_news, history=history, client=client)


@pytest.mark.parametrize("reseed", [False, True], ids=["fixed bracket", "new pairs"])
def test_a_client_with_no_fees_gets_the_three_weeks_with_no_fee_anywhere(tmp_path, reseed):
    client = playoffs.fixture_client(tmp_path, tmp_path / "nfl", _values_without_fees(tmp_path / "values"))
    client = client.model_copy(update={"settings": client.settings.model_copy(update={"reseed": reseed})})
    shutil.copytree(FIXTURE, tmp_path / "data" / str(SEASON))
    for week in playoffs.PLAYOFF_WEEKS:
        bundle = _fixture_bundle(client, week)
        context = build_context(bundle, {}, {}, {})
        assert bundle.data.fees is None and "fees" not in context
        assert not [text for f in bundle.sheet.facts.values() for text in [f.text] if "$" in text or "fee" in text.lower()]


def test_a_tie_in_the_toilet_bowl_waits_for_sleeper(tmp_path):
    client = playoffs.fixture_client(tmp_path, tmp_path / "nfl", ROOT / "clients" / "cpc")
    shutil.copytree(FIXTURE, tmp_path / "data" / str(SEASON))
    # toot toot (3) ties Worst Chase Scenario (11) in game 4 of the toilet bowl, and Sleeper has set no result.
    raw = raw_dir(client.folder, SEASON, 16)
    rows = json.loads((raw / "matchups.json").read_text(encoding="utf-8"))
    (raw / "matchups.json").write_text(json.dumps(
        [{**row, "points": 102.5} if row["roster_id"] == 3 else row for row in rows]), encoding="utf-8")
    slots = json.loads((raw / "losers_bracket.json").read_text(encoding="utf-8"))
    (raw / "losers_bracket.json").write_text(json.dumps(
        [{k: v for k, v in s.items() if k not in ("w", "l")} if s["m"] == 4 else s for s in slots]), encoding="utf-8")
    bundle = _fixture_bundle(client, 16)
    context = build_context(bundle, {c.key: template_blurb(c, bundle.sheet) for c in bundle.sheet.chapters}, {}, {})
    game = next(g for r in context["bracket"]["losers"] for g in r["games"] if g["id"] == 104)
    waits = "toot toot and Worst Chase Scenario tied at 102.5 in round 2 of the toilet bowl. The result waits for Sleeper"
    assert bundle.sheet.facts["M104.result"].text.startswith(waits)
    assert (game["goes_on"], game["source"]) == (None, "waits")
    assert waits in game["recap"]
    assert [o.roster_id for o in bundle.data.fees.owed] == []


def test_the_facts_build_of_a_playoff_week_takes_at_most_twice_the_regular_week(client):
    def best_of_three(week: int) -> float:
        times = []
        for _ in range(3):
            start = time.perf_counter()
            _bundle(client, week)
            times.append(time.perf_counter() - start)
        return min(times)

    regular, playoff = best_of_three(14), best_of_three(15)
    print(f"\nfacts build: week 14 {regular:.3f} s, week 15 {playoff:.3f} s, ratio {playoff / regular:.2f}")
    assert playoff <= 2 * regular


def test_a_dry_build_of_the_playoff_weeks_in_the_shape_of_norcal_ends_with_no_error(tmp_path):
    """The fixture of cpc with the values of norcal: no fees and a fixed bracket. The weekly build of each playoff week
    ends with no error, writes topics.json for each team, and names no fee."""
    client = playoffs.fixture_client(tmp_path, tmp_path / "nfl", ROOT / "clients" / "norcal")
    client = client.model_copy(update={"settings": client.settings.model_copy(update={"reseed": False})})
    pages = playoffs.build_weeks(client, 17)
    for week in playoffs.PLAYOFF_WEEKS:
        page = json.loads(pages[week].read_text(encoding="utf-8"))
        topics = json.loads((pages[week].parent / "topics.json").read_text(encoding="utf-8"))
        assert page["edition"] == "playoff" and "fees" not in page
        assert len(topics["teams"]) == 12
        assert not [fid for fid in _built_facts(client, week) if fid.startswith("FEE.")]
