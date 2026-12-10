# Agent text checks: acceptance tests

Spec: `.scratch/agent-text-checks/PRD.md`.

The Test verdict: the Judge gives one for each test in `VERDICTS.md`. The Judge is a fresh subagent that reads only this file and the evidence. The PR merges when every test has PASS and Brian gives no FAIL in a PR comment (ADR 0026). The agent that builds the work records the evidence and gives no Test verdict.

App `root` names the root scripts, the hook, the CI workflows, the `4ag` skills, and the workflow text.

No evidence file and no command output holds a manager name. A test that needs a name reads it from the data file and masks it in the evidence.

## Tests

AT-1: A commit on `main` fails in the hook
App: root
Stories: 5, 7
Given: a temp clone of the repo on the branch `main`, with the prek hook installed and a one-line change of `AGENTS.md` staged.
When: the agent runs `git commit -m x`.
Then: the commit fails, and the output names the guard of `main` and the fix: make a branch, and open a PR.
Evidence: the command, its output, its exit code, and `git log -1 --oneline` before and after.

AT-2: A commit of only the publish folders passes on `main`
App: root
Stories: 6
Given: the same temp clone on `main`, with one staged file under each of `clients/cpc/published/2026/`, `clients/cpc/data/2026/`, and `clients/cpc/build/2026/`.
When: the agent runs the guard of `main` on the staged paths.
Then: the guard exits 0.
Evidence: the staged path list, the command, and its exit code.

AT-3: A mixed commit fails on `main`
App: root
Stories: 6
Given: the same temp clone on `main`, with one staged file under `clients/cpc/published/2026/` and a one-line change of `AGENTS.md` staged.
When: the agent runs the guard of `main` on the staged paths.
Then: the guard exits 1, and the output names `AGENTS.md` as the path outside the publish folders.
Evidence: the staged path list, the command, its output, and its exit code.

AT-4: No variable of the guard opens it
App: root
Stories: 8
Given: the temp clone on `main` with a one-line change of `AGENTS.md` staged, and the variables `ALLOW_MAIN=1` and `CI=1` set.
When: the agent runs the guard of `main`.
Then: the guard exits 1, as it does with no variable set.
Evidence: the command with its variables, its exit code, and a `grep` of the guard for each read of the environment, with no hit.

AT-5: A commit on a branch passes the guard
App: root
Stories: 5
Given: the temp clone on a branch `x`, with a one-line change of `AGENTS.md` staged.
When: the agent runs the guard of `main`.
Then: the guard exits 0 and prints no Offense.
Evidence: the command, its output, and its exit code.

AT-6: An old Node stops `check-fast` with a fix line
App: root
Stories: 9
Given: a shell where Node 22 is first on `PATH`.
When: the agent runs `make check-fast`.
Then: the run exits non-zero before a lane starts, and one line names Node 24 and the fix.
Evidence: the output of `node --version`, the command, its output, and its exit code.

AT-7: A second lock file is an Offense
App: root
Stories: 4, 10
Given: a temp tree with the two root lock files and a tracked `apps/site/pnpm-lock.yaml`.
When: the agent runs the Rule test of the lock files on the temp tree.
Then: it prints one Offense with the path `apps/site/pnpm-lock.yaml`, the rule, and the fix, in the report shape of ADR 0016.
Evidence: the command, its output, and its exit code.

AT-8: A slow test file of the scripts lane is an Offense
App: root
Stories: 11
Given: a temp copy of the scripts lane with one more test file that uses 1.5 seconds of CPU time.
When: the agent runs the Rule test of the limit of 1 second of CPU time.
Then: it prints one Offense with the path of that test file, its CPU time, the rule, and the fix.
Evidence: the command, its output, and its exit code.

AT-9: A manager name in a PR body fails the verdict script
App: root
Stories: 12
Given: fixture PR data with a clean title and a body that holds the first `display_name` of `clients/cpc/data/2026/**/users.json`.
When: the agent runs the verdict script on the fixture PR data.
Then: it exits 1 and prints one Offense that names the body and the line number, and it does not print the name.
Evidence: the command, its output with a `grep -c` of the name that gives 0, and its exit code.

AT-10: A clean PR passes the name check
App: root
Stories: 12
Given: the title and the body of the merged PR #109.
When: the agent runs the name check on them.
Then: it exits 0 and prints `Hits: none.`
Evidence: the command, its output, and its exit code.

AT-11: The name check runs before the PR opens
App: root
Stories: 13
Given: a body file that holds the first `display_name` of `clients/cpc/data/2026/**/users.json`, and the PR steps of `4ag:implement` and `4ag:quick` after the last ticket.
When: the agent runs the one command line that those PR steps give before `gh pr create`.
Then: it exits 1, and each of the two skills holds that command line before its `gh pr create` line.
Evidence: the command, its exit code, and the two skill lines with their line numbers.

AT-12: `queue.py add` refuses a manager name
App: root
Stories: 14
Given: a title that holds the first `display_name` of `clients/cpc/data/2026/**/users.json`.
When: the agent runs `python3 scripts/queue.py add Ideas "<title>" --dry-run`.
Then: it prints no `td` command, it exits 1, and it does not print the name.
Evidence: the command with the name masked, its output, and its exit code.

AT-13: An in-review ticket on the PR head fails the verdict script
App: root
Stories: 15
Given: a fixture feature whose PR head holds one ticket with `Status: in-review` and each Test verdict PASS.
When: the agent runs the verdict script on it.
Then: it exits 1 and prints one Offense with the ticket path, the rule, and the fix.
Evidence: the command, its output, and its exit code.

AT-14: A verdict word in `EVIDENCE.md` is an Offense
App: root
Stories: 16
Given: a fixture `EVIDENCE.md` whose block of AT-1 holds the line `Test verdict: PASS`.
When: the agent runs the evidence check of the verdict script on it.
Then: it exits 1 and prints one Offense that names AT-1 and the line.
Evidence: the command, its output, and its exit code.

AT-15: A missing evidence file is an Offense
App: root
Stories: 16
Given: a fixture `EVIDENCE.md` whose block of AT-2 names `evidence/AT-2/out.txt`, and no such file.
When: the agent runs the evidence check of the verdict script on it.
Then: it exits 1 and prints one Offense that names AT-2 and the missing path.
Evidence: the command, its output, and its exit code.

AT-16: An open Evidence flag is an Offense
App: root
Stories: 17
Given: a fixture `FLAGS.md` with one flag that holds `Action: open`.
When: the agent runs the verdict script on the fixture feature.
Then: it exits 1 and prints one Offense with the rule id `flags/open` and the test id of the flag.
Evidence: the command, its output, and its exit code.

AT-17: `VERDICTS.md` in a shared commit is an Offense
App: root
Stories: 18
Given: a temp repo whose PR range has one commit that changes `VERDICTS.md` and `EVIDENCE.md`.
When: the agent runs the verdict script on that range.
Then: it exits 1 and prints one Offense with the short SHA of that commit and the second file.
Evidence: `git log --stat` of the range, the command, its output, and its exit code.

AT-18: A third Judge round is an Offense
App: root
Stories: 19
Given: a temp repo whose PR range has three commits that each change only `VERDICTS.md`.
When: the agent runs the verdict script on that range.
Then: it exits 1 and prints one Offense that gives the count 3 and the limit 2.
Evidence: `git log --oneline` of the range, the command, its output, and its exit code.

AT-19: An `ACCEPTANCE.md` edit with no Revision line is an Offense
App: root
Stories: 20
Given: a temp repo whose PR range changes the Then line of AT-1 and leaves `## Revisions` at "None yet."
When: the agent runs the verdict script on that range.
Then: it exits 1 and prints one Offense that names AT-1 and asks for a dated Revision line.
Evidence: the diff of the file, the command, its output, and its exit code.

AT-20: The Spec branch of this spec has no new PR offense
App: root
Stories: 15, 16, 17, 18, 19, 20
Given: the Spec branch `agent-text-checks` after the Judge commit, with `main` as the base.
When: the agent runs the verdict script of the Spec branch on the Spec branch.
Then: it prints none of the offenses of AT-9 and AT-13 to AT-19.
Evidence: the command, its output, and its exit code.

AT-21: A `Blocked by` number with no ticket is an Offense
App: root
Stories: 21
Given: a temp tracker with a feature whose ticket 02 has `Blocked by: 07`, and no ticket 07.
When: the agent runs the Rule test of the tracker refs on it.
Then: it prints one Offense with the path of ticket 02 and the number 07.
Evidence: the command, its output, and its exit code.

AT-22: A bad ticket file name is an Offense
App: root
Stories: 21
Given: a temp tracker with the ticket file `issues/3-fix.md`.
When: the agent runs the Rule test of the tracker refs on it.
Then: it prints one Offense with that path and the name shape `<NN>-<slug>.md`.
Evidence: the command, its output, and its exit code.

AT-23: A state row that skips the lowest open ticket is an Offense
App: root
Stories: 22
Given: a temp tracker with open tickets 02 and 03 of one feature, and a state row that names 03.
When: the agent runs the Rule test of the tracker refs on it.
Then: it prints one Offense that names the feature, the row value 03, and the right value 02.
Evidence: the command, its output, and its exit code.

AT-24: A map with a missing heading is an Offense
App: root
Stories: 23
Given: a temp tracker with a `MAP.md` that has no heading OUT OF SCOPE.
When: the agent runs the Rule test of the map format on it.
Then: it prints one Offense with the path of the map and the missing heading.
Evidence: the command, its output, and its exit code.

AT-25: A done decision ticket with no decision is an Offense
App: root
Stories: 24
Given: a temp tracker with a decision ticket that has `Status: done` and the text "None yet." under `## Decision`.
When: the agent runs the Rule test of the map format on it.
Then: it prints one Offense with the path of the decision ticket.
Evidence: the command, its output, and its exit code.

AT-26: A done decision ticket with no map line is an Offense
App: root
Stories: 24
Given: a temp tracker with a done decision ticket whose path is not under DECISIONS SO FAR of its map.
When: the agent runs the Rule test of the map format on it.
Then: it prints one Offense with the path of the decision ticket and the heading DECISIONS SO FAR.
Evidence: the command, its output, and its exit code.

AT-27: An acceptance test with no ticket is an Offense
App: root
Stories: 25
Given: a temp tracker with tests AT-1 and AT-2, and tickets whose `Spec:` lines name only AT-1.
When: the agent runs the Rule test of the tracker formats on it.
Then: it prints one Offense that names AT-2.
Evidence: the command, its output, and its exit code.

AT-28: A ticket with a missing header line is an Offense
App: root
Stories: 26
Given: a temp tracker with one ticket that has no `**Blocked by:**` line.
When: the agent runs the Rule test of the tracker formats on it.
Then: it prints one Offense with the path of the ticket and the missing line.
Evidence: the command, its output, and its exit code.

AT-29: An acceptance test with two Then lines is an Offense
App: root
Stories: 27
Given: a temp `ACCEPTANCE.md` whose AT-2 has two `Then:` lines.
When: the agent runs the Rule test of the acceptance file on it.
Then: it prints one Offense that names AT-2 and the rule of one Then.
Evidence: the command, its output, and its exit code.

AT-30: A quick file with six items is an Offense
App: root
Stories: 28
Given: a temp quick file with six items of the Kind `bug`.
When: the agent runs the Rule test of the quick file on it.
Then: it prints one Offense with the count 6 and the limit 5.
Evidence: the command, its output, and its exit code.

AT-31: The real tracker has no Offense
App: root
Stories: 21, 22, 23, 24, 25, 26, 27, 28
Given: the tracked `.scratch/` of the Spec branch after the last ticket, with each old feature in its old shape.
When: the agent runs `make check-fast`.
Then: the scripts lane passes, and each Rule test of AT-21 to AT-30 prints no Offense.
Evidence: the command and the output of the scripts lane.

AT-32: A module-scope `spyOn` in a site test fails the lint
App: site
Stories: 29
Given: a fixture test file under the site with one `spyOn` call at module scope.
When: the agent runs the lint of the site on that file.
Then: the lint fails and names the file, the line, and the rule.
Evidence: the command, its output, and its exit code. This test changes no page, so it has no screenshot.

AT-33: Fake timers beside `framer-motion` fail the lint
App: site
Stories: 29
Given: a fixture test file under the site that imports `framer-motion` and calls `useFakeTimers`.
When: the agent runs the lint of the site on that file.
Then: the lint fails and names the file, the line, and the rule.
Evidence: the command, its output, and its exit code. This test changes no page, so it has no screenshot.

AT-34: The network leak check runs in the site check
App: site
Stories: 30
Given: the Spec branch after the last ticket.
When: the agent runs `pnpm --dir apps/site check:fast`.
Then: the output shows one run of the network leak check, and the check passes.
Evidence: the command and the lines of its output that name the network leak check.

AT-35: The preflight names a missing spec file
App: root
Stories: 31
Given: a temp tracker with a feature `demo` that has a `PRD.md` and no `ACCEPTANCE.md`.
When: the agent runs `python3 scripts/preflight.py implement demo` on it.
Then: it exits 1, and one line names the missing `ACCEPTANCE.md` and the skill that writes it.
Evidence: the command, its output, and its exit code.

AT-36: The preflight runs the Merge sweep
App: root
Stories: 31
Given: the Spec branch after the last ticket.
When: the agent runs `python3 scripts/preflight.py plan agent-text-checks --dry-run`.
Then: the output shows the run of the Merge sweep, and it exits 0.
Evidence: the command, its output, and its exit code.

AT-37: One command makes a ready worktree
App: root
Stories: 32
Given: the main checkout and a Spec branch `demo` made for this test.
When: the agent runs the worktree Step script to add the Ticket branch `demo-01`.
Then: the worktree exists on `demo-01`, and a commit of a one-line change of a site file passes the hook in it.
Evidence: the command, its output, `git worktree list`, and the output of the commit. The agent then removes the branch and the worktree.

AT-38: A green merge sets the ticket to in-review
App: root
Stories: 33
Given: a temp repo with a Spec branch, a Ticket branch with one commit, and a check that passes.
When: the agent runs the merge Step script for that ticket.
Then: the Spec branch holds the merge commit, and the `Status:` line of the ticket is `in-review`.
Evidence: the command, its output, `git log --oneline -3` of the Spec branch, and the `Status:` line.

AT-39: A red merge resets the Spec branch
App: root
Stories: 33
Given: the same temp repo, with a check that fails.
When: the agent runs the merge Step script for that ticket.
Then: it exits 1, the Spec branch points at its SHA from before the merge, and the `Status:` line of the ticket did not change.
Evidence: the SHA before and after, the command, its output, and the `Status:` line.

AT-40: The frontier of `fast-loop` names eight tickets
App: root
Stories: 34
Given: the tracker of the Spec branch `fast-loop` at commit `e3d46541`.
When: the agent runs the frontier Step script for the feature `fast-loop`.
Then: it prints the tickets 01, 04, 06, 07, 08, 10, 11, and 13, and no other ticket.
Evidence: the command and its output.

AT-41: The next decision ticket of a map
App: root
Stories: 34
Given: the tracker of this spec at commit `da0d2332`, where decision ticket 01 is done and 02 to 09 are open.
When: the agent runs the frontier Step script for the decision tickets of `agent-text-checks`.
Then: it prints decision ticket 02.
Evidence: the command and its output.

AT-42: A Judge diff of only verdict lines passes
App: root
Stories: 35, 36
Given: a temp repo with a quick file of two items, and a working-tree diff that changes only the two `Test verdict:` lines to PASS and FAIL.
When: the agent runs the Judge diff check for items 1 and 2.
Then: it exits 0.
Evidence: `git diff -U0` of the quick file, the command, and its exit code.

AT-43: A Judge diff that edits an item fails
App: root
Stories: 36
Given: the same quick file, with a diff that also changes the `Done condition:` line of item 1.
When: the agent runs the Judge diff check for items 1 and 2.
Then: it exits 1 and prints one Offense that names the changed `Done condition:` line.
Evidence: `git diff -U0` of the quick file, the command, its output, and its exit code.

AT-44: A verdict line of an item outside the brief fails
App: root
Stories: 36
Given: the same quick file, with a diff that changes the `Test verdict:` line of item 2.
When: the agent runs the Judge diff check for item 1 only.
Then: it exits 1 and prints one Offense that names item 2.
Evidence: `git diff -U0` of the quick file, the command, its output, and its exit code.

AT-45: The quick Judge gets the path, and the orchestrator copies nothing
App: root
Stories: 35
Given: the text of the skill `4ag:quick` on the Spec branch after the last ticket.
When: the reader reads the Judge steps of the skill.
Then: the brief gives the quick Judge the path of the quick file, and no step tells the orchestrator to copy a line of the Judge or to write PASS, FAIL, or BLOCKED.
Evidence: the diff of the Judge text of the skill against `main`.

AT-46: The review round command lists the threads of PR #109
App: root
Stories: 37
Given: the merged PR #109 on GitHub.
When: the agent runs the `threads` subcommand of the review round Step script for PR 109.
Then: it prints the round number and each open thread or comment of Brian, or the line that none is open.
Evidence: the command and its output, beside the output of `gh pr view 109 --comments`.

AT-47: The Retro run command gives the stage times of PR #109
App: root
Stories: 38
Given: the quick run `win-stale-agent-text`, which merged as PR #109.
When: the agent runs the Retro run Step script for that run.
Then: it prints the branch `win-stale-agent-text`, the PR number 109, and one line `<stage>: <minutes> min` for each stage.
Evidence: the command and its output.

AT-48: The Codex doctor passes on a good setup
App: root
Stories: 39
Given: the Mac of Brian with the Codex setup of `docs/agents/codex.md` done.
When: the agent runs the Codex doctor.
Then: it prints one passed line for each check, and it exits 0.
Evidence: the command, its output, and its exit code.

AT-49: The Codex doctor names a missing skill link
App: root
Stories: 39
Given: a temp home folder with no link for the skill `diagnosing-bugs`.
When: the agent runs the Codex doctor against that folder.
Then: it exits 1, and one line names the missing link and the setup step that makes it.
Evidence: the command, its output, and its exit code.

AT-50: Each Step script runs with the standard library only
App: root
Stories: 40
Given: each Step script that this spec adds.
When: the agent runs `python3 -S scripts/<name>.py --help` for each one.
Then: each run exits 0.
Evidence: the list of the scripts, and the exit code of each run.

AT-51: Each skill calls a Step script with one line
App: root
Stories: 1, 2, 3, 40
Given: the text of each `4ag` skill on the Spec branch after the last ticket.
When: the reader reads each line that names a Step script.
Then: each such line has the shape "Run `python3 scripts/<name>.py <arguments>`.", and no step list of that script stays beside it.
Evidence: a `grep` of the skill folder for `scripts/`, with the path and the line number of each hit.

AT-52: Each script is under the cap, or Brian approved it
App: root
Stories: 41
Given: each Rule test and each Step script that this spec adds.
When: the agent counts the lines of code of each one, without its tests and its docstring.
Then: each count is 120 or less, or the ticket of the script holds a dated comment with the approval of Brian.
Evidence: the table of the scripts and their counts, and each approval comment.

AT-53: The record gives the size of the text at the end
App: root
Stories: 42
Given: the 29 in-scope files of the spec, with 158,364 bytes at commit `f850659e`.
When: the agent runs `wc -c` on the in-scope files at the head of the Spec branch.
Then: the table gives the start count, the end count, and the change of each file, and the end total is less than 158,364.
Evidence: the command, its output, and the table.

AT-54: The scripts lane stays under 30 seconds
App: root
Stories: 11, 43
Given: the Mac of Brian with no other check in progress, and the start time of 22 seconds for 276 tests.
When: the agent runs the scripts lane of `make check-fast` three times.
Then: the median time is under 30 seconds, and the record gives the test count and the three times.
Evidence: the three commands with their times.

AT-55: No test asserts a deleted prose line
App: root
Stories: 44
Given: the Spec branch after the last ticket.
When: the agent runs `make check-scripts`.
Then: it passes, and the diff of `test_skill_smoke.py` and `test_retro_skill.py` shows a test of a script for each removed text assert.
Evidence: the command, its output, and the diff of the two test files against `main`.

AT-56: ADR 0040 records the change
App: root
Stories: 45
Given: the Spec branch after the last ticket.
When: the reader opens `docs/adr/` and its index.
Then: ADR 0040 exists, the index lists it, and ADRs 0016, 0019, and 0033 each hold a line that names ADR 0040.
Evidence: the path of the ADR, the index line, the three lines, and the passed run of `test_adr_index.py`.

AT-57: The text diff holds only deletes and Run lines
App: root
Stories: none
Given: the diff of the 29 in-scope files from `main` to the head of the Spec branch.
When: the reader reads each added line of the diff.
Then: each added line is a "Run" line of a Step script, a kept line with words cut and none added, a kept line with a changed list number or step number, a condition line before a Run line, or a blank line. The 8 lines of new words that `RECORD.md` lists are the only other added lines.
Evidence: `git diff main...agent-text-checks` of the in-scope files, with a list of each added line.

AT-58: No script builds the fix groups
App: root
Stories: none
Given: the Spec branch after the last ticket.
When: the reader lists the root scripts and reads the build text of `4ag:implement`.
Then: no root script builds fix groups, and the build text still holds the prose of the fix groups.
Evidence: `ls scripts`, and the lines of the build text on fix groups.

AT-59: The ruleset `main` did not change
App: root
Stories: none
Given: the GitHub ruleset `main`, which requires only the status `verdict`.
When: the agent reads the ruleset with `gh api` after the PR opens.
Then: the list of required statuses is `verdict` alone.
Evidence: the command and its output.

AT-60: The work of `fast-loop` is untouched
App: root
Stories: none
Given: the nine worktrees of `fast-loop` and the commit `115cb6b2` on the branch `fast-loop-04`.
When: the agent runs `git worktree list` and `git log -1 fast-loop-04` after the last ticket.
Then: the nine worktrees exist, `fast-loop` is at `e3d46541`, and `fast-loop-04` is at `115cb6b2`.
Evidence: the two commands and their output.

## Trace

Story 1: AT-51
Story 2: AT-51, AT-56
Story 3: AT-51, AT-53
Story 4: AT-7
Story 5: AT-1, AT-5
Story 6: AT-2, AT-3
Story 7: AT-1
Story 8: AT-4
Story 9: AT-6
Story 10: AT-7
Story 11: AT-8, AT-54
Story 12: AT-9, AT-10
Story 13: AT-11
Story 14: AT-12
Story 15: AT-13, AT-20
Story 16: AT-14, AT-15, AT-20
Story 17: AT-16, AT-20
Story 18: AT-17, AT-20
Story 19: AT-18, AT-20
Story 20: AT-19, AT-20
Story 21: AT-21, AT-22, AT-31
Story 22: AT-23, AT-31
Story 23: AT-24, AT-31
Story 24: AT-25, AT-26, AT-31
Story 25: AT-27, AT-31
Story 26: AT-28, AT-31
Story 27: AT-29, AT-31
Story 28: AT-30, AT-31
Story 29: AT-32, AT-33
Story 30: AT-34
Story 31: AT-35, AT-36
Story 32: AT-37
Story 33: AT-38, AT-39
Story 34: AT-40, AT-41
Story 35: AT-42, AT-45
Story 36: AT-42, AT-43, AT-44
Story 37: AT-46
Story 38: AT-47
Story 39: AT-48, AT-49
Story 40: AT-50, AT-51
Story 41: AT-52
Story 42: AT-53
Story 43: AT-54
Story 44: AT-55
Story 45: AT-56
Out of scope "A rewrite of a judgment call": AT-57
Out of scope "A script for the fix groups of a review": AT-58
Out of scope "A required status `check` in the ruleset `main`": AT-59
Out of scope "The revision of tickets 03, 10, 13, and 14 of `fast-loop`": AT-60
Out of scope "The rules of `GLOSSARY.md` in `inv-4.md`": no test. Reason: no group of decision ticket 06 names a glossary rule, and AT-57 fails a changed line outside the scope.
Out of scope "The rules of the READMEs and the ADRs in `inv-5.md`": no test. Reason: the same as for `inv-4.md`.
Out of scope "The contract test of schema and writer": no test. Reason: no ticket names it, and it would add a test, which breaks nothing.
Out of scope "The ablation eval of the agent text": no test. Reason: it runs after the merge, and no ticket names it.

## Revisions

- 2026-12-09: AT-8. The limit counts CPU time, not clock time, because clock time fails at random under load. The fixture uses 1.5 seconds of CPU time, not a sleep. Brian approved it.
- 2026-12-09: AT-45. The Then line bans a copy of a Judge line and a verdict word, not each `Test verdict:` line, because the orchestrator still sets `Test verdict: none` on a text-only item, as on `main`. Brian approved it.
- 2026-12-09: AT-57. The Then line permits cut lines, changed list numbers and step numbers, condition lines, blank lines, and the 8 lines of new words that `RECORD.md` lists, because the diff of 98 added lines holds these kinds. Brian approved it.
