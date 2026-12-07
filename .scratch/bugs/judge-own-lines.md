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
Cause: The section "Some tests only" in `.claude/plugin/skills/implement/judge.md` tells the partial Judge to write no file and tells the orchestrator to copy its reply into `VERDICTS.md`, so the orchestrator changes a file that only the Judge may write.
Red: at `9edf4fa7` with `scripts/test_skill_smoke.py` of `60f5a8a0`, `python3 -m unittest scripts.test_skill_smoke.PartialJudgeTest -v`

```text
test_no_step_tells_the_orchestrator_to_copy_or_change_a_verdicts_line ... FAIL
test_the_judge_of_a_partial_round_writes_its_own_lines_and_shas ... FAIL
AssertionError: Regex matched: 'copies the lines of the Judge. The Judge' matches '(?i)\\bcop(y|ies)\\b[^\\n]*\\b(Judge|reply|VERDICTS)'
AssertionError: 'Write no file' unexpectedly found in 'Judge only these tests: AT-<n>, AT-<m>. ...\n\nWrite no file. Reply with only the line AT-<n>: ... of each test above, in the order of ACCEPTANCE.md. Write no other word.\n'
Ran 2 tests in 0.001s

FAILED (failures=2)
```

Green: at `60f5a8a0`, `python3 -m unittest scripts.test_skill_smoke.PartialJudgeTest -v`

```text
test_no_step_tells_the_orchestrator_to_copy_or_change_a_verdicts_line ... ok
test_the_judge_of_a_partial_round_writes_its_own_lines_and_shas ... ok
Ran 2 tests in 0.001s

OK
```
Test verdict: pending

## Smoke

Smoke: none, no site or API change.

## Comments
