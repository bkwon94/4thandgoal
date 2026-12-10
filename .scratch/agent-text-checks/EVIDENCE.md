# Agent text checks: evidence

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests: `.scratch/agent-text-checks/ACCEPTANCE.md`.
Built from: `49398ffb`, on 2026-12-09. The agent gives no Test verdict. The Judge gives one for each test in `VERDICTS.md`.
Round time: 0 min for 0 site tests.

The smoke run, in `evidence/smoke/`: Smoke run: 8 flows, 8 passed, 0 failed

## AT-1: A commit on `main` fails in the hook

App: root
Then: the commit fails, and the output names the guard of `main` and the fix: make a branch, and open a PR.
Files: `evidence/AT-1/output.txt`
Observation: The output shows `git commit -m x` on the branch main with exit code 1, and `git log -1 --oneline` shows 49398ffb before and after. The hook `the guard of main` prints one offense for AGENTS.md with the line "Fix: make a branch, commit there, and open a PR."; the hook `check-fast` also fails, because the site lane finds no node_modules in the temp clone.

## AT-2: A commit of only the publish folders passes on `main`

App: root
Then: the guard exits 0.
Files: `evidence/AT-2/output.txt`
Observation: The staged path list shows one file under each of clients/cpc/published/2026/, data/2026/, and build/2026/ on main. The guard prints nothing, and the exit code is 0.

## AT-3: A mixed commit fails on `main`

App: root
Then: the guard exits 1, and the output names `AGENTS.md` as the path outside the publish folders.
Files: `evidence/AT-3/output.txt`
Observation: The staged path list shows AGENTS.md and clients/cpc/published/2026/ev-at2.txt on main. The guard prints one offense `main/guard` that names AGENTS.md as outside the publish folders, and the exit code is 1.

## AT-4: No variable of the guard opens it

App: root
Then: the guard exits 1, as it does with no variable set.
Files: `evidence/AT-4/output.txt`
Observation: With `ALLOW_MAIN=1 CI=1` set, the guard prints the same one offense for AGENTS.md and the exit code is 1, the same as the run with no variable. The grep of the guard for a read of the environment gives no hit, with exit code 1.

## AT-5: A commit on a branch passes the guard

App: root
Then: the guard exits 0 and prints no Offense.
Files: `evidence/AT-5/output.txt`
Observation: On the branch x with AGENTS.md staged, the guard prints nothing, and the exit code is 0.

## AT-6: An old Node stops `check-fast` with a fix line

App: root
Then: the run exits non-zero before a lane starts, and one line names Node 24 and the fix.
Files: `evidence/AT-6/output.txt`
Observation: `node --version` shows v22.17.0. `make check-fast` prints one line, "Node 24 or later must be first on PATH. Fix: put Node 24 first on PATH, such as with nvm use 24.", no lane line, and the exit code is 2.

## AT-7: A second lock file is an Offense

App: root
Then: it prints one Offense with the path `apps/site/pnpm-lock.yaml`, the rule, and the fix, in the report shape of ADR 0016.
Files: `evidence/AT-7/output.txt`
Observation: The temp tree tracks apps/site/pnpm-lock.yaml, pnpm-lock.yaml, and uv.lock. The output shows "1 offense." for apps/site/pnpm-lock.yaml with the rule id `lockfile/second`, a Rule line, and a Fix line, and the exit code is 1.

## AT-8: A slow test file of the scripts lane is an Offense

App: root
Then: it prints one Offense with the path of that test file, its CPU time, the rule, and the fix.
Files: `evidence/AT-8/output.txt`
Observation: The scripts lane runs 385 tests with OK, then prints "1 offense." for scripts/test_cpu_burn.py: "uses 1.50 s of CPU time, over the limit of 1 s", with a Rule line and a Fix line. The exit code is 1.

## AT-9: A manager name in a PR body fails the verdict script

App: root
Then: it exits 1 and prints one Offense that names the body and the line number, and it does not print the name.
Files: `evidence/AT-9/output.txt`
Observation: The output shows "1 offense." with `the PR body:3  names/manager-name`, and the exit code is 1. The `grep -ci` of the name in the output gives 0.

## AT-10: A clean PR passes the name check

App: root
Then: it exits 0 and prints `Hits: none.`
Files: `evidence/AT-10/output.txt`
Observation: gh shows PR 109 as MERGED. The name check prints "Checked 51 names. Hits: none.", and the exit code is 0.

## AT-11: The name check runs before the PR opens

App: root
Then: it exits 1, and each of the two skills holds that command line before its `gh pr create` line.
Files: `evidence/AT-11/output.txt`
Observation: `python3 -B scripts/names.py <file> "Bug: fixture title"` prints one hit on the body line 3, and the exit code is 1. The grep shows the names.py line before the `gh pr create` line in implement/pr.md (lines 29 and 30) and in quick/SKILL.md (lines 171 and 172).

## AT-12: `queue.py add` refuses a manager name

App: root
Then: it prints no `td` command, it exits 1, and it does not print the name.
Files: `evidence/AT-12/output.txt`
Observation: The output shows one hit `the title:1  names/manager-name` and "Checked 51 names. Hits: 1.", with no `td` command line and no name. The exit code is 1.

## AT-13: An in-review ticket on the PR head fails the verdict script

App: root
Then: it exits 1 and prints one Offense with the ticket path, the rule, and the fix.
Files: `evidence/AT-13/output.txt`
Observation: The output shows "1 offense." with the path of issues/02-review.md, line 3, the rule id `tickets/in-review`, a Rule line, and a Fix line. The exit code is 1.

## AT-14: A verdict word in `EVIDENCE.md` is an Offense

App: root
Then: it exits 1 and prints one Offense that names AT-1 and the line.
Files: `evidence/AT-14/output.txt`
Observation: The output shows "1 offense." with EVIDENCE.md:8 and the rule id `evidence/verdict-word`, which names AT-1 and quotes its `Test verdict:` line. The exit code is 1.

## AT-15: A missing evidence file is an Offense

App: root
Then: it exits 1 and prints one Offense that names AT-2 and the missing path.
Files: `evidence/AT-15/output.txt`
Observation: The output shows "1 offense." with EVIDENCE.md:14 and `evidence/missing-file`: the Offense says that the entry of AT-2 in the fixture names a file `out.txt` that does not exist. The exit code is 1.

## AT-16: An open Evidence flag is an Offense

App: root
Then: it exits 1 and prints one Offense with the rule id `flags/open` and the test id of the flag.
Files: `evidence/AT-16/output.txt`
Observation: The output shows "1 offense." with FLAGS.md:6, the rule id `flags/open`, and "The flag of AT-2 has `Action: open`." The exit code is 1.

## AT-17: `VERDICTS.md` in a shared commit is an Offense

App: root
Then: it exits 1 and prints one Offense with the short SHA of that commit and the second file.
Files: `evidence/AT-17/output.txt`
Observation: `git log --stat` shows one commit 908a401 that changes fx/EVIDENCE.md and fx/VERDICTS.md. The output shows "1 offense." `judge/shared-commit`: "Commit 908a401 changes VERDICTS.md and fx/EVIDENCE.md.", and the exit code is 1.

## AT-18: A third Judge round is an Offense

App: root
Then: it exits 1 and prints one Offense that gives the count 3 and the limit 2.
Files: `evidence/AT-18/output.txt`
Observation: `git log --oneline` shows three commits that each change only fx/VERDICTS.md. The output shows "1 offense." `judge/rounds`: "VERDICTS.md has 3 Judge rounds ... The limit is 2.", and the exit code is 1.

## AT-19: An `ACCEPTANCE.md` edit with no Revision line is an Offense

App: root
Then: it exits 1 and prints one Offense that names AT-1 and asks for a dated Revision line.
Files: `evidence/AT-19/output.txt`
Observation: The diff shows the change of the Then line of AT-1, and `## Revisions` still holds "None yet.". The output shows "1 offense." `acceptance/no-revision` for AT-1, with a Fix line that asks for the line `- <date>: <the change>`. The exit code is 1.

## AT-20: The Spec branch of this spec has no new PR offense

App: root
Then: it prints none of the offenses of AT-9 and AT-13 to AT-19.
Files: `evidence/AT-20/output.txt`
Observation: The run is before the Judge commit, at 49398ffb with main at 5c94152c. The output shows "1 offense.", only `verdict/no-verdicts`, and none of the rule ids of AT-9 and AT-13 to AT-19; the exit code is 1.

## AT-21: A `Blocked by` number with no ticket is an Offense

App: root
Then: it prints one Offense with the path of ticket 02 and the number 07.
Files: `evidence/AT-21/output.txt`
Observation: The output shows one Offense `tracker/blocked-by` at `.scratch/odds/issues/02-the-spread.md:9`, with the text "The Blocked by line names 07, and this folder has no ticket 07." The exit code is 1.

## AT-22: A bad ticket file name is an Offense

App: root
Then: it prints one Offense with that path and the name shape `<NN>-<slug>.md`.
Files: `evidence/AT-22/output.txt`
Observation: The output shows one Offense `tracker/ticket-name` at `.scratch/odds/issues/3-fix.md:1`, with the rule "a ticket file is issues/<NN>-<slug>.md". The exit code is 1.

## AT-23: A state row that skips the lowest open ticket is an Offense

App: root
Then: it prints one Offense that names the feature, the row value 03, and the right value 02.
Files: `evidence/AT-23/output.txt`
Observation: The output shows one Offense `tracker/next-ticket` at `docs/agents/state.md:5`: "The row of odds names 03, and the lowest open ticket is 02." The fix line says to set the Next ticket to 02. The exit code is 1.

## AT-24: A map with a missing heading is an Offense

App: root
Then: it prints one Offense with the path of the map and the missing heading.
Files: `evidence/AT-24/output.txt`
Observation: The output shows one Offense `plan/map` at `.scratch/odds/MAP.md:1`: "The map has no heading ## OUT OF SCOPE." The exit code is 1.

## AT-25: A done decision ticket with no decision is an Offense

App: root
Then: it prints one Offense with the path of the decision ticket.
Files: `evidence/AT-25/output.txt`
Observation: The output shows one Offense `plan/decision` at `.scratch/odds/decisions/01-grill-the-draw.md:15`: the done decision ticket holds no decision under ## Decision. The exit code is 1.

## AT-26: A done decision ticket with no map line is an Offense

App: root
Then: it prints one Offense with the path of the decision ticket and the heading DECISIONS SO FAR.
Files: `evidence/AT-26/output.txt`
Observation: The output shows one Offense `plan/map-line` at `.scratch/odds/decisions/02-grill-the-spread.md:1`, with the rule "the map lists each done decision ticket under ## DECISIONS SO FAR". The exit code is 1.

## AT-27: An acceptance test with no ticket is an Offense

App: root
Then: it prints one Offense that names AT-2.
Files: `evidence/AT-27/output.txt`
Observation: The output shows one Offense `tracker/test-ticket` at `.scratch/odds/ACCEPTANCE.md:13`: "No ticket names AT-2." The exit code is 1.

## AT-28: A ticket with a missing header line is an Offense

App: root
Then: it prints one Offense with the path of the ticket and the missing line.
Files: `evidence/AT-28/output.txt`
Observation: The output shows one Offense `tracker/ticket-header` at `.scratch/odds/issues/02-the-spread.md:1`: "The ticket has no line that starts with **Blocked by:**." The exit code is 1.

## AT-29: An acceptance test with two Then lines is an Offense

App: root
Then: it prints one Offense that names AT-2 and the rule of one Then.
Files: `evidence/AT-29/output.txt`
Observation: The output shows one Offense `acceptance/one-then` at `.scratch/odds/ACCEPTANCE.md:13`: "AT-2 has more than one Then line.", with the rule "each test has one Then line". The exit code is 1.

## AT-30: A quick file with six items is an Offense

App: root
Then: it prints one Offense with the count 6 and the limit 5.
Files: `evidence/AT-30/output.txt`
Observation: The output shows one Offense `quick/item-count` at `.scratch/bugs/six-bugs.md:1`: "The quick file has 6 items, and the limit is 5." The exit code is 1.

## AT-31: The real tracker has no Offense

App: root
Then: the scripts lane passes, and each Rule test of AT-21 to AT-30 prints no Offense.
Files: `evidence/AT-31/output.txt`, `evidence/AT-31/scripts-lane.txt`
Observation: The output of `make check-fast` shows the scripts lane with "Ran 384 tests", "OK", and "==> scripts: ok (25.8 s)", and the exit code is 0. `scripts-lane.txt` shows a run of each of the five Rule tests of AT-21 to AT-30 on the real tracker; each prints no Offense and has the exit code 0.

## AT-32: A module-scope `spyOn` in a site test fails the lint

App: site
Then: the lint fails and names the file, the line, and the rule.
Files: `evidence/AT-32/output.txt`
Observation: The output shows `apps/site/src/at32-module-spy.test.ts:3:1: error design(test-no-module-spy)` and `ELIFECYCLE Command failed with exit code 1`. The exit code is 1. The run is in a temp clone with the node_modules of the Spec worktree linked in.

## AT-33: Fake timers beside `framer-motion` fail the lint

App: site
Then: the lint fails and names the file, the line, and the rule.
Files: `evidence/AT-33/output.txt`
Observation: The output shows `apps/site/src/at33-fake-timers.test.tsx:5:3: error design(test-no-fake-timers-with-motion)` and `ELIFECYCLE Command failed with exit code 1`. The exit code is 1. The run is in a temp clone with the node_modules of the Spec worktree linked in.

## AT-34: The network leak check runs in the site check

App: site
Then: the output shows one run of the network leak check, and the check passes.
Files: `evidence/AT-34/output.txt`, `evidence/AT-34/leak-lines.txt`
Observation: The output of `pnpm --dir apps/site check:fast` shows one call of `node scripts/network-leak-check.mjs` as the test lane, and one line of the check: "no output line shows a request to the live API, a Fly address, Cross-Origin Request Blocked, ECONNREFUSED, ECANCELED." The exit code is 0. This test changes no page, so it has no screenshot.

## AT-35: The preflight names a missing spec file

App: root
Then: it exits 1, and one line names the missing `ACCEPTANCE.md` and the skill that writes it.
Files: `evidence/AT-35/output.txt`
Observation: The output shows the line `preflight/file: .scratch/demo/ACCEPTANCE.md is missing. Stop. Fix: run 4ag:to-acceptance demo first.`, a second gap line for the missing `issues` folder, and `2 gaps.`. The exit code is 1. The command adds `--dry-run`, which the When line does not have, so the Merge sweep sends nothing to the queue.

## AT-36: The preflight runs the Merge sweep

App: root
Then: the output shows the run of the Merge sweep, and it exits 0.
Files: `evidence/AT-36/output.txt`
Observation: The output shows `Merge sweep: python3 scripts/queue.py sweep --dry-run`, then `0 commands planned, none sent.` and `0 gaps.`. The exit code is 0.

## AT-37: One command makes a ready worktree

App: root
Then: the worktree exists on `demo-01`, and a commit of a one-line change of a site file passes the hook in it.
Files: `evidence/AT-37/output.txt`, `evidence/AT-37/first-commit.txt`
Observation: The output shows exit code 0 of the worktree script, with the pnpm and uv installs, and the last line is the worktree path. `git worktree list` shows `.claude/worktrees/demo-01` on `[demo-01]`. The commit of a one-line change of `apps/site/src/lib/trades-closed.ts` shows `make check-fast STAGED=1....Passed` and exit code 0. The run is in a temp clone used as the main checkout. The file then shows the remove of the worktree and the branches. `first-commit.txt` holds an earlier two-line commit that the agent reset.

## AT-38: A green merge sets the ticket to in-review

App: root
Then: the Spec branch holds the merge commit, and the `Status:` line of the ticket is `in-review`.
Files: `evidence/AT-38/output.txt`, `evidence/AT-38/fast-forward-run.txt`
Observation: The output shows `Merge made by the 'ort' strategy.`, `check-fast: the check passes`, and `Merged demo-01 into demo.`, with exit code 0. `git log --oneline -3 demo` shows `Mark demo 01 in-review` above `Merge branch 'demo-01' into demo`, and the Status line is `**Status:** in-review`. The queue push is a dry run. `fast-forward-run.txt` holds a first run where the Spec branch had no commit of its own, so git made a fast-forward and no merge commit.

## AT-39: A red merge resets the Spec branch

App: root
Then: it exits 1, the Spec branch points at its SHA from before the merge, and the `Status:` line of the ticket did not change.
Files: `evidence/AT-39/output.txt`
Observation: The output shows `check-fast: the check fails` and "The check failed. The Spec branch is back at 5043c864...", with exit code 1. The SHA before and after is the same, `5043c8649f3f001ae2ee9b7a6254bb53dbbdbd51`, and the Status line is `**Status:** ready-for-agent` before and after.

## AT-40: The frontier of `fast-loop` names eight tickets

App: root
Then: it prints the tickets 01, 04, 06, 07, 08, 10, 11, and 13, and no other ticket.
Files: `evidence/AT-40/output.txt`
Observation: The output shows eight paths: tickets 01, 04, 06, 07, 08, 10, 11, and 13 of `.scratch/fast-loop/issues/`, and no other ticket. The exit code is 0. The tracker is a `git archive` copy of commit `e3d46541`.

## AT-41: The next decision ticket of a map

App: root
Then: it prints decision ticket 02.
Files: `evidence/AT-41/output.txt`
Observation: The output shows one path, `.scratch/agent-text-checks/decisions/02-prototype-quick-judge-reply.md`. The exit code is 0. The Status lines show 01 done and 02 to 09 open at `da0d2332`.

## AT-42: A Judge diff of only verdict lines passes

App: root
Then: it exits 0.
Files: `evidence/AT-42/output.txt`
Observation: The `git diff -U0` shows only the two `Test verdict:` lines changed, from `pending` to two verdict words. The output shows `0 offenses.`, and the exit code is 0.

## AT-43: A Judge diff that edits an item fails

App: root
Then: it exits 1 and prints one Offense that names the changed `Done condition:` line.
Files: `evidence/AT-43/output.txt`
Observation: The `git diff -U0` shows the `Done condition:` line of item 1 changed, plus the two verdict lines. The output shows one Offense `judge-diff/other-line` at line 13, which names the line "Done condition: the draw prints level odds.", then `1 offense.`. The exit code is 1.

## AT-44: A verdict line of an item outside the brief fails

App: root
Then: it exits 1 and prints one Offense that names item 2.
Files: `evidence/AT-44/output.txt`
Observation: The `git diff -U0` shows only the `Test verdict:` line of item 2 changed. The output shows one Offense `judge-diff/outside-brief`: "The verdict line of item 2 changed. The brief holds only 1." The exit code is 1.

## AT-45: The quick Judge gets the path, and the orchestrator copies nothing

App: root
Then: the brief gives the quick Judge the path of the quick file, and no step tells the orchestrator to copy a line of the Judge or to write PASS, FAIL, or BLOCKED.
Files: `evidence/AT-45/output.txt`, `evidence/AT-45/quick-skill.diff`
Observation: The diff against `main` shows the brief of `judge.md` now gives the quick Judge the path of the quick file and tells the Judge to write each line into it. It also shows the removal of the old step "Copy and commit the reply". The grep at HEAD shows `judge.md:10`: "Set `Test verdict: none` on each item with `Method: text only`." That step is in the part for the orchestrator, before the Judge starts.

## AT-46: The review round command lists the threads of PR #109

App: root
Then: it prints the round number and each open thread or comment of Brian, or the line that none is open.
Files: `evidence/AT-46/output.txt`
Observation: The output of `python3 scripts/review_round.py threads 109` shows `Round 1 of PR 109.` and `No thread or comment of Brian is open.`, with exit code 0. The `gh pr view 109 --comments` run exits 1 on a GitHub Projects (classic) deprecation error; the file adds `gh pr view 109 --json comments,reviews`, which shows no comments and no reviews, and `gh api .../pulls/109/comments`, which shows 0 review comments.

## AT-47: The Retro run command gives the stage times of PR #109

App: root
Then: it prints the branch `win-stale-agent-text`, the PR number 109, and one line `<stage>: <minutes> min` for each stage.
Files: `evidence/AT-47/output.txt`
Observation: The output of `python3 scripts/retro_run.py 109` shows `Branch: win-stale-agent-text`, `PR: 109`, and eight `<stage>: <minutes> min` lines, from `boundary and go: 14 min` to `PR to a green check: 10 min`, then `Total: 66 min`. The exit code is 0.

## AT-48: The Codex doctor passes on a good setup

App: root
Then: it prints one passed line for each check, and it exits 0.
Files: `evidence/AT-48/output.txt`
Observation: The output shows four `pass:` lines: the skill links `research` and `diagnosing-bugs`, the active ruleset `main`, and its rules, bypass, and target. The exit code is 0.

## AT-49: The Codex doctor names a missing skill link

App: root
Then: it exits 1, and one line names the missing link and the setup step that makes it.
Files: `evidence/AT-49/output.txt`
Observation: The fixture home holds only `.agents/skills/research/SKILL.md`. The output shows `gap: skill link diagnosing-bugs: no file at <home>/.agents/skills/diagnosing-bugs/SKILL.md. Fix: step 6 of docs/agents/codex.md.`, and the exit code is 1.

## AT-50: Each Step script runs with the standard library only

App: root
Then: each run exits 0.
Files: `evidence/AT-50/output.txt`
Observation: The file lists the 20 scripts that the spec adds under `scripts/` and runs `python3 -S scripts/<name>.py --help` for the nine Step scripts named in RECORD.md: codex_doctor, frontier, judge_diff, merge_ticket, names, preflight, retro_run, review_round, worktree. Each of the nine runs shows exit 0.

## AT-51: Each skill calls a Step script with one line

App: root
Then: each such line has the shape "Run `python3 scripts/<name>.py <arguments>`.", and no step list of that script stays beside it.
Files: `evidence/AT-51/output.txt`, `evidence/AT-51/hits.txt`, `evidence/AT-51/record-table.md`, `evidence/AT-51/scripts-on-main.txt`
Observation: The grep shows 29 hits that name a Step script of this spec or `verdict.py`; 27 have the plain shape "Run `python3 scripts/<name>.py <arguments>`.", and 2 are `verdict.py` command lines in code blocks (`review/github.md:14`, `implement/judge.md:68`). The other hits name the old `queue.py` or `scripts/` in prose, and some `queue.py` lines are not in the plain shape (for example `to-tickets/SKILL.md:34`, `quick/SKILL.md:75`). `scripts-on-main.txt` shows that `main` already holds `queue.py` and `verdict.py`, and it lists the scripts that this spec adds.

## AT-52: Each script is under the cap, or Brian approved it

App: root
Then: each count is 120 or less, or the ticket of the script holds a dated comment with the approval of Brian.
Files: `evidence/AT-52/output.txt`, `evidence/AT-52/record-table.md`
Observation: The table at 49398ffb gives each of the 26 new files with its lines of code; the highest count is 119 for `scripts/pr_record.py`, then 116 for `scripts/retro_run.py`. The approval grep finds no dated approval comment of Brian, only the checklist line of ticket 14; the counts match the copied RECORD.md table.

## AT-53: The record gives the size of the text at the end

App: root
Then: the table gives the start count, the end count, and the change of each file, and the end total is less than 158,364.
Files: `evidence/AT-53/output.txt`, `evidence/AT-53/record-table.md`
Observation: The table gives the start, the end, and the change of each of the 29 files. The output shows an end total of 141575 against a start of 158364, a change of -16789; this matches the copied RECORD.md table.

## AT-54: The scripts lane stays under 30 seconds

App: root
Then: the median time is under 30 seconds, and the record gives the test count and the three times.
Files: `evidence/AT-54/output.txt`
Observation: The output shows three runs of the scripts lane, `python3 -B scripts/scripts_lane.py scripts`, each with 384 tests and the exit code 0. The real times are 19.53 s, 19.42 s, and 19.41 s, so the median is 19.42 s. Before each run, no other check ran and the 1-minute load average was 5.4 to 5.7.

## AT-55: No test asserts a deleted prose line

App: root
Then: it passes, and the diff of `test_skill_smoke.py` and `test_retro_skill.py` shows a test of a script for each removed text assert.
Files: `evidence/AT-55/output.txt`, `evidence/AT-55/tests.diff.txt`, `evidence/AT-55/record-table.md`
Observation: The output, from a temp clone at 49398ffb, shows `Ran 402 tests` and `OK`, exit code 0. The diff of the two test files removes seven `test_retro_*` tests and `ImplementJudgeHardStopTest`, and a grep shows each replacement test that RECORD.md names in `test_retro_run.py`, `test_preflight.py`, `test_queue.py`, and `slow/test_pr_record_commits.py`.

## AT-56: ADR 0040 records the change

App: root
Then: ADR 0040 exists, the index lists it, and ADRs 0016, 0019, and 0033 each hold a line that names ADR 0040.
Files: `evidence/AT-56/output.txt`
Observation: The output shows `docs/adr/0040-a-rule-lives-in-a-script-and-its-prose-goes.md`, the index line 63 of `docs/adr/README.md`, and one line that names ADR 0040 in each of ADRs 0016, 0019, and 0033. The run of `test_adr_index.py` shows `Ran 1 test` and `OK`.

## AT-57: The text diff holds only deletes and Run lines

App: root
Then: each added line is a "Run" line of a Step script, a kept line with words cut and none added, a kept line with a changed list number or step number, a condition line before a Run line, or a blank line. The 8 lines of new words that `RECORD.md` lists are the only other added lines.
Files: `evidence/AT-57/output.txt`, `evidence/AT-57/diff.txt`, `evidence/AT-57/record-table.md`
Observation: The output lists the 98 added lines of the diff of the 29 files, with path and line number, and `diff.txt` holds the full diff. The copied RECORD.md table gives the kind of each of the 98 lines in one row per line, and sorts them into 27 Run, 5 condition line, 21 renumber, 2 step reference, 26 cut, 9 blank, and 8 "new words" lines (in `implement/build.md:83`, `implement/judge.md:115`, and `quick/judge.md` lines 33, 52, 74, 81, 84, 102), and says no line is a join of two kept lines.

## AT-58: No script builds the fix groups

App: root
Then: no root script builds fix groups, and the build text still holds the prose of the fix groups.
Files: `evidence/AT-58/output.txt`, `evidence/AT-58/record-table.md`
Observation: The output lists the root scripts; no script name names a fix group. A grep for "fix group" in `scripts/*.py` finds only `pr_record.py` and its test, where `fix group` is an allowed `Action:` value of FLAGS.md; `implement/build.md` lines 78 to 100 still hold the prose of the fix groups.

## AT-59: The ruleset `main` did not change

App: root
Then: the list of required statuses is `verdict` alone.
Files: `evidence/AT-59/output.txt`
Observation: The read is before the PR opens. The output of `gh api` shows the ruleset `main`, and the list of required status checks is `["verdict"]`.

## AT-60: The work of `fast-loop` is untouched

App: root
Then: the nine worktrees exist, `fast-loop` is at `e3d46541`, and `fast-loop-04` is at `115cb6b2`.
Files: `evidence/AT-60/output.txt`
Observation: The output of `git worktree list` shows nine `fast-loop` worktrees; `fast-loop` and seven ticket worktrees are at `e3d46541`, and `fast-loop-04` is at `115cb6b2`. `git log -1 fast-loop-04` shows commit `115cb6b25388068d7b42c8dfdff3793cb445de7e`.
