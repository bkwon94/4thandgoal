"""
The Writer that runs `claude -p` on the subscription of Brian, with no API key, and the choice of the writer of a run:
the Claude API when the env has a key, else `claude -p`. The upkeep job of ADR 0046 runs `claude -p` the same way.
"""
import json
import os
import subprocess
from collections.abc import Callable, Mapping

import anthropic
from pydantic import BaseModel, ValidationError

from facts.writer import ClaudeWriter
from league.claude_errors import WriterError
from league.claude_port import Writer

API_KEY = "ANTHROPIC_API_KEY"
CLAUDE_CODE = "claude -p"
CLAUDE_API = "the Claude API"
CLAUDE_CODE_MODEL = "opus"
CLAUDE_CODE_SECONDS = 300

Run = Callable[[list[str], str], subprocess.CompletedProcess[str]]
OnUsage = Callable[[anthropic.types.Usage], None]


def run_claude(argv: list[str], prompt: str) -> subprocess.CompletedProcess[str]:
    """Run `argv` with the prompt on stdin, in an env with no API key, so `claude -p` uses the subscription."""
    env = {name: value for name, value in os.environ.items() if name != API_KEY}
    return subprocess.run(argv, input=prompt, capture_output=True, text=True, env=env, check=False,
                          timeout=CLAUDE_CODE_SECONDS)


def claude_argv(output_model: type[BaseModel], system: str | None) -> list[str]:
    """The command of one call: no tool, no setting file, no saved session, and the JSON schema of the output."""
    argv = ["claude", "-p", "--model", CLAUDE_CODE_MODEL, "--output-format", "json",
            "--json-schema", json.dumps(output_model.model_json_schema()), "--tools", "", "--setting-sources", "",
            "--no-session-persistence"]
    return argv if system is None else [*argv, "--system-prompt", system]


class ClaudeCodeWriter:
    """The Writer port on `claude -p`. It takes a text prompt only, and it ignores the cache, the effort, the tools,
    and the model of a call: `claude -p` sets them. `on_usage` gets the usage of each answer, as on ClaudeWriter.
    """

    def __init__(self, run: Run = run_claude, on_usage: OnUsage | None = None):
        self._run = run
        self._on_usage = on_usage

    def parse(
        self, content: str | list[dict], output_model: type[BaseModel], system: str | None = None,
        cache_ttl: str | None = None, effort: str = "high", tools: list[dict] | None = None,
        model: str | None = None,
    ) -> BaseModel:
        if not isinstance(content, str):
            raise WriterError("claude -p takes a text prompt only.")
        try:
            done = self._run(claude_argv(output_model, system), content)
        except subprocess.TimeoutExpired as err:
            raise WriterError(f"claude -p gave no answer in {CLAUDE_CODE_SECONDS} s.") from err
        if done.returncode != 0:
            raise WriterError(f"claude -p ended with exit code {done.returncode}: {(done.stderr or done.stdout)[-400:]}")
        try:
            answer = json.loads(done.stdout)
        except json.JSONDecodeError as err:
            raise WriterError(f"claude -p gave no JSON: {done.stdout[-400:]}") from err
        if answer.get("is_error"):
            raise WriterError(f"claude -p failed: {answer.get('result')}")
        if self._on_usage is not None and answer.get("usage"):
            self._on_usage(anthropic.types.Usage.model_validate(answer["usage"]))
        if answer.get("structured_output") is None:
            raise WriterError(f"claude -p gave no structured output for {output_model.__name__}.")
        try:
            return output_model.model_validate(answer["structured_output"])
        except ValidationError as err:
            raise WriterError(f"claude -p gave an output that is no {output_model.__name__}: {err}") from err


def pick_writer(env: Mapping[str, str], on_usage: OnUsage | None = None) -> tuple[str, Writer]:
    """The name and the writer of a run: the Claude API when the env has a key, else `claude -p` on the
    subscription, at no API cost."""
    if env.get(API_KEY):
        return CLAUDE_API, ClaudeWriter(on_usage=on_usage)
    return CLAUDE_CODE, ClaudeCodeWriter(on_usage=on_usage)
