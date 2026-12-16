"""
The blocks of the league Topics in topics.json: the data of the one card that a Topic Answer shows, keyed by `kind`.
Each kind has a model and a builder here. The site holds the same union over `kind` (ADR 0013).
"""
import re
from typing import Literal

from pydantic import BaseModel

from league.lineup import fill_slots

# The model of the matchup card lives in league.matchup_card, because the live card of the API shares it.
from league.matchup_card import (
    MatchupBlock,
    MatchupPlayer,
    MatchupTeam,
    matchup_slots,
    starting_slots,
)
from league.models import PlayerLine, Week

# The count of Finishes in the race Answer (decision 05 of playoff-paths). The full Finish list lives on The Race.
RACE_FINISHES = 3


class RecapMark(BaseModel):
    """One team on the strip of the recap card. `you` marks the team of the Answer."""
    roster_id: int
    name: str
    score: float
    you: bool = False


class RecapTop(BaseModel):
    """The top scorer of the team of the Answer, against his projection of the week."""
    name: str
    position: str
    points: float
    projection: float | None


class RecapBlock(BaseModel):
    """The recap card of Week recap: the score and the place of the team, its opponent, a strip with a mark for each
    team, the top scorer, and the first sentence of the recap of its game. The median is None in a league that plays
    no median game, so the site draws no median tick there."""
    kind: Literal["recap"] = "recap"
    score: float
    place: int
    teams: int
    opponent: str | None
    opponent_score: float | None
    strip: list[RecapMark]
    median: float | None
    top: RecapTop | None
    sentence: str | None


class RankMover(BaseModel):
    """One team of the rank mover list: its power rank and its move in places since the week before. The move is
    positive up and negative down, and None in the first ranked week."""
    roster_id: int
    name: str
    rank: int
    move: int | None
    you: bool = False


class RankMoversBlock(BaseModel):
    """The rank mover list of Power rankings: one row per team, by power rank."""
    kind: Literal["rank_movers"] = "rank_movers"
    rows: list[RankMover]


class LadderRow(BaseModel):
    """One team of the standings ladder: its standing, its record, and its playoff odds in percent. The odds are None
    when the week has no odds for the team."""
    roster_id: int
    name: str
    rank: int
    record: str
    odds: int | None
    you: bool = False


class LadderFinish(BaseModel):
    """One Finish of the team for a playoff spot, from the sim page of the week: its name by the results left such as
    4-2, its final record such as 15-13, its chance in percent with one decimal, and its odds of a spot."""
    name: str
    record: str
    chance: float
    odds: int
    about: bool


class RacePill(BaseModel):
    """The status pill of The Race for a playoff spot, by the plain check on wins. The label of a Clinched pill names
    the best Goal locked, such as "Clinched 1 seed", "Clinched bye", or "Clinched spot"."""
    kind: Literal["clinched", "out"]
    label: str


class LadderBlock(BaseModel):
    """The standings ladder of Playoff race: one row per team, by standing. The playoff line sits after the row of
    rank `playoff_teams`, the playoff spots of `settings.playoff_teams` in the league file. A week with a sim page
    adds the top Finishes of the team for a spot and its pill. A team In the hunt has no pill (decision 05)."""
    kind: Literal["ladder"] = "ladder"
    playoff_teams: int
    rows: list[LadderRow]
    finishes: list[LadderFinish] = []
    pill: RacePill | None = None


class ScheduleRow(BaseModel):
    """One week left of the schedule strip: the opponent of that week with its standing and its record now."""
    week: int
    roster_id: int
    opponent: str
    rank: int
    record: str


class ScheduleBlock(BaseModel):
    """The schedule strip of Your season: one row per week left in the regular season. The site draws the ranks of
    the opponents as a step path against the playoff line, the row of rank `playoff_teams`, out of `teams`."""
    kind: Literal["schedule"] = "schedule"
    playoff_teams: int
    teams: int
    rows: list[ScheduleRow]


# The block of one league Topic. A new kind joins this union with its model above and its builder below.
TopicBlock = RecapBlock | MatchupBlock | RankMoversBlock | LadderBlock | ScheduleBlock

# A sentence ends at a stop followed by a space and a capital letter, so "III" or "49.5" never cut it short.
_SENTENCE_END = re.compile(r"(?<=[.!?])\s+(?=[A-Z])")


def first_sentence(text: str | None) -> str | None:
    """The first sentence of a text, or None for no text."""
    if not text or not text.strip():
        return None
    return _SENTENCE_END.split(text.strip(), maxsplit=1)[0]


def recap_block(rid: int, page: dict) -> RecapBlock:
    """The recap card of one team, from the page.json of the week."""
    sides = [side for m in page["matchups"] for side in m["sides"]]
    strip = sorted((RecapMark(roster_id=s["team"]["roster_id"], name=s["team"]["name"], score=s["score"],
                              you=s["team"]["roster_id"] == rid) for s in sides), key=lambda mark: -mark.score)
    mine = next(mark for mark in strip if mark.you)
    game = next(m for m in page["matchups"] if any(s["team"]["roster_id"] == rid for s in m["sides"]))
    side = next(s for s in game["sides"] if s["team"]["roster_id"] == rid)
    other = next((s for s in game["sides"] if s["team"]["roster_id"] != rid), None)
    top = side.get("top")
    # Ties share the higher place, as the place of the stats does.
    place = [mark.score for mark in strip].index(mine.score) + 1
    return RecapBlock(
        score=mine.score, place=place, teams=len(strip),
        opponent=other["team"]["name"] if other else None, opponent_score=other["score"] if other else None,
        strip=strip, median=page["median"]["value"] if page.get("median") else None,
        top=RecapTop(name=top["name"], position=top["position"], points=top["points"],
                     projection=top.get("projection")) if top else None,
        sentence=first_sentence(game.get("recap")))


def _played(line: PlayerLine) -> MatchupPlayer:
    return MatchupPlayer(name=line.name, position=line.position, nfl_team=line.nfl_team, points=line.points)


def _starters(lines: list[PlayerLine]) -> list[tuple[str, MatchupPlayer]]:
    # The parse keeps the slot of each starter but not his place among the slots of the same name, so the most
    # points lead within a slot.
    started = sorted((line for line in lines if line.started and line.slot), key=lambda line: -line.points)
    return [(line.slot, _played(line)) for line in started if line.slot]


def last_matchup_block(rid: int, week: Week, page: dict) -> MatchupBlock | None:
    """The matchup card of the played game of one team, with the final scores. The pairs come from the games of
    page.json, which in a playoff week are the bracket games, and the lineups from the parsed raw week. None when the
    team had no game."""
    game = next((m for m in page["matchups"] if any(s["team"]["roster_id"] == rid for s in m["sides"])), None)
    if game is None:
        return None
    them = next((s["team"]["roster_id"] for s in game["sides"] if s["team"]["roster_id"] != rid), None)
    sides = week.sides or {s.roster_id: s for m in week.matchups for s in (m.a, m.b)}
    if them is None or rid not in sides or them not in sides:
        return None
    mine, other = sides[rid], sides[them]
    return MatchupBlock(
        final=True,
        you=MatchupTeam(roster_id=mine.roster_id, name=week.teams[mine.roster_id].name, score=mine.points),
        them=MatchupTeam(roster_id=other.roster_id, name=week.teams[other.roster_id].name, score=other.points),
        slots=matchup_slots(starting_slots(week.roster_positions), _starters(mine.lines), _starters(other.lines)))


def _projected(rid: int, week: Week, projections: dict[str, float]) -> tuple[float, list[tuple[str, MatchupPlayer]]]:
    """The projected total and the starters of the Week lineup of one current roster by the projections of a week.
    A player with no projection that week, such as a player on his bye, counts 0, so a bench player takes his slot."""
    positions = week.rosters.get(rid, {})
    points = {pid: projections.get(pid) or 0.0 for pid in positions}
    starters = []
    for slot, pid in fill_slots(list(points), week.roster_positions, positions, points):
        if pid is None:
            continue
        name, team = week.roster_players.get(pid, (pid, None))
        starters.append((slot, MatchupPlayer(name=name, position=positions[pid], nfl_team=team, points=points[pid])))
    return round(sum(player.points for _, player in starters), 2), starters


def next_matchup_block(rid: int, week: Week) -> MatchupBlock | None:
    """The matchup card of the next game of one team, with the projected scores of the Week lineup of each current
    roster for the next week, from the parsed raw week. None when the team has no next game or the week has no
    projections. The weekly build knows no win odds."""
    pair = next((p for p in week.next_matchups if rid in p), None)
    projections = week.projections_ahead.get(week.week + 1)
    if pair is None or not projections:
        return None
    other = pair[1] if pair[0] == rid else pair[0]
    (my_score, mine), (their_score, theirs) = _projected(rid, week, projections), _projected(other, week, projections)
    return MatchupBlock(
        final=False,
        you=MatchupTeam(roster_id=rid, name=week.teams[rid].name, score=my_score),
        them=MatchupTeam(roster_id=other, name=week.teams[other].name, score=their_score),
        slots=matchup_slots(starting_slots(week.roster_positions), mine, theirs))


def rank_movers_block(rid: int, ranked: dict) -> RankMoversBlock:
    """The rank mover list of one team, from the week of rankings.json that the build ranked."""
    return RankMoversBlock(rows=[
        RankMover(roster_id=r["roster_id"], name=r["name"], rank=r["rank"], move=r.get("movement"),
                  you=r["roster_id"] == rid)
        for r in sorted(ranked["rows"], key=lambda r: r["rank"])])


def _race_finishes(sim_page: dict) -> list[LadderFinish]:
    """The RACE_FINISHES likeliest Finishes for a spot, best Finish first, as the Finish list of the sim page orders
    them. The likeliest Finishes are the ones a manager can plan on, so the short Answer shows them."""
    finishes = sim_page.get("finishes", {}).get("spot", [])
    likeliest = sorted(finishes, key=lambda f: (-f["chance"], -f["more_wins"]))[:RACE_FINISHES]
    wins_left = sim_page["wins_left"]
    return [LadderFinish(name=f"{f['more_wins']}-{wins_left - f['more_wins']}", record=f"{f['record'][0]}-{f['record'][1]}",
                         chance=f["chance"], odds=f["odds"], about=f["about"])
            for f in sorted(likeliest, key=lambda f: -f["more_wins"])]


def _race_pill(sim_page: dict) -> RacePill | None:
    """The pill of the spot Goal, the Goal of the race Answer. Clinched names the best Goal locked: the 1 seed, then the
    bye, then the spot. None for a team In the hunt."""
    goals = sim_page.get("goals", {})
    spot = goals.get("spot")
    if spot is None or spot["status"] == "open":
        return None
    if spot["status"] == "out":
        return RacePill(kind="out", label="Out")
    if goals.get("seed-1", {}).get("status") == "in":
        return RacePill(kind="clinched", label="Clinched 1 seed")
    if goals.get("bye", {}).get("status") == "in":
        return RacePill(kind="clinched", label="Clinched bye")
    return RacePill(kind="clinched", label="Clinched spot")


def ladder_block(rid: int, page: dict, ranked: dict | None, sim_page: dict | None = None) -> LadderBlock:
    """The standings ladder of one team, from the table of page.json and the odds of the week of rankings.json.
    The table marks each team over the playoff line with `in_playoffs`, from `settings.playoff_teams`, so their count
    is the playoff line. `sim_page` is the page of the team in week-NN/sim.json, which gives the Finishes and the
    pill. None, as for a client with no sim package, gives neither."""
    odds = {r["roster_id"]: r["odds"]["playoff"] for r in (ranked or {}).get("rows", []) if r.get("odds")}
    table = page.get("table") or []
    standings = sorted((entry["standing"] for entry in table), key=lambda s: s["rank"])
    names = {entry["team"]["roster_id"]: entry["team"]["name"] for entry in table}
    return LadderBlock(
        playoff_teams=sum(1 for s in standings if s["in_playoffs"]),
        rows=[LadderRow(roster_id=s["roster_id"], name=names[s["roster_id"]], rank=s["rank"],
                        record=f"{s['wins']}-{s['losses']}", odds=odds.get(s["roster_id"]), you=s["roster_id"] == rid)
              for s in standings],
        finishes=_race_finishes(sim_page) if sim_page else [],
        pill=_race_pill(sim_page) if sim_page else None)


def schedule_block(rid: int, page: dict, week: Week) -> ScheduleBlock | None:
    """The schedule strip of one team, from the pairs of the next week and of the weeks after it in the parsed raw
    `week`, and the standings of the table of page.json. A week with no game for the team, such as a bye, has no row.
    A playoff week has no row, so None when no regular week is left."""
    standings = {entry["team"]["roster_id"]: entry["standing"] for entry in page.get("table") or []}
    weeks = {number: pairs for number, pairs in {week.week + 1: week.next_matchups, **week.schedule}.items()
             if week.last_regular_week is None or number <= week.last_regular_week}
    rows = []
    for number in sorted(weeks):
        pair = next((p for p in weeks[number] if rid in p), None)
        if pair is None:
            continue
        other = pair[1] if pair[0] == rid else pair[0]
        standing = standings[other]
        rows.append(ScheduleRow(week=number, roster_id=other, opponent=week.teams[other].name, rank=standing["rank"],
                                record=f"{standing['wins']}-{standing['losses']}"))
    if not rows:
        return None
    return ScheduleBlock(playoff_teams=sum(1 for s in standings.values() if s["in_playoffs"]), teams=len(standings),
                         rows=rows)
