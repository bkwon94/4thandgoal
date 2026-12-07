# The Judge of a partial round writes its own lines

Kind: bug
Status: in-progress
Branch: `bug-judge-own-lines`.
Source: the queue task `implement: the Judge of a partial round writes its own lines into VERDICTS.md`.
Boundary: holds. 1 item of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. The Judge of a partial round writes its own lines into VERDICTS.md

Done condition: A test in `scripts/test_skill_smoke.py` passes when `judge.md` tells the Judge of a partial round to write its own lines and SHAs into `VERDICTS.md`, and no step of `judge.md` or `pr.md` tells the orchestrator to copy or change a line of it.
Method: diagnosing-bugs.
Cause: pending
Red: pending
Green: pending
Test verdict: pending

## Smoke

Smoke: none, no site or API change.

## Comments
