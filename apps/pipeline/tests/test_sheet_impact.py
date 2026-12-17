"""
Tests for the impact fact `M<n>.impact`: what the week did to each team of one matchup.
They run on the recorded week 6 data and its history, and on the saved weeks 7 and 8.
"""
import re

import pytest
from conftest import SAVED, saved_repo
from cpc import cpc_client
from fakes import no_news

from cornerstone import season_sim
from cornerstone.pipeline import make_bundle
from cornerstone.sheet import build_bundle, read_bundle
from league.history import load_history
from league.parse import parse_week
from league.provider.sleeper import load_raw

CLIENT = cpc_client()


def _impact(raw_dir, history_root, client=CLIENT, history=None):
    """The impact fact text of each matchup of week 6, keyed by matchup id."""
    raw = load_raw(raw_dir)
    h = history if history is not None else load_history(history_root, raw, week=6)
    b = build_bundle(parse_week(raw), news=lambda pid: [], history=h, client=client)
    return {int(fid[1:].split(".")[0]): f.text for fid, f in b.sheet.facts.items() if fid.endswith(".impact")}


def test_the_impact_fact_gives_the_standings_place_before_and_after_for_both_teams(hbundle):
    f = hbundle.sheet.facts
    assert "Return of T Mac rose from 9th to 7th in the standings" in f["M2.impact"].text
    assert "Unsolicited Dak Picks fell from 7th to 10th in the standings" in f["M2.impact"].text
    assert "Lil Fridge stayed 1st in the standings" in f["M1.impact"].text
    assert f["M2.impact"].teams == ["Return of T Mac", "Unsolicited Dak Picks"]


def test_the_impact_fact_gives_the_median_result_and_the_week_record_of_both_teams(hbundle):
    f = hbundle.sheet.facts
    assert "beat the median to go 2-0 this week" in f["M1.impact"].text.split(". ")[1]
    assert "missed the median to go 0-2 this week" in f["M1.impact"].text.split(". ")[0]


def test_a_loser_who_beat_the_median_went_1_1(hbundle):
    text = hbundle.sheet.facts["M4.impact"].text
    bo, lamb = text.split(". ")[:2]
    assert bo.startswith("Bo Girds") and "beat the median to go 1-1 this week" in bo
    assert lamb.startswith("behold the lamb") and "beat the median to go 2-0 this week" in lamb


def test_a_game_that_starts_or_extends_a_streak_of_3_names_it(hbundle):
    f = hbundle.sheet.facts
    assert "Return of T Mac" in f["M2.impact"].text and "has now won 3 straight" in f["M2.impact"].text
    assert "has now lost 3 straight" in f["M2.impact"].text
    assert "London Cooking" in f["M5.impact"].text and "has now won 4 straight" in f["M5.impact"].text


def test_a_streak_under_3_is_left_out(hbundle):
    for mid in (1, 4):
        assert "straight" not in hbundle.sheet.facts[f"M{mid}.impact"].text
        assert "streak" not in hbundle.sheet.facts[f"M{mid}.impact"].text


def test_a_game_that_ends_a_streak_of_3_names_it(fixture_raw_dir, fixture_history_root):
    raw = load_raw(fixture_raw_dir)
    h = load_history(fixture_history_root, raw, week=6)
    w3 = h.weeks[3]
    h = h.model_copy(update={"weeks": {**h.weeks, 3: w3.model_copy(update={"scores": {**w3.scores, 10: 89.0}})}})
    text = _impact(fixture_raw_dir, fixture_history_root, history=h)[4]
    lamb = text.split(". ")[1]
    assert lamb.startswith("behold the lamb") and "ended a 3-game losing streak" in lamb


def test_a_team_that_crossed_the_cut_names_it(fixture_raw_dir, fixture_history_root):
    impact = _impact(fixture_raw_dir, fixture_history_root, client=cpc_client(playoff_spots=4))
    assert "Maye d'force B with U rose from 6th to 4th in the standings, crossed into the playoff spots" in impact[3]
    assert "Brock ‘N’ Roll fell from 4th to 6th in the standings, fell out of the playoff spots" in impact[1]


def test_no_cut_shows_when_the_same_six_teams_hold_the_playoff_spots(hbundle):
    for mid in range(1, 7):
        assert "playoff spots" not in hbundle.sheet.facts[f"M{mid}.impact"].text


def test_a_first_clinch_and_a_first_out_are_named(fixture_raw_dir, fixture_history_root):
    impact = _impact(fixture_raw_dir, fixture_history_root,
                     client=cpc_client(last_regular_week=7))
    assert "Lil Fridge" in impact[1] and "clinched a playoff spot" in impact[1]
    assert "London Cooking" in impact[5] and "clinched a playoff spot" in impact[5]
    pukancun = impact[6].split(". ")[1]
    assert pukancun.startswith("Pukancun on 3") and "is now out of the playoff race" in pukancun


def test_a_clinch_or_an_out_from_an_earlier_week_is_left_out(fixture_raw_dir, fixture_history_root):
    impact = _impact(fixture_raw_dir, fixture_history_root,
                     client=cpc_client(last_regular_week=6))
    for mid in (1, 4, 5):
        assert "clinched" not in impact[mid]
    assert "out of the playoff race" not in impact[6]
    assert "clinched a playoff spot" in impact[3].split(". ")[0]
    assert "is now out of the playoff race" in impact[3].split(". ")[1]


def test_no_clinch_and_no_out_with_eight_weeks_left(hbundle):
    for mid in range(1, 7):
        text = hbundle.sheet.facts[f"M{mid}.impact"].text
        assert "clinched" not in text and "playoff race" not in text


def test_the_matchup_of_the_week_and_each_recap_hold_their_impact_fact_and_no_other_block_does(hbundle):
    chapters = {c.key: c for c in hbundle.sheet.chapters}
    pick = next(fid for fid in chapters["motw"].fact_ids if fid.endswith(".result"))
    assert pick.replace(".result", ".impact") in chapters["motw"].fact_ids
    for mid in range(1, 7):
        impacts = [fid for fid in chapters[f"recap_{mid}"].fact_ids if fid.endswith(".impact")]
        assert impacts == [f"M{mid}.impact"]
    for key in ("next_week", "game_changer"):
        assert not [fid for fid in chapters[key].fact_ids if fid.endswith(".impact")], key


def test_the_impact_fact_never_says_moved_or_rank(hbundle):
    for mid in range(1, 7):
        text = hbundle.sheet.facts[f"M{mid}.impact"].text
        assert "moved" not in text and "rank" not in text and "movement" not in text


def test_a_week_with_no_saved_odds_before_it_has_no_odds_part_and_keeps_the_other_parts(hbundle):
    assert hbundle.odds is not None
    for mid in range(1, 7):
        text = hbundle.sheet.facts[f"M{mid}.impact"].text
        assert "playoff odds" not in text and "%" not in text
        assert "in the standings" in text and "the median to go" in text


@pytest.mark.skipif(not (SAVED / "week-08" / "raw").is_dir(), reason="no saved week 8 data")
def test_the_impact_fact_gives_the_playoff_odds_before_and_after_the_week(week_8):
    text = next(f.text for fid, f in week_8.sheet.facts.items() if fid.endswith(".impact") and "Lil Fridge" in f.text)
    fridge, maye = (s for s in text.split(". ") if s.startswith(("Lil Fridge", "Maye")))
    for sentence, rid, before in ((fridge, 3, 99), (maye, 9, 49)):
        after = week_8.odds.teams[rid].playoff
        assert f"saw its playoff odds go from about {before}% to {after}% this week" in sentence
    assert fridge.index("in the standings") < fridge.index("playoff odds") < fridge.index("the median")


@pytest.mark.skipif(not (SAVED / "week-08" / "raw").is_dir(), reason="no saved week 8 data")
def test_the_odds_after_the_week_match_the_saved_playoff_odds_of_each_team(week_8):
    team = {t.name: rid for rid, t in week_8.data.teams.items()}
    before = read_bundle(SAVED / "week-07" / "facts.json").odds
    impacts = [f for fid, f in week_8.sheet.facts.items() if fid.endswith(".impact")]
    assert len(impacts) == 6
    for f in impacts:
        for sentence in f.text.split(". "):
            name = next(n for n in f.teams if sentence.startswith(n))
            now = week_8.odds.teams[team[name]].playoff
            after = re.search(r"playoff odds go from (?:about )?\d+% to (?:about )?(\d+)% this week", sentence)
            if after is None:
                assert before.teams[team[name]].playoff == now, sentence
                continue
            assert int(after.group(1)) == now, sentence
            assert after.group(1) in f.numbers


@pytest.mark.skipif(not (SAVED / "week-08" / "raw").is_dir(), reason="no saved week 8 data")
def test_the_build_runs_the_odds_engine_once_per_week(tmp_path, monkeypatch):
    runs = []
    engine = season_sim.season_sim

    def counted(*args, **kwargs):
        runs.append(kwargs["week"])
        return engine(*args, **kwargs)

    monkeypatch.setattr(season_sim, "season_sim", counted)
    make_bundle(2026, 8, news=no_news, client=cpc_client(at=saved_repo(tmp_path, 8)))
    assert runs == [8]


def test_a_sure_100_or_0_takes_no_about_and_an_engine_number_does(fixture_raw_dir, fixture_history_root, hbundle):
    teams = dict(hbundle.odds.teams)
    teams[3] = teams[3].model_copy(update={"playoff": 100, "status": "in"})
    teams[1] = teams[1].model_copy(update={"playoff": 0, "status": "out"})
    raw = load_raw(fixture_raw_dir)
    b = build_bundle(parse_week(raw), news=lambda pid: [], history=load_history(fixture_history_root, raw, week=6),
                     odds_before=hbundle.odds.model_copy(update={"teams": teams}), client=CLIENT)
    brock, fridge = b.sheet.facts["M1.impact"].text.split(". ")[:2]
    assert f"saw its playoff odds go from 100% to about {b.odds.teams[3].playoff}% this week" in fridge
    assert f"saw its playoff odds go from 0% to about {b.odds.teams[1].playoff}% this week" in brock


def test_equal_odds_before_and_after_the_week_give_no_odds_part(fixture_raw_dir, fixture_history_root, hbundle):
    raw = load_raw(fixture_raw_dir)
    b = build_bundle(parse_week(raw), news=lambda pid: [], history=load_history(fixture_history_root, raw, week=6),
                     odds_before=hbundle.odds, client=CLIENT)
    assert b.odds == hbundle.odds
    texts = [b.sheet.facts[f"M{mid}.impact"].text for mid in range(1, 7)]
    assert [t for t in texts if "playoff odds" in t] == []
