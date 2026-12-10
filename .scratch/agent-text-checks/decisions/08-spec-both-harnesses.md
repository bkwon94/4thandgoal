# 08: How does each Step script run in Claude Code and in Codex?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** spec

**Blocked by:** 06

**Status:** done

## Question

The 4ag skills run in both harnesses. The lean: each Step script uses only the Python standard library, as `scripts/verdict.py` does, and each skill calls it as `python3 scripts/<name>.py`. The spec records the rule.

## Decision

Brian approved the spec on 2026-12-08, and the spec records the choice. Each Step script uses only the Python standard library. Each skill calls it as `python3 scripts/<name>.py <arguments>`, with the same line in both harnesses. A Step script starts no subagent and calls no harness tool. Exit code 1 means an Offense or a gap, with the fix in the output. See "Decision ticket 08" in `.scratch/agent-text-checks/PRD.md`.
