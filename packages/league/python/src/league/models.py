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

ProjectionsAhead = dict[int, dict[str, float]]


def sub(a: float, b: float) -> float:
    """Subtract on exact decimals, then round half up. Float subtraction drifts."""
    return r2(float(Decimal(str(a)) - Decimal(str(b))))


class Team(BaseModel):
    roster_id: int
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
    created: datetime
    accepted: datetime | None = None
    roster_ids: list[int]
    adds: dict[str, int]
    drops: dict[str, int]
    draft_picks: list[DraftPick]
    faab: list[FaabTransfer] = []


class PastWeek(BaseModel):
    week: int
    scores: dict[int, float]
    pairs: list[tuple[int, int]]
    points: dict[str, float]
    projections: dict[str, float]
    stats: dict[str, dict[str, float]]
    moves: list[Move]
    trades: list[Trade] = []
    positions: dict[str, str] = {}
    nfl_teams: dict[str, str] = {}
    starters: dict[int, list[str]] = {}
    rosters: dict[int, list[str]] = {}
    drops: list[Drop] = []
    points_key: str = DEFAULT_POINTS_KEY
    _team_totals: tuple[dict, dict, dict[str, dict[str, float]]] | None = PrivateAttr(default=None)


class UsageShare(BaseModel):
    """A share of the snaps or targets, in percent, over the last `weeks` weeks."""
    percent: int
    weeks: int
    direction: Literal["up", "down", "flat"] | None
    weeks_used: list[int]


class History(BaseModel):
    week: int
    weeks: dict[int, PastWeek]
    bracket_results: dict[int, dict[int, int]] = {}

    def complete(self) -> bool:
        """True when every week from 1 to the current week is present."""
        return all(w in self.weeks for w in range(1, self.week + 1))


class BracketMatch(BaseModel):
    """One game of a playoff bracket as the provider gives it. GLOSSARY.md, "Winners bracket", "Toilet bowl"."""
    round: int
    match: int
    place: int | None = None
    t1: int | None = None
    t2: int | None = None
    goes_on: int | None = None
    t1_from: tuple[Literal["w", "l"], int] | None = None
    t2_from: tuple[Literal["w", "l"], int] | None = None


class Week(BaseModel):
    season: int
    week: int
    teams: dict[int, Team]
    matchups: list[Matchup]
    next_matchups: list[tuple[int, int]]
    next_byes: list[int] = []
    last_regular_week: int | None = None
    moves: list[Move]
    last_scored_week: int
    season_start: date
    roster_slots: int = 0
    scoring: dict[str, float] = {}
    stats: dict[str, dict[str, float]] = {}
    schedule: dict[int, list[tuple[int, int]]] = {}
    projections_ahead: ProjectionsAhead = {}
    roster_positions: list[str] = []
    rosters: dict[int, dict[str, str]] = {}
    roster_players: dict[str, tuple[str, str | None]] = {}
    injuries: dict[str, str] = {}
    pool: dict[str, str] = {}
    sides: dict[int, Side] = {}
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
    games_from_cut: int
    schedule_strength: float | None
    strength_rank: int | None


AwardKey = Literal["game_changer", "top_scorer", "mvb", "underperformer", "overachiever"]
PickReason = Literal["Closest Finish", "Upset", "Top of the Table", "Playoff Stakes"]
StoryKind = Literal["streak", "shootout", "rematch", "revenge", "cut", "table"]


class Award(BaseModel):
    key: AwardKey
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
    value: float | None
    end_zone: int | None


class Shootout(BaseModel):
    """An NFL game of week N+1 by Sleeper team codes, with the recent pass rate over expected of each team."""
    away: str
    home: str
    away_rate: float
    home_rate: float
    away_games: int
    home_games: int


class Pick(BaseModel):
    matchup_id: int
    reason: PickReason
    scores: dict[str, float]


class Storyline(BaseModel):
    """One reason a next-week game matters. GLOSSARY.md, "Storyline", has the set of kinds."""
    kind: StoryKind
    weight: int
    roster_id: int | None = None
    length: int = 0
    week: int | None = None
    margin: float | None = None
    totals: tuple[float, float] | None = None
    teams: list[int] = []


class ByePlayer(BaseModel):
    """A player on a roster whose NFL team has its bye next week. GLOSSARY.md, "Bye line"."""
    player_id: str
    name: str
    position: str
    key: bool
    rank: int | None = Field(default=None, exclude=True)
    starts: int = Field(default=0, exclude=True)
    weeks: int = Field(default=0, exclude=True)


class NextMatchup(BaseModel):
    a: int
    b: int
    must_watch: bool
    reason: str | None
    storylines: list[Storyline] = Field(default=[], exclude=True)
    a_byes: list[ByePlayer] = []
    b_byes: list[ByePlayer] = []


class SeasonHistory(BaseModel):
    roster_id: int
    high: float
    low: float
    weeks_over: dict[int, int]
    new_high: bool
    new_low: bool
    average: float = 0.0
    trend: float | None = None
    streak: int = 0


class PowerRow(BaseModel):
    """One team in the power rankings of one week."""
    roster_id: int
    power_rank: int
    movement: int | None
    power_score: float
    values: dict[str, float]
    ranks: dict[str, int]
    head_to_head: tuple[int, int]
    median: tuple[int, int] | None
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
    of: int
    roster_id: int


class Fact(BaseModel):
    id: str
    text: str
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
    required: list[str] = []
    max_reactions: int = 1
    max_words: int | None = None
    callback_ids: list[str] = []


Kind = Literal["winners", "losers"]
Source = Literal["provider", "scores", "waits", "open"]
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
    final: bool


class Fees(BaseModel):
    """The two fees of the toilet bowl final of a client that sets them, and each fee owed so far."""
    last_place: int
    second_last_place: int
    owed: list[FeeOwed] = []


Edition = Literal["regular", "playoff"]


class WeekData(BaseModel):
    season: int
    week: int
    edition: Edition = "regular"
    dates: str
    publish_date: str
    teams: dict[int, Team]
    matchups: list[MatchupFacts]
    median: MedianFacts | None
    table: list[Standing]
    awards: list[Award]
    pick: Pick | None
    next: list[NextMatchup]
    history: list[SeasonHistory]
    ranks: list[PositionRank]
    leaders: list[PositionLeader] = []
    leader_positions: list[str] = Field(default=["QB", "RB", "WR", "TE", "DEF"], exclude=True)
    trades: list[Trade] = []
    trade_players: dict[str, str] = {}
    drops: list[DropLine] = []
    drop_source: Literal["nflverse", "sleeper", "none"] = "none"
    brackets: Brackets | None = Field(default=None, exclude_if=lambda v: v is None)
    places: dict[int, int] | None = Field(default=None, exclude_if=lambda v: v is None)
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
    last_like: LastLike | None
    outbid: dict[int, int]


WaiverReason = Literal["board_score", "trending", "usage_rise", "behind_injury", "return", "handcuff"]


class ResearchClaim(BaseModel):
    """One research claim on a player from the web: one sentence, its source, and its stance.

    `stance` says whether the claim backs the engine's facts, disputes them, or is plain news.
    """
    text: str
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
    trending_count: int = 0
    facts: list[Fact] = []
    price: WaiverPrice | None = None
    drop: "DropInfo | None" = None
    reason: WaiverReason | None = None
    bye: int | None = None
    injury_status: str | None = None
    return_week: int | None = None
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
    experts_missing: bool = False


class UsageWeek(BaseModel):
    """The usage of one player in one week, from the play by play, the snap counts, and the weekly player file.

    A share is in percent. The targets and the target share come from the weekly player file when it has a row
    for him that week, and from our count of the play by play when it does not.
    """
    week: int
    team: str
    snaps: int | None
    snap_share: int | None
    targets: int
    target_share: int
    carries: int
    carry_share: int
    red_zone_touches: int
    air_yards_share: int | None = None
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
    epa: float = 0.0
    pass_oe: float = 0.0

    @property
    def epa_per_play(self) -> float:
        """The mean nflverse epa of the plays."""
        return self.epa / self.plays if self.plays else 0.0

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
    through_week: int
    players: dict[str, list[ExpectedGame]]


class WaiverClaim(BaseModel):
    """One waiver claim of the season: the bid, the player, his position, the week, and whether the claim won."""
    player_id: str
    roster_id: int
    position: str | None
    week: int
    bid: int
    won: bool


THREE_FALLS = "three_falls"


class DropInfo(BaseModel):
    """The roster that holds a drop candidate, the rule that put him in the bucket, and the pool player who beats him.

    A pool player has no DropInfo, so the site tells a drop candidate by it.
    """
    roster_id: int
    holder: str
    reason: str = THREE_FALLS
    beaten_by: str
    beaten_by_name: str
    margin: float


OddsStatus = Literal["in", "out", "open"]


class TeamOdds(BaseModel):
    """The odds of one roster. Each odds number is a whole percent."""
    roster_id: int
    playoff: int
    bye: int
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
    odds: OddsResult | None = None
    waiver: WaiverBoard | None = None


class Sentence(BaseModel):
    text: str
    fact_ids: list[str]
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
    sentences: list[str] | None = None
    jev: JevCheck | None = None


class BuildRecord(BaseModel):
    """When a build started and which data sources it had. A false source was missing or incomplete."""

    started: datetime
    sources: dict[str, bool]
    fetched: datetime | None = None


class VerifyFile(BaseModel):
    """The content of verify.json. A version 1 file has no build record."""

    build: BuildRecord | None = None
    chapters: dict[str, list[VerifyResult]]


class DropPlay(BaseModel):
    game_id: str
    play_id: str
    air_yards: float
    yardline_100: float | None


class InjuryPlay(BaseModel):
    """The first play of the week where the play by play says a player was hurt."""
    quarter: int
    clock: str
    away: str
    home: str


class NflverseWeek(BaseModel):
    sources: dict[str, bool]
    gsis: dict[str, str]
    drops: dict[str, list[DropPlay]] | None
    injuries: dict[str, dict[int, str]] | None
    usage: dict[str, list[UsageWeek]] | None = None
    environment: dict[str, list[TeamWeek]] | None = None
    expected: ExpectedPoints | None = None
    next_games: list[tuple[str, str]] | None = None
    bye_weeks: dict[str, int] | None = None
    injury_plays: dict[str, InjuryPlay] | None = None
    kickoffs: dict[str, datetime] | None = None
