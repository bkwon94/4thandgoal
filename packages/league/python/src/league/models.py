"""
Domain models for one week of the league.
They are plain data, so the rest of the code does not read raw Sleeper JSON.
"""
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, Field, PrivateAttr, StringConstraints

from league.league_settings import DEFAULT_POINTS_KEY
from league.numbers import r2

# The projections of each week ahead by player ID, keyed by week. A plain alias, so any dict of that shape fits.
ProjectionsAhead = dict[int, dict[str, float]]


def sub(a: float, b: float) -> float:
    """Subtract on exact decimals, then round half up. Float subtraction drifts."""
    return r2(float(Decimal(str(a)) - Decimal(str(b))))


class Team(BaseModel):
    roster_id: int
    # Sleeper keeps the spaces a manager types around a team name. A saved file of an older build may hold them, so
    # the load strips them too.
    name: Annotated[str, StringConstraints(strip_whitespace=True)]
    owner: str
    avatar_url: str | None
    wins: int
    losses: int
    points_for: float


class PlayerLine(BaseModel):
    player_id: str
    name: str
    position: str
    nfl_team: str | None
    points: float
    projection: float | None
    season_avg: float | None
    started: bool
    slot: str | None
    # The Sleeper designation, such as "Out", as of the time the players blob was fetched.
    injury_status: str | None = None
    injury_body_part: str | None = None


class Side(BaseModel):
    roster_id: int
    points: float
    lines: list[PlayerLine]


class Matchup(BaseModel):
    matchup_id: int
    a: Side
    b: Side


class Move(BaseModel):
    player_id: str
    roster_id: int
    kind: Literal["waiver", "free_agent", "trade"]
    week: int
    bid: int | None


class Drop(BaseModel):
    """A player taken off a roster in a week, with an add from the waiver pool or with no add.

    A drop is its own model, not a field of Move: a Sleeper transaction can drop a player with no add, and the
    readers of the moves count each Move as an add. A trade drop is a side of the trade, so it is not a Drop.
    """
    player_id: str
    roster_id: int
    week: int


class DraftPick(BaseModel):
    season: str
    round: int
    roster_id: int
    previous_owner_id: int
    owner_id: int


class ChartValues(BaseModel):
    """The trade values of one chart week, keyed by Sleeper player ID.

    They come from the half-PPR redraft trade value chart for that week and never appear on the page.
    """

    week: int
    date: date
    values: dict[str, float]


class ChartRow(BaseModel):
    value: float
    name: str
    position: str


class ChartRead(BaseModel):
    """What Claude reads off the chart image: the header week and date, and the rows top to bottom."""

    week: int
    date: date
    rows: list[ChartRow]


class FaabTransfer(BaseModel):
    """FAAB that one roster sends to another in a trade."""
    amount: int
    sender: int
    receiver: int


class Trade(BaseModel):
    transaction_id: str
    # The aware time of Sleeper's epoch milliseconds.
    created: datetime
    # The aware time that Sleeper accepted the trade. A saved trade from before the field has none.
    accepted: datetime | None = None
    roster_ids: list[int]
    # Player id to the roster that got him, and player id to the roster that gave him.
    adds: dict[str, int]
    drops: dict[str, int]
    draft_picks: list[DraftPick]
    faab: list[FaabTransfer] = []


class PastWeek(BaseModel):
    week: int
    scores: dict[int, float]
    # Sorted roster id pairs. A lone entry, such as a bye, is not a pair.
    pairs: list[tuple[int, int]]
    # The points of every player of every roster, keyed by player id.
    points: dict[str, float]
    projections: dict[str, float]
    stats: dict[str, dict[str, float]]
    moves: list[Move]
    trades: list[Trade] = []
    # The position and the NFL team of each player with a stat line, keyed by player id.
    positions: dict[str, str] = {}
    nfl_teams: dict[str, str] = {}
    # The starters of each roster that week, in slot order, by roster id. The key starter rule reads them.
    starters: dict[int, list[str]] = {}
    # Every player on each roster that week, bench included, in the order of the saved file, by roster id.
    # The points of each one sit in `points`, because a player is on one roster per week.
    rosters: dict[int, list[str]] = {}
    # The drops of the week as their own models, because a drop can come with no add. See Drop.
    drops: list[Drop] = []
    # The stat key of the player points and the projections, from the reception points of the League settings.
    points_key: str = DEFAULT_POINTS_KEY
    # The total of one stat for each NFL team, keyed by stat, built on the first read by history._team_total. The
    # usage row reads a team total for each player of each graded trade, and the stats of a past week never change
    # after the parse, so one pass over the week per stat serves every read. model_copy copies this private value,
    # so it holds the stats and the nfl_teams it read, and a copy with other stats or teams builds its own totals.
    _team_totals: tuple[dict, dict, dict[str, dict[str, float]]] | None = PrivateAttr(default=None)


class UsageShare(BaseModel):
    """A share of the snaps or targets, in percent, over the last `weeks` weeks."""
    percent: int
    weeks: int
    # None when the player has fewer than 4 share weeks, because two windows need 4.
    direction: Literal["up", "down", "flat"] | None
    # The scored weeks with share data behind the percent. A week with no team snaps or targets is not in it.
    weeks_used: list[int]


class History(BaseModel):
    week: int
    weeks: dict[int, PastWeek]
    # The result of each roster in each bracket week: 1 when it goes on in the winners bracket, -1 when it goes out
    # there. A toilet bowl game or a bye has no result, so a streak stops at it. GLOSSARY.md, "Winners bracket".
    bracket_results: dict[int, dict[int, int]] = {}

    def complete(self) -> bool:
        """True when every week from 1 to the current week is present."""
        return all(w in self.weeks for w in range(1, self.week + 1))


class BracketMatch(BaseModel):
    """One game of a playoff bracket as the provider gives it. GLOSSARY.md, "Winners bracket", "Toilet bowl"."""
    round: int
    match: int
    # The place that the game decides, such as 3 for the game for 3rd place. None for a game that sends a team on.
    place: int | None = None
    # A team is None until the provider sets it.
    t1: int | None = None
    t2: int | None = None
    # The team that goes on, once the provider sets the result. In a toilet bowl it is the lower score.
    goes_on: int | None = None
    # The game that sends each team: ("w", m) is the team that goes on from game m, ("l", m) the other team.
    t1_from: tuple[Literal["w", "l"], int] | None = None
    t2_from: tuple[Literal["w", "l"], int] | None = None


class Week(BaseModel):
    season: int
    week: int
    teams: dict[int, Team]
    matchups: list[Matchup]
    next_matchups: list[tuple[int, int]]
    # The rosters with a bye in the bracket round of next week. Empty when next week is a regular week.
    next_byes: list[int] = []
    # The last week of the regular season, the week before the playoffs. None for a league with no playoff start.
    last_regular_week: int | None = None
    moves: list[Move]
    last_scored_week: int
    season_start: date
    # Lineup lines a full roster holds: the roster positions plus the reserve slots.
    roster_slots: int = 0
    # The league scoring rates and the Sleeper stats of the week, keyed by player id.
    scoring: dict[str, float] = {}
    stats: dict[str, dict[str, float]] = {}
    # The pairs of weeks N+2 to 14, keyed by week, in the shape of next_matchups.
    schedule: dict[int, list[tuple[int, int]]] = {}
    # The half-PPR projection of each player in the projections file in weeks N+1 to 14, by week and player id.
    # The file holds the pool too, so the odds can cover an injured starter from it.
    projections_ahead: ProjectionsAhead = {}
    # The league's lineup slots, in Sleeper's order, such as QB, RB, RB, WR, and BN.
    roster_positions: list[str] = []
    # The position of each player on each current roster in rosters.json, by roster id and player id.
    rosters: dict[int, dict[str, str]] = {}
    # The name and the NFL team of each player on a current roster, by player id. A player added after the games has
    # no lineup line, so the bye lists read him here. The NFL team is None for a free agent or a missing player.
    roster_players: dict[str, tuple[str, str | None]] = {}
    # The Sleeper injury status, such as Out, of each player on a current roster who has one, by player id.
    # A healthy player has no entry.
    injuries: dict[str, str] = {}
    # The position of each player in the projections file who is on no current roster, by player id.
    pool: dict[str, str] = {}
    # The side of each roster, by roster id. A playoff week has no matchups here: the bracket step pairs these sides.
    sides: dict[int, Side] = {}
    # Both playoff brackets of the league. Empty before the provider makes them.
    winners_bracket: list[BracketMatch] = []
    losers_bracket: list[BracketMatch] = []


def week_lines(week: Week) -> list[PlayerLine]:
    """Every lineup line of both sides of every matchup of the week, or of each side of a playoff week."""
    sides = [side for m in week.matchups for side in (m.a, m.b)] or list(week.sides.values())
    return [line for side in sides for line in side.lines]


class MatchupFacts(BaseModel):
    matchup_id: int
    winner: int | None
    loser: int | None
    score_w: float
    score_l: float
    margin: float
    top_scorer: dict[int, PlayerLine]
    drivers: list[PlayerLine]
    swing: list[PlayerLine]
    bench_regret: list[tuple[PlayerLine, PlayerLine]]
    recent_moves: list[Move]


class MedianFacts(BaseModel):
    median: float
    above: list[int]
    below: list[int]
    closest_above: tuple[int, float]
    closest_below: tuple[int, float]


class Standing(BaseModel):
    rank: int
    roster_id: int
    wins: int
    losses: int
    points_for: float
    in_playoffs: bool
    # Wins minus the wins of sixth place. A positive number is above the cut.
    games_from_cut: int
    schedule_strength: float | None
    strength_rank: int | None


class Award(BaseModel):
    key: Literal["game_changer", "top_scorer", "mvb", "underperformer", "overachiever"]
    line: PlayerLine
    roster_id: int
    matchup_id: int
    reason: str


class DropLine(BaseModel):
    player_id: str
    roster_id: int
    matchup_id: int
    drops: int
    targets: int | None
    # value and end_zone are None when nflverse is down, because only nflverse has the plays.
    value: float | None
    end_zone: int | None


class Shootout(BaseModel):
    """An NFL game of week N+1 by Sleeper team codes, with the recent pass rate over expected of each team."""
    away: str
    home: str
    # The rates are in percentage points to one decimal, from the last games of each team up to SHOOTOUT_GAMES.
    away_rate: float
    home_rate: float
    away_games: int
    home_games: int


class Pick(BaseModel):
    matchup_id: int
    reason: Literal["Closest Finish", "Upset", "Top of the Table", "Playoff Stakes"]
    scores: dict[str, float]


class Storyline(BaseModel):
    """One reason a next-week game matters. GLOSSARY.md, "Storyline", has the set of kinds."""
    kind: Literal["streak", "shootout", "rematch", "revenge", "cut", "table"]
    weight: int
    # The team the storyline names: the streak team, the winner of the earlier game for a rematch,
    # or the loser of it for revenge. None for a tie and for a storyline of both teams.
    roster_id: int | None = None
    # The streak: wins (positive) or losses (negative) in a row.
    length: int = 0
    # The week and the margin of the earlier game, for a rematch and for revenge.
    week: int | None = None
    margin: float | None = None
    # The best projected lineups of side a and side b for next week, to one decimal, for a shootout.
    totals: tuple[float, float] | None = None
    # The teams within one game of the cut, for near the cut.
    teams: list[int] = []


class ByePlayer(BaseModel):
    """A player on a roster whose NFL team has its bye next week. GLOSSARY.md, "Bye line"."""
    player_id: str
    name: str
    position: str
    # True for a key starter. GLOSSARY.md, "Key starter".
    key: bool
    # The facts read the position rank and the starts. The page does not, so they stay out of the page JSON.
    # The rank is None for a K, a DEF, a player outside the rank pool, or a build with no snapshot.
    rank: int | None = Field(default=None, exclude=True)
    # The starts of the player on this roster in the completed weeks the key starter rule reads, and the count of
    # those weeks.
    starts: int = Field(default=0, exclude=True)
    weeks: int = Field(default=0, exclude=True)


class NextMatchup(BaseModel):
    a: int
    b: int
    must_watch: bool
    reason: str | None
    # The facts read the storylines. The page does not, so they stay out of the page JSON.
    storylines: list[Storyline] = Field(default=[], exclude=True)
    # The players of side a and of side b on bye next week, key starters first. The page writes them on each side.
    a_byes: list[ByePlayer] = []
    b_byes: list[ByePlayer] = []


class SeasonHistory(BaseModel):
    roster_id: int
    high: float
    low: float
    # Keyed by 100, 110, and 120.
    weeks_over: dict[int, int]
    new_high: bool
    new_low: bool
    # Points for per week over weeks 1 to N, and the mean of the last 3 weeks.
    average: float = 0.0
    trend: float | None = None
    # Head-to-head results: positive counts wins, negative counts losses, a tie ends it.
    streak: int = 0


class PowerRow(BaseModel):
    """One team in the power rankings of one week."""
    roster_id: int
    power_rank: int
    # Last week's power rank minus this week's, so positive is up. None in week 1.
    movement: int | None
    power_score: float
    # Keyed by component: standing, form, schedule_played, scoring. Each value is 0 to 1, each rank 1 to 12.
    values: dict[str, float]
    ranks: dict[str, int]
    # Wins and losses over the form window: the head-to-head games, and the median games. A tie is neither.
    # The median record is None for a league with no median game. GLOSSARY.md, "Median game".
    head_to_head: tuple[int, int]
    median: tuple[int, int] | None
    # The count of weeks in the form window: TREND_WEEKS, or fewer in the first weeks of the season.
    form_weeks: int


class PositionRank(BaseModel):
    player_id: str
    position: str
    rank: int
    of: int


class PositionLeader(BaseModel):
    """One of the three started players with the most points at one position, league wide."""
    line: PlayerLine
    position: str
    rank: int
    # The count of started players at the position, so a row can say "1st of 31".
    of: int
    roster_id: int


class Fact(BaseModel):
    id: str
    text: str
    # Every number in text, as written on the page.
    numbers: list[str]
    teams: list[str]
    players: list[str]


class Chapter(BaseModel):
    key: str
    title: str
    fact_ids: list[str]
    scope_teams: list[str]
    scope_players: list[str]
    min_sentences: int
    max_sentences: int
    # The fact IDs the writer must cite. The code check fails a blurb that leaves one uncited.
    required: list[str] = []
    # The reaction sentences a blurb may hold. A chapter that allows more than one still needs a cited sentence.
    max_reactions: int = 1
    # The word limit of the whole blurb. None has no limit.
    max_words: int | None = None
    # The fact IDs of other chapters that a blurb may cite too, so a paragraph can call back across chapters. A
    # template blurb reads only fact_ids, so it stays on its own chapter.
    callback_ids: list[str] = []


Kind = Literal["winners", "losers"]
# "provider" when the provider set the result, "scores" when the scores decide it, "waits" for a tie in the toilet
# bowl, which only the provider decides, and "open" before the game ends.
Source = Literal["provider", "scores", "waits", "open"]
# One week holds the games of both brackets, so the id of a game of the losers bracket adds this to its match number.
LOSERS_GAME_OFFSET = 100


class BracketGame(BaseModel):
    kind: Kind
    round: int
    week: int
    match: int
    place: int | None
    t1: int | None
    t2: int | None
    score1: float | None = None
    score2: float | None = None
    # The team that goes on: the higher score in the winners bracket, the lower score in the toilet bowl.
    goes_on: int | None = None
    source: Source = "open"

    @property
    def id(self) -> int:
        return self.match + (LOSERS_GAME_OFFSET if self.kind == "losers" else 0)

    @property
    def other(self) -> int | None:
        """The team that does not go on, or None before the game has a result."""
        if self.goes_on is None:
            return None
        return self.t2 if self.goes_on == self.t1 else self.t1


class BracketRound(BaseModel):
    kind: Kind
    round: int
    week: int
    # The seeds that skip the round. Only round 1 has byes.
    byes: list[int]
    games: list[BracketGame]


class Brackets(BaseModel):
    winners: list[BracketRound]
    losers: list[BracketRound]

    def rounds(self, week: int) -> list[BracketRound]:
        return [r for r in (*self.winners, *self.losers) if r.week == week]

    def games(self, week: int) -> list[BracketGame]:
        return [g for r in self.rounds(week) for g in r.games]

    def results(self, week: int) -> dict[int, int]:
        """1 for the team that goes on from a game of the winners bracket in `week`, -1 for the other team."""
        out = {}
        for game in self.games(week):
            if game.kind == "winners" and game.goes_on is not None and game.other is not None:
                out[game.goes_on], out[game.other] = 1, -1
        return out

    def places(self, team_count: int) -> dict[int, int]:
        """The final place of each roster of a decided place game. The toilet bowl final decides last place."""
        out = {}
        for game in (g for r in (*self.winners, *self.losers) for g in r.games):
            if game.place is None or game.goes_on is None or game.other is None:
                continue
            if game.kind == "winners":
                out[game.goes_on], out[game.other] = game.place, game.place + 1
            else:
                out[game.goes_on], out[game.other] = team_count + 1 - game.place, team_count - game.place
        return out


class FeeOwed(BaseModel):
    """A fee of the toilet bowl that a team owes. GLOSSARY.md, "Toilet bowl"."""
    roster_id: int
    amount: int
    # False while the team can still finish in the other fee place, so it owes at least this amount.
    final: bool


class Fees(BaseModel):
    """The two fees of the toilet bowl final of a client that sets them, and each fee owed so far."""
    last_place: int
    second_last_place: int
    owed: list[FeeOwed] = []


# The ordered list of the sections of a weekly report. GLOSSARY.md, "Edition".
Edition = Literal["regular", "playoff"]


class WeekData(BaseModel):
    season: int
    week: int
    # A facts file with no edition key is regular.
    edition: Edition = "regular"
    dates: str
    publish_date: str
    teams: dict[int, Team]
    matchups: list[MatchupFacts]
    # None for a league with no median game. GLOSSARY.md, "Median game".
    median: MedianFacts | None
    table: list[Standing]
    awards: list[Award]
    # None in a playoff week, which has no Matchup of the Week.
    pick: Pick | None
    next: list[NextMatchup]
    history: list[SeasonHistory]
    ranks: list[PositionRank]
    # An old bundle has no leaders field.
    leaders: list[PositionLeader] = []
    # The positions of the leader boards, from the League settings. The League settings give them, so facts.json
    # does not hold them and the read of a saved bundle sets them again. The default is the five CPC boards.
    leader_positions: list[str] = Field(default=["QB", "RB", "WR", "TE", "DEF"], exclude=True)
    trades: list[Trade] = []
    # The name of each traded player with a lineup line, by player ID. The trade card reads it.
    trade_players: dict[str, str] = {}
    drops: list[DropLine] = []
    drop_source: Literal["nflverse", "sleeper", "none"] = "none"
    # Both brackets of a playoff week. None in a regular week.
    # A regular week leaves the three playoff keys out of facts.json, so its file stays as it was.
    brackets: Brackets | None = Field(default=None, exclude_if=lambda v: v is None)
    # The final place of each roster, once each place game has a result.
    places: dict[int, int] | None = Field(default=None, exclude_if=lambda v: v is None)
    # The fees of the toilet bowl. None for a regular week and for a client with no fees.
    fees: Fees | None = Field(default=None, exclude_if=lambda v: v is None)


class FactSheet(BaseModel):
    facts: dict[str, Fact]
    chapters: list[Chapter]


class BoardScores(BaseModel):
    """The three scores of a pool player, each from 0 to 1. A score with no input stays 0."""
    usage: float = 0.0
    environment: float = 0.0
    projection: float = 0.0


class LastLike(BaseModel):
    """The most recent winning claim at a player's position this season: the player, the team, the week, the bid."""
    player_id: str
    name: str
    roster_id: int
    team: str
    week: int
    bid: int


class WaiverPrice(BaseModel):
    """The bid to win of one pool player, a whole dollar, with the fact that holds its inputs."""
    bid: int
    fact: Fact
    # None when no claim at the position won this season.
    last_like: LastLike | None
    # Per budget left in the league, the count of other rosters with more budget left than a viewer at that level
    # can bid. The site looks it up.
    outbid: dict[int, int]


# The bucket reasons: best adds, trending, the two sneaky rules, and the two stash rules.
WaiverReason = Literal["board_score", "trending", "usage_rise", "behind_injury", "return", "handcuff"]


class ResearchClaim(BaseModel):
    """One research claim on a player from the web: one sentence, its source, and its stance.

    `stance` says whether the claim backs the engine's facts, disputes them, or is plain news.
    """
    text: str
    # The search can give a claim with no URL. The research step drops it, as it has no citation.
    url: str
    source: str
    date: str
    stance: Literal["backs", "disputes", "news"]


class ResearchOut(BaseModel):
    """The output of one research call: the claims on one player."""
    claims: list[ResearchClaim]


class WaiverPlayer(BaseModel):
    """One ranked player of a bucket. The week projection is for week N+1, the rest of season one for N+1 to 17."""
    player_id: str
    name: str
    position: str
    team: str
    week_projection: float
    ros_projection: float
    scores: BoardScores
    board_score: float
    # The adds across all Sleeper leagues in the last day. 0 when he is not in the trending file.
    trending_count: int = 0
    # The facts of the player. Every digit in a fact's text is in its numbers.
    facts: list[Fact] = []
    # None for a drop, and in a facts file saved before the price.
    price: WaiverPrice | None = None
    # The roster that holds a drop candidate and the pool player who beats him. None for a pool player.
    drop: "DropInfo | None" = None
    # The code of the rule that put him in the bucket. A drop candidate keeps his reason in his own record, so his
    # reason here is None. A facts file saved before the reasons has None too.
    reason: WaiverReason | None = None
    # The bye week of his team. None when the schedules are missing or show no bye.
    bye: int | None = None
    # The Sleeper injury status, such as Out or IR. None for a healthy player.
    injury_status: str | None = None
    # The week he is back, for a player who is out. None when he is healthy or no source knows the week.
    return_week: int | None = None
    # The research claims on him. Empty for a drop, for a player past the research cap, and in an older file.
    research: list[ResearchClaim] = []


class BudgetRow(BaseModel):
    """The FAAB budget left and the waiver order of one roster."""
    roster_id: int
    budget_left: int
    waiver_order: int


class WaiverBoard(BaseModel):
    """The board of one week: the buckets by key, each in rank order, and the budget table in roster order."""
    week: int
    built: datetime
    buckets: dict[str, list[WaiverPlayer]]
    budgets: list[BudgetRow]
    # True when the search failed for every player, so the page says the experts are missing this week.
    experts_missing: bool = False


class UsageWeek(BaseModel):
    """The usage of one player in one week, from the play by play, the snap counts, and the weekly player file.

    A share is in percent. The targets and the target share come from the weekly player file when it has a row
    for him that week, and from our count of the play by play when it does not.
    """
    week: int
    # The Sleeper code of the team he played for.
    team: str
    # None when the snap counts have no row for him, such as a player with no PFR ID in the id map.
    snaps: int | None
    snap_share: int | None
    targets: int
    target_share: int
    carries: int
    carry_share: int
    # The targets and the carries at the opponent's 20-yard line or closer.
    red_zone_touches: int
    # From the nflverse weekly player file. None when the file is missing or has no row for him that week.
    # A real value can be negative or above 100, because a target behind the line of scrimmage has negative air yards.
    air_yards_share: int | None = None
    # Weighted opportunity rating, 1.5 times the target share plus 0.7 times the air yards share. None as above.
    # It is a weighted sum and not a share, so a real value can be negative or above 100.
    wopr: int | None = None


class TeamWeek(BaseModel):
    """The counts of one team's offense in one week. The environment rates come from the sums of these counts."""
    week: int
    plays: int
    passes: int
    rushes: int
    rush_successes: int
    neutral_plays: int
    neutral_passes: int
    # The sums over the plays of nflverse epa and pass_oe. A week extract saved without them reads them as 0.
    epa: float = 0.0
    pass_oe: float = 0.0

    @property
    def epa_per_play(self) -> float:
        """The mean nflverse epa of the plays."""
        return self.epa / self.plays if self.plays else 0.0

    # The waiver rates are fractions, such as 0.55. This rate is in percentage points, such as 5.1, so do not mix them.
    @property
    def pass_rate_over_expected(self) -> float:
        """The mean pass_oe of the plays, in percentage points over the dropback rate the nflverse model expects."""
        return self.pass_oe / self.plays if self.plays else 0.0


class ExpectedGame(BaseModel):
    """The expected points of one player in one game, from ffopportunity, rescaled to the league scoring."""
    week: int
    game_id: str
    expected: float


class ExpectedPoints(BaseModel):
    """The expected window of each player by Sleeper ID, and the last week the file holds in full."""
    # The week N of the build, or N-1 when the file lacks the games of the last game day of week N.
    through_week: int
    # The last games played through `through_week`, in week order. A bye is not a game.
    players: dict[str, list[ExpectedGame]]


class WaiverClaim(BaseModel):
    """One waiver claim of the season: the bid, the player, his position, the week, and whether the claim won."""
    player_id: str
    roster_id: int
    # None when the players file has no row for the player.
    position: str | None
    week: int
    bid: int
    won: bool


# The reason code of a drop candidate whose snap share fell DROP_WEEKS weeks in a row.
THREE_FALLS = "three_falls"


class DropInfo(BaseModel):
    """The roster that holds a drop candidate, the rule that put him in the bucket, and the pool player who beats him.

    A pool player has no DropInfo, so the site tells a drop candidate by it.
    """
    roster_id: int
    # The team name of the roster that holds him.
    holder: str
    reason: str = THREE_FALLS
    # The best pool player at his position by rest of season projection.
    beaten_by: str
    beaten_by_name: str
    # The rest of season projection of beaten_by minus his, per remaining week, to one decimal.
    margin: float


# The playoff status of a roster in the odds engine.
OddsStatus = Literal["in", "out", "open"]


class TeamOdds(BaseModel):
    """The odds of one roster. Each odds number is a whole percent."""
    roster_id: int
    playoff: int
    bye: int
    # The most likely seed. None when the playoff odds are below SEED_SHOW_AT.
    seed: int | None
    status: OddsStatus


class Swing(BaseModel):
    """The playoff odds of both sides of one next-week game. Each side has its odds after a win and after a loss."""
    a: int
    b: int
    a_win: int
    a_loss: int
    b_win: int
    b_loss: int


class OddsResult(BaseModel):
    """The odds of every roster, keyed by roster ID, and the swing of each next-week game in pair order."""
    teams: dict[int, TeamOdds]
    swings: list[Swing]


class Bundle(BaseModel):
    data: WeekData
    sheet: FactSheet
    # The engine's odds of the week, so the rankings file gets them without a second run.
    # None before `ODDS_FROM_WEEK`, or in a facts file with no `odds` key.
    odds: OddsResult | None = None
    # The waiver board of the week, so a rewrite writes the week file without a second run.
    # None in a facts file with no `waiver` key.
    waiver: WaiverBoard | None = None


class Sentence(BaseModel):
    text: str
    fact_ids: list[str]
    # The roster tag: the team the sentence is about. Only the rankings chapter sets it, so the season
    # file can put each sentence in its team's row.
    roster_id: int | None = None


class Blurb(BaseModel):
    chapter: str
    sentences: list[Sentence]
    attempt: int
    fallback: bool


class WriterOut(BaseModel):
    """The structured output of one writer call."""

    sentences: list[Sentence]


class Verdict(BaseModel):
    index: int
    supported: bool
    reason: str


class VerifyOut(BaseModel):
    """The structured output of one verifier call."""

    verdicts: list[Verdict]


class JevAnswer(BaseModel):
    """The Jev answer of one sentence: the probability that every claim in it follows from the chapter facts."""

    index: int
    yes: float


class JevCheck(BaseModel):
    """The Jev check of one attempt. It logs only, so it never changes `passed`.

    A failed call has the error text and no answers, so a reader can tell a failed call from a "no".
    """

    model: str | None = None
    answers: list[JevAnswer] = []
    input_tokens: int | None = None
    error: str | None = None


class VerifyResult(BaseModel):
    chapter: str
    code_failures: list[str]
    verdicts: list[Verdict]
    passed: bool
    # The text of each sentence of the attempt, in order, so a failed sentence keeps its text. An old file has none.
    sentences: list[str] | None = None
    # None when the Jev check did not run, such as after a code failure, and in an old file.
    jev: JevCheck | None = None


class BuildRecord(BaseModel):
    """When a build started and which data sources it had. A false source was missing or incomplete."""

    started: datetime
    # An older record may also hold a "chart" key. The weekly build reads no chart.
    sources: dict[str, bool]
    # The time of the Sleeper fetch of this week's transactions.json. The page shows it and the history keeps it.
    fetched: datetime | None = None


class VerifyFile(BaseModel):
    """The content of verify.json. A version 1 file has no build record."""

    build: BuildRecord | None = None
    chapters: dict[str, list[VerifyResult]]


class DropPlay(BaseModel):
    game_id: str
    play_id: str
    air_yards: float
    # None when nflverse has no field position for the play. Such a drop is never in the end zone.
    yardline_100: float | None


class InjuryPlay(BaseModel):
    """The first play of the week where the play by play says a player was hurt."""
    # 5 is overtime, as the play by play writes it.
    quarter: int
    # The game clock as the play by play writes it, such as "10:04".
    clock: str
    # The away and home Sleeper team codes of the game.
    away: str
    home: str


class NflverseWeek(BaseModel):
    # sources says which of the four files gave data, so a chapter can say what it lacks.
    sources: dict[str, bool]
    gsis: dict[str, str]
    # None means the source gave no data for the week. An empty dict means no player matched.
    drops: dict[str, list[DropPlay]] | None
    injuries: dict[str, dict[int, str]] | None
    # The usage of the last `USAGE_SAVED_WEEKS` weeks by Sleeper ID, QB, RB, WR, and TE only. None in an
    # extract with no usage field, or when the play by play has no row for the week.
    usage: dict[str, list[UsageWeek]] | None = None
    # The offense counts of each week of the season by Sleeper team code. None as for the usage.
    environment: dict[str, list[TeamWeek]] | None = None
    # The expected points from ffopportunity. None in an extract with no expected field, or when the file is missing.
    expected: ExpectedPoints | None = None
    # The away and home Sleeper team codes of each NFL game of week N+1. None in an extract with no such field, or
    # when the schedule file is missing or has no game that week.
    next_games: list[tuple[str, str]] | None = None
    # The bye week of each NFL team by Sleeper team code. None in an extract with no such field, or when the schedule
    # file is missing or has no game of the season. A team with no clear bye in the file has no entry.
    bye_weeks: dict[str, int] | None = None
    # The first injury play of the week by Sleeper ID, from the play by play. None in an extract with no such field, or
    # when the play by play has no row for the week. A player with no injury play has no entry.
    injury_plays: dict[str, InjuryPlay] | None = None
    # The Eastern kickoff of each NFL game of week N by Sleeper team code. None in an extract with no such field, or when
    # the schedule file is missing or gives no kickoff time that week.
    kickoffs: dict[str, datetime] | None = None
