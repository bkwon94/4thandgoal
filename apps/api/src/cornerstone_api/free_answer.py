"""
The free answer of the ask box: Claude Sonnet 5.5 reads this season's data with at most 4 tool calls, Jev checks each
sentence against the tool results after the last word, and only a checked text streams through VercelAIAdapter to useChat.
"""
import hashlib
import json
import logging
import threading
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

import anyio
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from pydantic_ai import Agent, RunContext
from pydantic_ai.capabilities import Caching
from pydantic_ai.models import Model
from pydantic_ai.models.anthropic import AnthropicModelSettings
from pydantic_ai.ui.vercel_ai.response_types import BaseChunk, DoneChunk, FinishChunk, StartChunk

from analyzer.routes import ServedClient
from cornerstone_api import free_feed, free_game, free_tools, free_topic
from cornerstone_api.answer_store import AnswerStore
from cornerstone_api.ask import QUESTION_MAX, WEEK_MAX, Asker, ClientAsker, Route
from cornerstone_api.chat_turns import Turn, Turns, turn_messages, turns_instructions
from cornerstone_api.claude_stream import Checker, Outcome, Writer, adapter, checked_answer, data, kept_text
from cornerstone_api.free_blocks import BLOCK, Block, ReadyBlock, row_sentences
from cornerstone_api.free_wording import INSTRUCTIONS, TOPIC_BLOCK_TOOL, rewrite_prompt, run_instructions
from cornerstone_api.personal_facts import _ahead
from cornerstone_api.personal_topics import LiveCache, _load
from cornerstone_api.season import check_season
from cornerstone_api.start_sit import load_live_week
from facts.writer import route_model
from league.live import season_raw
from league.paths import history_root
from league.season_inputs import SeasonInputs
from managers.grade import roster_places

logger = logging.getLogger(__name__)

router = APIRouter()

# The route table maps the free answer to its model and its effort (decision 04 and the spec).
ROUTE = route_model("free_answer")
# The hard cap of the spec. It holds an answer to about 10 to 20 s and under about $0.15 (decision 12).
TOOL_CALLS_MAX = 4
# A short answer needs few tokens, but a cut answer is worse than a long one, so the cap leaves room for the thinking.
MAX_TOKENS = 16000
# The tool result past the cap. Claude then answers with what it found.
LIMIT_RESULT = {"error": f"The limit of {TOOL_CALLS_MAX} tool calls is used up. Answer with what you found, and say "
                         "what you could not find."}
# The read of each tool by its name, so a repeat question reads the same data again for the key of its kept answer.
READERS: dict[str, Callable[..., dict]] = {
    "standings": free_tools.standings,
    "week_results": free_tools.week_results,
    "week_moves": free_tools.week_moves,
    "season_moves": free_tools.season_moves,
    "team_roster": free_tools.team_roster,
    "player_log": free_tools.player_log,
    "roster_grades": free_tools.roster_grades,
    "moves_feed": free_feed.moves_feed,
    "nfl_game": free_game.nfl_game,
    "topic_block": free_topic.topic_block,
}
# The display tool of a block. It reads no data, so it does not count toward the cap, and its calls never stream.
DISPLAY_TOOL = "show_block"
# The tool result of a second call of the display tool. An answer shows one block at most.
ONE_BLOCK = {"error": "This answer already shows a block. Finish with the text."}
# The tool result of a ready block that no data tool of the answer built.
NO_READY_BLOCK = {"error": "No tool result of this answer has that block_id. Show a block of your own, or finish "
                           "with the text."}
# The topic of the two rows of a kept free answer in the AnswerStore: the reads of the question, and the answer.
READS_TOPIC = "free_reads"
ANSWER_TOPIC = "free"


@dataclass
class FreeDeps:
    """What the tools of one answer read, the count of their calls, each result by the name of its call, and the tool
    and the arguments of each call by the same name."""

    data: free_tools.SeasonData
    calls: int = 0
    results: dict[str, Any] = field(default_factory=dict)
    reads: dict[str, tuple[str, dict]] = field(default_factory=dict)
    # The block of the run, and the prompt count of the run that showed it, so the rewrite can show its own block.
    block: Block | None = None
    block_run: int = 0
    # The block that each data tool built, by the `block_id` of its result, which the display tool can show whole.
    ready: dict[str, dict] = field(default_factory=dict)
    run: int = 0
    lock: threading.Lock = field(default_factory=threading.Lock)


AGENT = Agent(
    f"anthropic:{ROUTE.model}",
    name="free_answer",
    deps_type=FreeDeps,
    instructions=INSTRUCTIONS,
    model_settings=AnthropicModelSettings(anthropic_effort=ROUTE.effort, max_tokens=MAX_TOKENS),
    capabilities=[Caching()],
    defer_model_check=True,
)


def _call(ctx: RunContext[FreeDeps], name: str, tool: str, **args: Any) -> dict:
    """One tool call under the cap. Past the cap, the call reads nothing and says so."""
    with ctx.deps.lock:
        if ctx.deps.calls >= TOOL_CALLS_MAX:
            return LIMIT_RESULT
        ctx.deps.calls += 1
    result, block = read(ctx.deps.data, name, tool, args)
    with ctx.deps.lock:
        ctx.deps.results[name] = result
        ctx.deps.reads[name] = (tool, args)
        if block is not None:
            ctx.deps.ready[name] = block
    return result


def read(data: free_tools.SeasonData, name: str, tool: str, args: dict) -> tuple[dict, dict | None]:
    """The result of one read, and the block that its tool built, if any. The block leaves the result, and the result
    names it by `block_id`, so Claude shows it with no copy of its values. Any kind of block passes, so a tool that
    builds a new kind needs no change here."""
    result = READERS[tool](data, **args)
    block = result.pop("block", None)
    if block is not None:
        result["block_id"] = name
    return result, block


@AGENT.tool
def standings(ctx: RunContext[FreeDeps]) -> dict:
    """The standings of the league: each team's record, head-to-head record, points for, and points against."""
    return _call(ctx, "standings", "standings")


@AGENT.tool
def week_results(ctx: RunContext[FreeDeps], week: int) -> dict:
    """The score of each game of one fantasy week, its winner, the median score, and the high and low scores."""
    return _call(ctx, f"week_results_week_{week}", "week_results", week=week)


@AGENT.tool
def week_moves(ctx: RunContext[FreeDeps], week: int) -> dict:
    """The trades, the waiver claims with their FAAB bids, the free agent adds, and the drops of one fantasy week."""
    return _call(ctx, f"week_moves_week_{week}", "week_moves", week=week)


@AGENT.tool
def season_moves(ctx: RunContext[FreeDeps]) -> dict:
    """The trades, the waiver claims with their FAAB bids, the free agent adds, and the drops of every week so far."""
    return _call(ctx, "season_moves", "season_moves")


@AGENT.tool
def team_roster(ctx: RunContext[FreeDeps], team: str) -> dict:
    """The players on one team of the league now, with each player's position, fantasy points this season, injury
    status, and whether he can play now."""
    return _call(ctx, f"team_roster_{team}", "team_roster", team=team)


@AGENT.tool
def roster_grades(ctx: RunContext[FreeDeps]) -> dict:
    """The roster grade of every team of the league now, best first: the letter, the place of the roster in the
    league, and the rank of each of the three parts of the grade."""
    return _call(ctx, "roster_grades", "roster_grades")


@AGENT.tool
def moves_feed(ctx: RunContext[FreeDeps], week: int | None = None) -> dict:
    """The moves of one fantasy week, newest first, with the day of each and the count of each day: the trades with
    what each team got, the waiver claims with their FAAB bids, the free agent adds, and their drops. Leave out `week`
    for the live week, the week now in play, which "this week" means. The result has a ready feed block."""
    return _call(ctx, "moves_feed" if week is None else f"moves_feed_week_{week}", "moves_feed",
                 **({} if week is None else {"week": week}))


@AGENT.tool
def nfl_game(ctx: RunContext[FreeDeps], team: str, position: str | None = None) -> dict:
    """The next game of one NFL team, such as "Bears": the projected points of each team and the expected margin, the
    defense of the opponent against `position` (QB, RB, WR, or TE) among the 32 defenses, and the pass share of each
    team against the league. Leave out `position` for all positions. The result has a ready NFL game card."""
    return _call(ctx, f"nfl_game_{team}" + ("" if position is None else f"_{position}"), "nfl_game", team=team,
                 **({} if position is None else {"position": position}))


@AGENT.tool(description=TOPIC_BLOCK_TOOL)
def topic_block(ctx: RunContext[FreeDeps], topic: free_topic.TopicBlock) -> dict:
    return _call(ctx, f"topic_block_{topic}", "topic_block", topic=topic)


@AGENT.tool
def player_log(ctx: RunContext[FreeDeps], player: str) -> dict:
    """The game log of one NFL player this season: fantasy points and main stats each week, the league team that held
    him, his injury status now, and whether he can play now."""
    return _call(ctx, f"player_log_{player}", "player_log", player=player)


@AGENT.tool(name=DISPLAY_TOOL)
def show_block(ctx: RunContext[FreeDeps], block: Block) -> dict:
    """Show one block under the lead sentence: a ranked "list", a comparison "table" of at most 4 columns and 12 rows,
    or a "player" card, with every value copied from the tool results of your earlier calls. Or show the "ready" block
    of a tool result by its `block_id`. Call it once at most."""
    with ctx.deps.lock:
        if ctx.deps.block is not None and ctx.deps.block_run == ctx.deps.run:
            return ONE_BLOCK
        if isinstance(block, ReadyBlock) and block.block_id not in ctx.deps.ready:
            return NO_READY_BLOCK
        ctx.deps.block, ctx.deps.block_run = block, ctx.deps.run
    return {"shown": True}


def shown_block(deps: FreeDeps) -> tuple[dict, list[str]] | None:
    """The block of the run that just ended, as JSON, and its row sentences for the check. A rewrite that shows no new
    block keeps the block of the first run, so the check reads it again. The next run counts as a new run."""
    deps.run += 1
    if deps.block is None:
        return None
    if isinstance(deps.block, ReadyBlock):
        return deps.ready[deps.block.block_id], row_sentences(deps.block)
    return BLOCK.dump_python(deps.block, mode="json", exclude_none=True), row_sentences(deps.block)


class FreeRequest(BaseModel):
    """The body of a free answer, as the route of the ask box, with the earlier turns of the Thread. useChat adds its
    own fields, such as the messages, and the route reads none of them, so a client never writes the prompt of Claude.
    Each turn is plain text under its cap, and Claude reads it as context only. The season is the season of the build
    of the page, and None is the current season."""

    model_config = ConfigDict(extra="ignore")

    question: str = Field(min_length=1, max_length=QUESTION_MAX)
    roster_id: int
    week: int = Field(ge=1, le=WEEK_MAX)
    turns: Turns = Field(default_factory=list)
    season: int | None = None


def question_key(question: str, instructions: str, turns: list[Turn] | None = None) -> str:
    """The key of the reads of a question: its text, the run instructions with Your team, the week, and the team that
    the question names, the wording and the model that answer it, and the earlier turns of the Thread. A question with
    no turns keeps the key it had with no turns field, and a follow-up never reads the answer of another chat."""
    body: dict[str, Any] = {"question": question, "run": instructions, "instructions": INSTRUCTIONS,
                            "model": ROUTE.model, "effort": ROUTE.effort}
    if turns:
        body["turns"] = [turn.model_dump() for turn in turns]
    return hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()


def answer_key(base: str, results: dict[str, Any]) -> str:
    """The key of a free answer: the key of its question plus the data it read (decision 11). A new week, a trade, or a
    waiver claim changes a tool result, so the key changes and Claude writes a fresh answer."""
    body = {"question": base, "results": results}
    return hashlib.sha256(json.dumps(body, sort_keys=True, default=str).encode()).hexdigest()


def keep(store: AnswerStore, base: str, roster_id: int, deps: FreeDeps, text: str, now: datetime,
         block: dict | None = None) -> None:
    """Keep a checked free answer: the reads of its question, and its text and its block under the key of the data it
    read."""
    reads = [[name, tool, args] for name, (tool, args) in deps.reads.items()]
    store.put(base, READS_TOPIC, roster_id, {"reads": reads}, now)
    store.put(answer_key(base, deps.results), ANSWER_TOPIC, roster_id,
              {"text": text, **({"block": block} if block is not None else {})}, now)


def kept_answer(store: AnswerStore, base: str, data: free_tools.SeasonData) -> dict | None:
    """The kept answer of a repeat question, or None. The reads of the last checked answer run again on the data now,
    so the key holds only while each result is the same. The tools read code and saved data, with no Claude call."""
    reads = store.get(base)
    if reads is None:
        return None
    results = {name: read(data, name, tool, args)[0] for name, tool, args in reads["reads"]}
    return store.get(answer_key(base, results))


async def kept_stream(route: Route, teams: dict[int, str], text: str,
                      block: dict | None = None) -> AsyncIterator[BaseChunk]:
    """The whole stream of a kept free answer: its text and its block at once with its check, and the Suggestion of a
    half fit."""
    named = next((rid for rid, name in teams.items() if name == route.team), None)
    yield StartChunk()
    async for chunk in kept_text(text, block):
        yield chunk
    if route.suggestion is not None:
        yield data("suggestion", {"topic": route.suggestion, "team": named})
    yield FinishChunk(finish_reason="stop")
    yield DoneChunk()


async def answer_stream(asker: Asker, route: Route, question: str, roster_id: int, deps: FreeDeps,
                        instructions: str, model: Model | None = None,
                        store: AnswerStore | None = None, turns: list[Turn] | None = None) -> AsyncIterator[BaseChunk]:
    """The whole stream of one free answer: the steps, the check, at most one rewrite, the text that passed, and the
    Suggestion of a half fit or the honest miss of a second failed check.

    The Suggestion names the roster of the team that the question names, or None for Your team. A test gives `model`,
    and the real app gives None, so the run takes the model of the agent. A checked answer goes to `store`. Claude
    reads the earlier `turns` of the Thread as messages before the question, and the check reads their answers too.
    """
    named = next((rid for rid, name in deps.data.teams.items() if name == route.team), None)
    your_team = deps.data.teams[roster_id]
    writer = Writer(label="free answer", agent=AGENT, prompt=question, deps=deps, instructions=instructions,
                    model=model, rewrite=rewrite_prompt, tool_calls=lambda: deps.calls,
                    history=turn_messages(turns or []), display_tool=DISPLAY_TOOL, block=lambda: shown_block(deps))
    checker = Checker(question=question, your_team=your_team, results=deps.results, closest=route.closest,
                      turns=turns or [])
    outcome = Outcome()
    yield StartChunk()
    async for chunk in checked_answer(asker, writer, checker, roster_id, outcome):
        yield chunk
    if outcome.end == "checked" and store is not None:
        await anyio.to_thread.run_sync(keep, store, question_key(question, instructions, turns), roster_id, deps,
                                       outcome.text, asker.clock(), outcome.block)
    if outcome.end == "checked" and route.suggestion is not None:
        yield data("suggestion", {"topic": route.suggestion, "team": named})
    if outcome.end == "an honest miss":
        await anyio.to_thread.run_sync(asker.misses.write, question, roster_id, your_team, route.closest, asker.clock())
    yield FinishChunk(finish_reason="stop")
    yield DoneChunk()


def season_data(served: Any, season: int, week: int, teams: dict[int, str],
                live: LiveCache, roster_id: int) -> free_tools.SeasonData:
    """The data of one answer for the client of `served` and the team of `roster_id`: the saved weeks 1 to `week`, the
    live Sleeper fetch, the roster grades and the personal facts of the live league in `live`, the cache that stack_up
    reads, the live week of Start or sit, and the published weeks of the client."""
    client = served.client

    def league():
        return live.get_or_load(season, lambda: _load(served, season, live))

    def fetch_raw():
        return season_raw(season, client, served.sources.fetch_sleeper)

    def fetch_grades() -> free_tools.LeagueGrades:
        # The free answer reads the same cached live league as stack_up, so both give the same grade of a team. The
        # loader and the projections ahead come from the personal Topics as they are, so no second loader exists.
        loaded = league()
        snapshot = loaded.snapshot
        inputs = SeasonInputs(history=snapshot.stats, snapshot=snapshot, projections_ahead=_ahead(snapshot))
        return free_tools.LeagueGrades(grades=loaded.grades, places=roster_places(inputs))

    return free_tools.SeasonData(season=season, week=week, teams=teams,
                                 history_root=history_root(client.folder, season),
                                 points_key=client.settings.points_key, median_game=client.settings.median_game,
                                 last_regular_week=client.settings.last_regular_week, fetch_raw=fetch_raw, fetch_grades=fetch_grades, tz=client.tz,
                                 fetch_def_projections=served.sources.fetch_def_projections,
                                 roster_id=roster_id, client_folder=client.folder,
                                 fetch_personal=lambda topic, rid: league().facts(topic, rid),
                                 fetch_week=lambda: load_live_week(served.sources, season))


@router.post("/ask/free")
async def free(body: FreeRequest, asker: ClientAsker, served: ServedClient,
               request: Request) -> StreamingResponse:
    """The stream of one free answer. It reads the free route that the ask route gave for the same question, team, and
    week, so the question gets no second Jev request. A question with no kept free route gets 409 and no Claude call,
    so only a question that Jev routes to a free answer reaches Claude, whatever the client sends."""
    check_season(body.season, asker.season)
    rosters = await anyio.to_thread.run_sync(asker.rosters)
    if body.roster_id not in rosters:
        raise HTTPException(status_code=422, detail="Pick your team again.")
    question = body.question.strip()
    route = asker.free_routes.get(body.roster_id, body.week, question)
    if route is None:
        logger.info("A free answer had no free route from the ask route, so it makes no Claude call")
        raise HTTPException(status_code=409, detail="This question has no free answer. Ask again.")
    deps = FreeDeps(data=season_data(served, asker.season, body.week, rosters,
                                     request.app.state.live[request.path_params["slug"]], body.roster_id))
    instructions = turns_instructions(run_instructions(asker.season, body.week, rosters[body.roster_id], route.team),
                                      body.turns)
    store: AnswerStore = request.app.state.kept[request.path_params["slug"]]
    # A kept answer costs nothing, so it comes back before the caps, as a kept personal Answer does.
    kept = await anyio.to_thread.run_sync(kept_answer, store, question_key(question, instructions, body.turns),
                                          deps.data)
    if kept is not None:
        logger.info("A free answer came from the store, with no Claude call")
        return adapter(AGENT, question).streaming_response(kept_stream(route, rosters, kept["text"],
                                                                                 kept.get("block")))
    hit = await anyio.to_thread.run_sync(asker.caps.check, body.roster_id, asker.clock())
    if hit is not None:
        # The ask route gives the cap line first, so only a client that skips it gets here. It makes no Claude call.
        logger.info("A free answer stopped at the %s cap, with no Claude call", hit.cap)
        raise HTTPException(status_code=429, detail={"cap": hit.cap, "line": hit.line})
    stream = answer_stream(asker, route, question, body.roster_id, deps, instructions, request.app.state.free_model,
                           store, body.turns)
    return adapter(AGENT, question).streaming_response(stream)
