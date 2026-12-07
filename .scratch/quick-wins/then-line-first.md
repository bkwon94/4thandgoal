# Change the Then line after Brian approves a test change

Kind: quick-win
Status: done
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
Test verdict: PASS

## Smoke

Smoke: none, no site or API change.

## Comments

- Closes with the squash merge of the PR of `win-then-line-first`. Commits: `25da22d8`, `a133f817`, `f6e597ae`, `99eb86b3`. Date: 2026-12-07.
- The test went red with 1 failure of 13, then green with 13 passed.
- The run `bug-judge-own-lines` also edits `judge.md`, so a merge of main may be needed.
- Read 3 files: .claude/plugin/skills/implement/judge.md, scripts/test_skill_smoke.py, .claude/plugin/skills/quick/format.md.
