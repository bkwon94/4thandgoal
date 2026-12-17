"""
The raw provider shapes: one pydantic model per raw file, at the HTTP call.
The protocol and the Sleeper adapter both read them, so the protocol does not depend on the adapter.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict


class _Raw(BaseModel):
    model_config = ConfigDict(extra="allow")


class RawState(_Raw):
    """The NFL state: the season and the week that Sleeper shows."""
    season: str
    display_week: int
    season_start_date: str


class RawLeagueSettings(_Raw):
    """The settings object of league.json: the scored week, the reserve slots, the waiver budget, and the sizes."""
    last_scored_leg: int
    reserve_slots: int
    waiver_budget: int
    num_teams: int | None = None
    playoff_teams: int | None = None
    playoff_week_start: int | None = None
    league_average_match: int = 0
    playoff_seed_type: int = 0


class RawLeague(_Raw):
    """The league from league.json: the lineup slots, the settings, and the scoring. The season, the status, and the
    league of the season before name the place of the league in its chain of seasons."""
    roster_positions: list[str]
    settings: RawLeagueSettings
    scoring_settings: dict[str, float]
    name: str = ""
    season: str = ""
    status: str = ""
    previous_league_id: str | None = None


class UserMetadata(_Raw):
    team_name: str | None = None
    avatar: str | None = None


class RawUser(_Raw):
    """One user of the league from users.json."""
    user_id: str
    display_name: str
    avatar: str | None = None
    metadata: UserMetadata | None = None


class RosterSettings(_Raw):
    """The settings object of one roster in rosters.json: the record, the points, and the waiver state."""
    fpts: int
    fpts_decimal: int = 0
    wins: int
    losses: int
    waiver_budget_used: int
    waiver_position: int


class RawRoster(_Raw):
    """One roster of the league from rosters.json."""
    roster_id: int
    owner_id: str
    players: list[str] | None
    settings: RosterSettings


class RawMatchup(_Raw):
    """One roster in one week. Two rows with the same matchup_id are a pair. A bye has matchup_id None."""
    roster_id: int
    matchup_id: int | None
    points: float
    players: list[str] | None = None
    starters: list[str] | None = None
    players_points: dict[str, float] | None = None


class TransactionSettings(_Raw):
    waiver_bid: int | None = None


class RawTransaction(_Raw):
    """One move of one week from transactions.json: a waiver claim, a free agent pickup, or a trade."""
    transaction_id: str
    type: str
    status: str
    leg: int
    created: int
    roster_ids: list[int]
    adds: dict[str, int] | None
    drops: dict[str, int] | None
    settings: TransactionSettings | None = None
    draft_picks: list[dict] | None = None
    waiver_budget: list[dict] | None = None


class RawProjection(_Raw):
    """One player's projection row for one week."""
    player_id: str
    stats: dict[str, float]


class RawStatPlayer(_Raw):
    position: str | None = None


class RawStatLine(_Raw):
    """One player's stat line for one week. A player whose game has not started has no game id yet."""
    player_id: str
    stats: dict[str, float]
    team: str | None = None
    game_id: str | None = None
    player: RawStatPlayer | None = None


class RawTrending(_Raw):
    """One row of trending.json: the adds of one player across all Sleeper leagues in the last day."""
    player_id: str
    count: int


class SchedulePair(_Raw):
    """One roster in one future week of schedule.json, with only the keys of its pair."""
    roster_id: int
    matchup_id: int | None


class RawScheduleWeek(_Raw):
    """One future week of schedule.json."""
    week: int
    matchups: list[SchedulePair]


class RawAheadWeek(_Raw):
    """The half-PPR projection of each player in one week ahead, by player id."""
    week: int
    projections: dict[str, float]


class RawBracketMatch(_Raw):
    """One match of the winners bracket from bracket.json, or of the losers bracket. A dump must give back the file, so
    the extras stay."""
    r: int
    m: int
    t1: int | None = None
    t2: int | None = None
    p: int | None = None
    w: int | None = None
    l: int | None = None
    t1_from: dict[Literal["w", "l"], int] | None = None
    t2_from: dict[Literal["w", "l"], int] | None = None


class RawPastWeek(_Raw):
    """The raw files of one past week that the history keeps."""
    model_config = ConfigDict(extra="allow", validate_assignment=True)

    matchups: list[RawMatchup]
    transactions: list[RawTransaction]
    stats: list[RawStatLine] | None
    projections: list[RawProjection]

    def file_json(self, name: str) -> object:
        """The JSON of the raw file `name`, in the shape Sleeper sent it."""
        return self.model_dump(mode="json", exclude_unset=True, include={name})[name]


class RawWeek(RawPastWeek):
    """The whole raw set of one week: one field per raw file.

    The schedule, the projections ahead, and the trending file can be absent. An absent one leaves its field None.
    """
    state: RawState
    league: RawLeague
    users: list[RawUser]
    rosters: list[RawRoster]
    matchups_next: list[RawMatchup]
    players: dict[str, dict]
    bracket: list[RawBracketMatch]
    losers_bracket: list[RawBracketMatch] | None = None
    schedule: list[RawScheduleWeek] | None = None
    projections_ahead: list[RawAheadWeek] | None = None
    trending: list[RawTrending] | None = None


DraftType = Literal["auction", "snake", "linear"]


class RawDraftSettings(_Raw):
    """The settings object of draft.json. An auction has a budget, and a snake has none."""
    teams: int
    rounds: int
    budget: int | None = None


class RawPickMetadata(_Raw):
    """The metadata of one pick in picks.json: the player at the time of the draft and, in an auction, the price."""
    first_name: str
    last_name: str
    position: str
    amount: str | None = None


class RawDraftPick(_Raw):
    """One pick of picks.json. The roster id is the drafter, and in an auction the pick number is the order of sale."""
    pick_no: int
    round: int
    roster_id: int
    player_id: str
    metadata: RawPickMetadata


class RawDraft(_Raw):
    """The draft of a season: the type and the settings of draft.json, and the picks of picks.json."""
    type: DraftType
    settings: RawDraftSettings
    picks: list[RawDraftPick]


class RawSeason(_Raw):
    """One whole season of a league, read live: the league, the users, the rosters, the draft, each scored week, both
    brackets, and the players file. Each week holds its matchups, its transactions, its stats, and its projections."""
    league: RawLeague
    users: list[RawUser]
    rosters: list[RawRoster]
    draft: RawDraft
    weeks: dict[int, RawPastWeek]
    winners_bracket: list[RawBracketMatch]
    losers_bracket: list[RawBracketMatch]
    players: dict[str, dict]
