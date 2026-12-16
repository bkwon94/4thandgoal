"""
The page writer of the week: it writes the page.json of a week from a bundle and its blurbs, and saves the images it
names. The site side of the week package reads page.json with its own schema. A league with no median game has none.
"""
import json
import logging
from collections.abc import Callable
from pathlib import Path
from urllib.parse import urlparse

import httpx
from pydantic import TypeAdapter

from league.files import write_bytes_atomic
from league.models import Blurb, BracketGame, Brackets, Bundle, MatchupFacts
from league.paths import site_week_dir
from league.player_ids import headshot_url, is_def
from week.sheet.base import AWARD_TITLES

DEFAULT_AVATAR = "images/avatar-default.svg"
DEFAULT_HEADSHOT = "images/headshot-default.svg"
# The week folder sits two folders below the site root, so it reaches the default silhouette with this path.
DEFAULT_AVATAR_PATH = f"../../{DEFAULT_AVATAR}"
DEFAULT_HEADSHOT_PATH = f"../../{DEFAULT_HEADSHOT}"
AVATAR_TIMEOUT = 10
# The order of the four tiles on the page.
TILE_KEYS = ("top_scorer", "mvb", "underperformer", "overachiever")
# Bump this when a key in page.json changes meaning or leaves. A new key does not need a bump.
PAGE_SCHEMA_VERSION = 2

log = logging.getLogger(__name__)


def _sides(f: MatchupFacts, teams: dict) -> list[dict]:
    """The two sides of a matchup, winner first. A tie has neither flag set and keeps the roster order.
    The facts hold the top scorer of both rosters, so a tie still finds both teams."""
    if f.winner is not None:
        order = [(f.winner, f.score_w), (f.loser, f.score_l)]
    else:
        order = [(rid, f.score_w) for rid in sorted(f.top_scorer)]
    return [
        {"team": teams[rid], "score": score, "top": f.top_scorer.get(rid),
         "winner": rid == f.winner, "loser": rid == f.loser}
        for rid, score in order
    ]


def _tile(bundle: Bundle, key: str, teams: dict) -> dict:
    # A reader may not know the acronym, so the tile spells out MVB.
    title = "MVB · Most Valuable Benchwarmer" if key == "mvb" else AWARD_TITLES[key]
    award = next((a for a in bundle.data.awards if a.key == key), None)
    if award is None:
        return {"title": title, "missing": True}
    projection = award.line.projection if key in ("underperformer", "overachiever") else None
    tile = {
        "title": title, "missing": False, "player": award.line.name, "player_id": award.line.player_id,
        "points": award.line.points,
        "team": teams[award.roster_id].name, "projection": projection,
    }
    return tile


def _median(bundle: Bundle, teams: dict) -> dict | None:
    """The Median Game chapter of the page. A league with no median game has none, so the site shows none."""
    m = bundle.data.median
    if m is None:
        return None
    scores = {}
    for f in bundle.data.matchups:
        for side in _sides(f, teams):
            scores[side["team"].roster_id] = side["score"]
    top = max(scores.values())
    bars = [
        {"team": teams[rid], "score": score, "above": rid in m.above, "pct": round(score / top * 100, 1)}
        for rid, score in sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
    ]
    above_id, above_gap = m.closest_above
    below_id, below_gap = m.closest_below
    return {
        "value": m.median,
        "above": {"team": teams[above_id], "gap": above_gap},
        "below": {"team": teams[below_id], "gap": -below_gap},
        "bars": bars,
        "line_pct": round(m.median / top * 100, 1),
    }


def _trades(bundle: Bundle, teams: dict, headshots: dict[str, str]) -> list[dict]:
    """One card per trade, with a side per team. Each side holds a chip per player it got and a row per pick."""
    cards = []
    for trade in bundle.data.trades:
        sides = []
        for rid in trade.roster_ids:
            players = []
            for pid, owner in trade.adds.items():
                if owner != rid:
                    continue
                players.append({
                    # A player with no lineup line has no name in the week data, so he shows under a plain label.
                    "name": bundle.data.trade_players.get(pid, "An unlisted player"),
                    "headshot": headshots.get(pid, DEFAULT_HEADSHOT_PATH),
                })
            picks = [f"{p.season} round {p.round} pick" for p in trade.draft_picks if p.owner_id == rid]
            sides.append({"team": teams[rid], "players": players, "picks": picks})
        cards.append({"sides": sides})
    return cards


def _leaders(bundle: Bundle, teams: dict) -> list[dict]:
    """One board per position, in lineup order, each with its leaders from first to fifth."""
    # A board shows for each position the league starts, even when no one started at it.
    boards = {position: {"position": position, "rows": []} for position in bundle.data.leader_positions}
    for lead in bundle.data.leaders:
        boards[lead.position]["rows"].append({
            "rank": lead.rank,
            "player": lead.line.name,
            "player_id": lead.line.player_id,
            "nfl_team": lead.line.nfl_team,
            "points": lead.line.points,
            "team": teams[lead.roster_id].name,
        })
    return list(boards.values())


def _bracket_side(rid: int | None, score: float | None, teams: dict, seeds: dict[int, int]) -> dict | None:
    """One side of a bracket game: the team, its seed, and its score. None before the team is set."""
    if rid is None:
        return None
    return {"team": teams[rid], "seed": seeds[rid], "score": score}


def _bracket_game(game: BracketGame, teams: dict, seeds: dict[int, int], text: dict[str, str], week: int) -> dict:
    """One bracket game. A game of this week carries its recap. `source` is "waits" for a tie in the toilet bowl."""
    return {
        "id": game.id, "round": game.round, "week": game.week, "place": game.place,
        "a": _bracket_side(game.t1, game.score1, teams, seeds), "b": _bracket_side(game.t2, game.score2, teams, seeds),
        "goes_on": game.goes_on, "source": game.source,
        "recap": text.get(f"recap_{game.id}") if game.week == week else None,
    }


def _playoff(bundle: Bundle, brackets: Brackets, teams: dict, text: dict[str, str]) -> dict:
    """The keys of a playoff week: both brackets, the final places, the champion, and the fees. A client with no fees
    has no fees key. A week before the last has no places and no champion."""
    data = bundle.data
    seeds = {s.roster_id: s.rank for s in data.table}
    out: dict = {"bracket": {
        kind: [{"round": r.round, "week": r.week, "byes": [{"team": teams[rid], "seed": seeds[rid]} for rid in r.byes],
                "games": [_bracket_game(g, teams, seeds, text, data.week) for g in r.games]}
               for r in rounds]
        for kind, rounds in (("winners", brackets.winners), ("losers", brackets.losers))
    }}
    owed = {o.roster_id: o for o in data.fees.owed} if data.fees is not None else {}
    if data.places is not None:
        out["places"] = [{"place": place, "team": teams[rid], "fee": owed[rid].amount if rid in owed else None}
                         for rid, place in sorted(data.places.items(), key=lambda item: item[1])]
        out["champion"] = _champion(brackets, data.places, teams, seeds)
    if data.fees is not None:
        out["fees"] = {"last_place": data.fees.last_place, "second_last_place": data.fees.second_last_place,
                       "owed": [{"team": teams[o.roster_id], "amount": o.amount, "final": o.final}
                                for o in data.fees.owed]}
    return out


def _champion(brackets: Brackets, places: dict[int, int], teams: dict, seeds: dict[int, int]) -> dict | None:
    """The champion with each game of its road to the title, the final last."""
    champion = next((rid for rid, place in places.items() if place == 1), None)
    if champion is None:
        return None
    road = []
    for game in (g for r in brackets.winners for g in r.games if g.goes_on == champion and g.other is not None):
        scores = {game.t1: game.score1, game.t2: game.score2}
        road.append({"week": game.week, "round": game.round, "place": game.place, "opponent": teams[game.other],
                     "score": scores[champion], "opponent_score": scores[game.other]})
    return {"team": teams[champion], "seed": seeds[champion], "road": road}


def _summary(week: int, dates: str, pick_sides: list[dict] | None, brackets: Brackets | None) -> str:
    """The summary of the week: the Matchup of the Week of a regular week, or the round of a playoff week."""
    if pick_sides is None and brackets is not None:
        return f"Week {week} · Playoffs, round {next(r.round for r in brackets.winners if r.week == week)}"
    assert pick_sides is not None, "a regular week has a Matchup of the Week"
    return f"Week {week} · {dates} · {pick_sides[0]['team'].name} vs {pick_sides[1]['team'].name}"


def build_context(
    bundle: Bundle, blurbs: dict[str, Blurb], avatars: dict[int, str], headshots: dict[str, str],
) -> dict:
    """Turn the bundle into the values that page.json holds."""
    data = bundle.data
    teams = data.teams
    text = {key: " ".join(s.text for s in b.sentences) for key, b in blurbs.items()}
    pick = data.pick
    pick_id = pick.matchup_id if pick is not None else None
    pick_facts = next((f for f in data.matchups if f.matchup_id == pick_id), None)
    # Each chapter is written and checked alone, so the matchup of the week can fall back while the recap of
    # the same game passes. The page then shows the passed recap, not one dull template line. The blurbs keep the fallback record.
    recap = blurbs.get(f"recap_{pick_id}")
    if "motw" in blurbs and blurbs["motw"].fallback and recap and not recap.fallback:
        text["motw"] = text[f"recap_{pick_id}"]
    pick_sides = _sides(pick_facts, teams) if pick_facts else None
    game_changer = next((a for a in data.awards if a.key == "game_changer"), None)

    matchups = [
        {
            "id": f.matchup_id,
            "sides": _sides(f, teams),
            "is_pick": f.matchup_id == pick_id,
            "recap": text.get(f"recap_{f.matchup_id}", ""),
        }
        for f in sorted(data.matchups, key=lambda f: f.matchup_id)
    ]
    return {
        "season": data.season,
        "week": data.week,
        "edition": data.edition,
        "dates": data.dates,
        "publish_date": data.publish_date,
        "teams": teams,
        "pick": {"reason": pick.reason, "sides": pick_sides} if pick else None,
        "motw": pick_facts,
        "game_changer": {"award": game_changer, "team": teams[game_changer.roster_id].name} if game_changer else None,
        "awards": [_tile(bundle, key, teams) for key in TILE_KEYS],
        "leaders": _leaders(bundle, teams),
        "trades": _trades(bundle, teams, headshots),
        "matchups": matchups,
        "median": _median(bundle, teams),
        "table": [{"standing": s, "team": teams[s.roster_id]} for s in data.table],
        "next": [
            {
                # Each side is its team plus the players on bye next week. The site draws the bye line from them.
                "a": {**teams[n.a].model_dump(), "byes": n.a_byes},
                "b": {**teams[n.b].model_dump(), "byes": n.b_byes},
                "must_watch": n.must_watch,
                "reason": n.reason,
            }
            for n in data.next
        ],
        "blurbs": text,
        "avatars": avatars,
        "headshots": headshots,
        "summary": _summary(data.week, data.dates, pick_sides, data.brackets),
        **(_playoff(bundle, data.brackets, teams, text) if data.brackets is not None else {}),
    }


def download_bytes(url: str) -> bytes | None:
    """Fetch one image. Return None on any failure, so a build never stops on one avatar."""
    try:
        resp = httpx.get(url, timeout=AVATAR_TIMEOUT, follow_redirects=True)
    except Exception as exc:  # noqa: BLE001 - a build never stops on one avatar
        log.warning("Image fetch failed for %s: %s", url, exc)
        return None
    if resp.status_code != 200:
        log.warning("Image fetch failed for %s: status %s", url, resp.status_code)
        return None
    return resp.content


def _download_avatars(bundle: Bundle, avatar_dir: Path, fetch_bytes: Callable[[str], bytes | None]) -> dict[int, str]:
    """Save each avatar. A missing or failed download falls back to the default image."""
    paths = {}
    for rid, team in bundle.data.teams.items():
        paths[rid] = DEFAULT_AVATAR_PATH
        if team.avatar_url is None:
            continue
        content = fetch_bytes(team.avatar_url)
        if content is None:
            continue
        ext = Path(urlparse(team.avatar_url).path).suffix.lstrip(".") or "jpg"
        avatar_dir.mkdir(parents=True, exist_ok=True)
        write_bytes_atomic(avatar_dir / f"{rid}.{ext}", content)
        paths[rid] = f"avatars/{rid}.{ext}"
    return paths


def _headshot_players(bundle: Bundle) -> list[tuple[str, bool]]:
    """The player ID and the DEF flag of each player who shows a headshot on the page."""
    data = bundle.data
    lines = [a.line for a in data.awards if a.key == "game_changer" or a.key in TILE_KEYS]
    lines += [lead.line for lead in data.leaders]
    players = [(line.player_id, is_def(line.player_id)) for line in lines]
    # A trade holds player IDs and no lineup lines, so the ID alone tells a DEF apart.
    players += [(pid, is_def(pid)) for trade in data.trades for pid in trade.adds]
    return players


def _download_headshots(
    bundle: Bundle, headshot_dir: Path, fetch_bytes: Callable[[str], bytes | None]
) -> dict[str, str]:
    """Save the headshot of each player on the Game Changer hero, the award tiles, the leader rows, and the trade cards.
    A failed download falls back to the default silhouette."""
    paths = {}
    for player_id, is_defense in _headshot_players(bundle):
        # A player can hold an award, a leader row, and a trade chip, so each player is fetched once.
        if player_id in paths:
            continue
        paths[player_id] = DEFAULT_HEADSHOT_PATH
        content = fetch_bytes(headshot_url(player_id, is_defense))
        if content is None:
            continue
        # The CDN serves PNG bytes, even under the .jpg name of a player URL.
        headshot_dir.mkdir(parents=True, exist_ok=True)
        write_bytes_atomic(headshot_dir / f"{player_id}.png", content)
        paths[player_id] = f"headshots/{player_id}.png"
    return paths


def _saved_avatars(bundle: Bundle, week_dir: Path) -> dict[int, str]:
    """The avatar path of each team from the files that a past build saved. A missing file gets the default."""
    paths = {}
    for rid in bundle.data.teams:
        saved = next((week_dir / "avatars").glob(f"{rid}.*"), None)
        paths[rid] = f"avatars/{saved.name}" if saved else DEFAULT_AVATAR_PATH
    return paths


def _saved_headshots(bundle: Bundle, week_dir: Path) -> dict[str, str]:
    """The headshot path of each player from the files that a past build saved. A missing file gets the default."""
    return {
        pid: f"headshots/{pid}.png" if (week_dir / "headshots" / f"{pid}.png").exists() else DEFAULT_HEADSHOT_PATH
        for pid, _ in _headshot_players(bundle)
    }


def week_site_dir(site_dir: Path, bundle: Bundle) -> Path:
    """Return the week folder under the site folder. Make it if it is missing."""
    week_dir = site_week_dir(site_dir, bundle.data.season, bundle.data.week)
    week_dir.mkdir(parents=True, exist_ok=True)
    return week_dir


def _write_page_json(context: dict, week_dir: Path) -> Path:
    """Write the render context as page.json, with the schema version first."""
    # The context holds Pydantic models and dates. TypeAdapter(dict) turns them into plain values.
    # The int keys of the teams and avatars become strings, as JSON needs.
    plain = TypeAdapter(dict).dump_python(context, mode="json")
    body = {"schema_version": PAGE_SCHEMA_VERSION, **plain}
    out = week_dir / "page.json"
    write_bytes_atomic(out, json.dumps(body, ensure_ascii=False, indent=2).encode("utf-8"))
    return out


def render_page_json(bundle: Bundle, blurbs: dict[str, Blurb], site_dir: Path) -> Path:
    """Write page.json for a week that a past build saved. It fetches nothing and keeps the images."""
    week_dir = week_site_dir(site_dir, bundle)
    context = build_context(bundle, blurbs, _saved_avatars(bundle, week_dir), _saved_headshots(bundle, week_dir))
    return _write_page_json(context, week_dir)


def write_week_page(
    bundle: Bundle,
    blurbs: dict[str, Blurb],
    site_dir: Path,
    fetch_bytes: Callable[[str], bytes | None] = download_bytes,
) -> Path:
    """Save the images of a week and write its page.json. Return the page.json path."""
    week_dir = week_site_dir(site_dir, bundle)
    avatars = _download_avatars(bundle, week_dir / "avatars", fetch_bytes)
    headshots = _download_headshots(bundle, week_dir / "headshots", fetch_bytes)
    return _write_page_json(build_context(bundle, blurbs, avatars, headshots), week_dir)
