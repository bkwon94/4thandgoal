# 02: How does the quick Judge reply reach the quick file?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** prototype

**Blocked by:** none

**Status:** done

## Question

The auto-mode classifier blocks the orchestrator when it writes a `Test verdict: PASS` line, even as a copy of the Judge reply, word for word. Brian ran the copy by hand for PR #109. Which path does the classifier allow, and which one does the spec use?

- Option 1: a Step script, such as `scripts/quick_brief.py apply`, reads the reply from a file and changes only the `Test verdict:` lines.
- Option 2: the quick Judge writes its lines into the quick file itself, as the spec Judge does with `VERDICTS.md`. The orchestrator then checks the diff.

Run each option once in auto mode on a throwaway quick file. The spec needs the answer because Brian asked for the copy script by name.

## Decision

Brian decided on 2026-12-08: the quick Judge writes its `Test verdict:` lines into the quick file itself. No script copies the reply.

1. The quick Judge gets the path of the quick file and edits only the `Test verdict:` line of each item in its brief. The orchestrator writes no verdict word.
2. A Step script checks the write: `git diff -U0` of the quick file holds only `Test verdict:` lines, only of the items in the brief, and each value is PASS, FAIL, or BLOCKED. On an offense, the orchestrator restores the file and starts a fresh quick Judge.
3. The orchestrator commits the file alone, as it does now.

The reasons: the orchestrator never does the action that the classifier blocked, the two Judges follow one rule, since the spec Judge writes `VERDICTS.md` itself, and a check of the diff is smaller than a copy script.

What the prototype answered. Each path ran once on a throwaway quick file with two items. The copy script, 25 lines, changed only the two verdict lines. A fresh subagent also changed only the two verdict lines. Nothing blocked either path. The run has a limit: the session did not show its permission mode, and its context held no ban on a verdict write, so it does not prove that the classifier allows the copy script in a real quick run. The copy script also needs the orchestrator to write the verdict words once, into the reply file, which is the blocked action. The prototype code is deleted.

The cost: the quick Judge now reads and writes one file, where before it got no path. ADR 0033 and `quick/judge.md` say that it reads no file, so decision ticket 07 covers the amendment.
