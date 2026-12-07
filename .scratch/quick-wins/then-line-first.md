# Change the Then line after Brian approves a test change

Kind: quick-win
Status: in-progress
Branch: `win-then-line-first`.
Source: the queue task `implement: change the Then line, not only a Revision, after Brian approves a test change`.
Boundary: holds. 1 item of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. Change the Then line, not only a Revision, after Brian approves a test change

Done condition: A test in `scripts/test_skill_smoke.py` passes when the hard stop of `judge.md` says to load `4ag:to-acceptance`, change the Then line first, and then add the Revision line.
Method: tdd.
Red: at `25da22d8` with `scripts/test_skill_smoke.py` of `a133f817`, `python3 -m unittest scripts.test_skill_smoke -v`

```text
FAIL: test_hard_stop_changes_the_then_line_before_the_revision_line (scripts.test_skill_smoke.ImplementJudgeHardStopTest.test_hard_stop_changes_the_then_line_before_the_revision_line)
AssertionError: 'load the skill `4ag:to-acceptance`' not found in '...Never change `ACCEPTANCE.md` to make a test pass. An acceptance test changes only with `4ag:to-acceptance` and Brian...'
Ran 13 tests in 0.004s
FAILED (failures=1)
```

Green: at `a133f817`, `python3 -m unittest scripts.test_skill_smoke -v`

```text
Ran 13 tests in 0.002s
OK
```
Test verdict: pending

## Smoke

Smoke: none, no site or API change.

## Comments
