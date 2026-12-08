# 02: How does the quick Judge reply reach the quick file?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** prototype

**Blocked by:** none

**Status:** open

## Question

The auto-mode classifier blocks the orchestrator when it writes a `Test verdict: PASS` line, even as a copy of the Judge reply, word for word. Brian ran the copy by hand for PR #109. Which path does the classifier allow, and which one does the spec use?

- Option 1: a Step script, such as `scripts/quick_brief.py apply`, reads the reply from a file and changes only the `Test verdict:` lines.
- Option 2: the quick Judge writes its lines into the quick file itself, as the spec Judge does with `VERDICTS.md`. The orchestrator then checks the diff.

Run each option once in auto mode on a throwaway quick file. The spec needs the answer because Brian asked for the copy script by name.

## Decision

None yet.
