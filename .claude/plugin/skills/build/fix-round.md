# The fix round

`4ag:build` and `4ag:babysit` use this file for a test with FAIL. The names `<feature>`, `<run>`, and `<base>` are those of
"The branch and the run folder" in [`SKILL.md`](SKILL.md). A test gets one fix round.

1. Fix the cause in its own commit. Use `tdd` when the fix changes behavior. The hook must pass.
2. Run `make check-fast BASE=<base>` at the root of the worktree.
3. Record the evidence of each failed test again in `.scratch/<run>/evidence/AT-<k>/`, as step 5 of the builder brief in `SKILL.md` shows.
   A recorded session of a site test writes a new `session.txt` in place of the old one. Change no evidence of another test.
4. Commit the evidence with the message `Record the evidence of <run> again`.
5. Start a fresh Judge with the brief of step 6 in `SKILL.md`. Never send a brief to an earlier Judge.
   Add the lines of "Some tests only" at its end, then the line of "After a fix".
6. Run `python3 scripts/judge_diff.py .scratch/<run>/VERDICTS.md AT-<k> ...`. On an offense, run
   `git checkout -- .scratch/<run>/VERDICTS.md`. Then start a fresh Judge on the named tests.
7. Run `scripts/verdict.py` and commit `VERDICTS.md` alone, as items 3 and 4 of step 6 in `SKILL.md` show.

A test with BLOCKED after the fix round gets no third round. Give Brian the test and the reason of the Judge, quoted from
`VERDICTS.md`. Never change `PLAN.md` to make a test pass. Only Brian changes a test.

## Some tests only

````text
Judge only these tests: AT-<k>, AT-<m>. These lines replace the steps above where they differ.

VERDICTS.md exists. Edit <worktree>/.scratch/<run>/VERDICTS.md this way:

1. Replace the line AT-<k>: ... of each test above with its new line. Do not read the old line, and use no word of it.
2. Set each SHA line to its SHA above.
3. Change no other line.

Then reply with only the new line AT-<k>: ... of each test above, in the order of the Live box. Write no other word.
````

The Judge does not read the old lines, so an old FAIL reason does not steer it. The orchestrator changes no line of the file.

## After a fix

````text
A test above that does not pass gets BLOCKED, not FAIL, with one sentence of reason.
````
