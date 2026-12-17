"""
Tests of the writer on `claude -p` and of the choice of the writer. A test hands the writer a run that gives the saved
answer of a real `claude -p` call, so no test starts Claude or reads a key.
"""
import json
import subprocess
from pathlib import Path

import pytest

from facts.claude_code import (
    CLAUDE_API,
    CLAUDE_CODE,
    ClaudeCodeWriter,
    pick_writer,
)
from facts.writer import ClaudeWriter
from league.claude_errors import WriterError
from league.models import WriterOut

SAVED = Path(__file__).resolve().parent / "fixtures" / "claude-p-writer-out.json"


def _answer(stdout: str, code: int = 0):
    calls: list[tuple[list[str], str]] = []

    def run(argv: list[str], prompt: str) -> subprocess.CompletedProcess[str]:
        calls.append((argv, prompt))
        return subprocess.CompletedProcess(argv, code, stdout=stdout, stderr="")
    return run, calls


def test_the_writer_sends_the_prompt_on_stdin_with_the_schema_and_no_tool_and_reads_the_structured_output():
    run, calls = _answer(SAVED.read_text(encoding="utf-8"))
    usage = []
    out = ClaudeCodeWriter(run, on_usage=usage.append).parse("Facts: F1.", WriterOut, system="You write.")
    assert isinstance(out, WriterOut)
    assert out.sentences[0].fact_ids == ["F1"]
    argv, prompt = calls[0]
    assert argv[:2] == ["claude", "-p"] and prompt == "Facts: F1."
    assert argv[argv.index("--system-prompt") + 1] == "You write."
    assert argv[argv.index("--tools") + 1] == ""
    assert json.loads(argv[argv.index("--json-schema") + 1]) == WriterOut.model_json_schema()
    assert usage[0].output_tokens == 153


@pytest.mark.parametrize("stdout, code", [
    ("", 1),
    ("not json", 0),
    (json.dumps({"is_error": True, "result": "Credit balance is too low"}), 0),
    (json.dumps({"is_error": False, "result": "text", "structured_output": None}), 0),
    (json.dumps({"is_error": False, "structured_output": {"sentences": "no list"}}), 0),
])
def test_a_failed_call_raises_the_writer_error_so_the_build_falls_back(stdout, code):
    run, _ = _answer(stdout, code)
    with pytest.raises(WriterError):
        ClaudeCodeWriter(run).parse("Facts.", WriterOut)


def test_a_run_with_the_api_key_writes_with_the_claude_api():
    name, writer = pick_writer({"ANTHROPIC_API_KEY": "set"})
    assert name == CLAUDE_API and isinstance(writer, ClaudeWriter)


@pytest.mark.parametrize("env", [{}, {"ANTHROPIC_API_KEY": ""}])
def test_a_run_with_no_api_key_writes_with_claude_p_on_the_subscription(env):
    name, writer = pick_writer(env)
    assert name == CLAUDE_CODE and isinstance(writer, ClaudeCodeWriter)
