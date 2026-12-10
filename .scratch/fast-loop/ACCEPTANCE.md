# Fast loop: acceptance tests

Spec: `.scratch/fast-loop/PRD.md`.

The Test verdict: the Judge gives one for each test in `VERDICTS.md`. The Judge is a fresh subagent that reads only this file and the evidence. The PR merges when every test has PASS and Brian gives no FAIL in a PR comment (ADR 0026). The agent that builds the work records the evidence and gives no Test verdict.

These tests check CI, the commit hook, and the Mac. They have no page, so they have no screenshots. Time each Mac test on a quiet Mac, with a load below 4, and record the load. Run the CI dispatches one at a time, because two runs at the same time pass the free limit of 20 jobs. Never deploy an unmerged branch to Fly or to a live host for a test.

## Tests

AT-1: A site source file selects only the site tests that reach it
App: root
Stories: 13, 16
Given: The Spec branch, with a one-line comment change in `apps/site/src/lib/config.ts`.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output holds the site unit group with a Bun `--changed` base, and no pipeline, api, or package group. The site unit tests that run are fewer than 2060.
Evidence: The command, its output, and the count of site unit tests that ran.

AT-2: A pipeline source file selects only the pipeline groups
App: root
Stories: 2, 13
Given: The Spec branch, with a one-line comment change in `apps/pipeline/src/cornerstone/cli.py`.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output holds the pipeline groups and no site group.
Evidence: The command and its output.

AT-3: A shared test helper selects each test that imports it
App: root
Stories: 15
Given: The Spec branch, with a one-line comment change in `apps/pipeline/tests/fakes.py`.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output holds the tests of `packages/waiver`, and of each other package whose tests import `fakes.py`.
Evidence: The command, its output, and the `git grep` list of the test files that import `fakes.py`.

AT-4: A fixture that a site test reads with fs selects that test
App: root
Stories: 16
Given: The Spec branch, with a change in `apps/site/src/fixtures/free-answer/block-list.sse`.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output selects `apps/site/src/app/front-door/answer-block.test.ts`.
Evidence: The command and its output.

AT-5: A client TOML file selects the site tests that read it
App: root
Stories: 16
Given: The Spec branch, with a change in `clients/cpc/brand.toml`.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output selects `apps/site/src/app/brand-tokens.test.ts`.
Evidence: The command and its output.

AT-6: A shared file forces the full set
App: root
Stories: 14
Given: The Spec branch.
When: The select rule runs on each of `pnpm-lock.yaml`, `uv.lock`, `.github/workflows/check.yml`, the `Makefile`, the Bun config, and one file under `packages/design/`, one path at a time.
Then: Each of the 6 runs selects every group.
Evidence: The 6 commands and their output.

AT-7: A .scratch change selects only the tests that read .scratch
App: root
Stories: 17, 19
Given: The Spec branch, with a change in `.scratch/fast-loop/MAP.md` only.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output selects the tracker rule tests and the README rule tests, and no other site, pipeline, api, or package test. The scripts lane runs in full, as ADR 0040 sets.
Evidence: The command and its output.

AT-8: A GLOSSARY.md change selects no member test
App: root
Stories: 18
Given: The Spec branch, with a change in `GLOSSARY.md` only.
When: The select rule runs on the path list, as a function and from the command line.
Then: The output selects no member test.
Evidence: The command and its output.

AT-9: A weekly publish selects the client data tests and the site build
App: root
Stories: 8
Given: The real publish commit `7c0c71ae` "Week 11", which changes only files under `clients/`.
When: The select rule runs on the paths of `git diff --name-only 7c0c71ae^ 7c0c71ae`.
Then: The output selects the tests that read client data and the site build, and not every group.
Evidence: The command and its output.

AT-10: The rule test fails on a test file that no glob selects
App: root
Stories: 20
Given: A scratch commit on a throwaway branch from the Spec branch. It adds one site test that reads a new file with `fs`, and no glob for that file.
When: The rule test runs.
Then: The rule test fails and names the new test file and the path that it reads.
Evidence: The command and its red output, and the same command green on the Spec branch.

AT-11: The hook, check-fast, and CI select the same groups
App: root
Stories: 13, 35
Given: The Spec branch, with the change of AT-1.
When: The selection runs in the hook path `make check-fast STAGED=1`, in `make check-fast BASE=fast-loop`, and in the first job of `Check` on a PR of the same change.
Then: The three selections name the same groups.
Evidence: The two command outputs and the log of the first job of `Check`.

AT-12: A PR of a one-line site fix turns green in 180 s or less
App: root
Stories: 1, 31
Given: 3 PRs to the Spec branch, each with a one-line change in a site source file.
When: `Check` runs on each PR.
Then: The median wall time from the start of the run to the end of the gate job `check` is 180 s or less.
Evidence: The run ids of 3 real `Check` runs, the job times from `gh api repos/{owner}/{repo}/actions/runs/<id>/jobs`, and the median.

AT-13: A PR of a one-line pipeline fix turns green in 180 s or less
App: root
Stories: 2
Given: 3 PRs to the Spec branch, each with a one-line change in a pipeline source file.
When: `Check` runs on each PR.
Then: The median wall time to the end of the gate job `check` is 180 s or less.
Evidence: The run ids of 3 real `Check` runs, the job times from `gh api repos/{owner}/{repo}/actions/runs/<id>/jobs`, and the median.

AT-14: A PR with only records turns green in 45 s or less
App: root
Stories: 3, 19
Given: 3 PRs to the Spec branch, each with a change only in `.scratch/` or `docs/`.
When: `Check` runs on each PR.
Then: The median wall time to the end of the gate job `check` is 45 s or less, and the tracker rule test ran in each run.
Evidence: The run ids of 3 real `Check` runs, the job times from `gh api repos/{owner}/{repo}/actions/runs/<id>/jobs`, and the median. Also the log line of the tracker rule test of each run.

AT-15: The gate passes when the rule skips a job
App: root
Stories: 21
Given: The records-only PRs of AT-14.
When: The gate job `check` reads the results of the skipped jobs.
Then: The gate job `check` is green, and the jobs that the rule did not select show as skipped.
Evidence: The job list of one run, with the conclusion of each job.

AT-16: The gate fails when a selected job fails
App: root
Stories: 22
Given: A throwaway PR to the Spec branch with one site unit test that fails on purpose. The PR is closed after the run.
When: `Check` runs on the PR.
Then: The site unit job is red, and the gate job `check` is red.
Evidence: The run id, the job list with the conclusion of each job, and the closed PR.

AT-17: A CI job checks out no evidence file
App: root
Stories: 23
Given: One `Check` run of AT-12.
When: The checkout step of the site unit job runs.
Then: The checkout log of the job shows the sparse pattern `!/.scratch/*/evidence/`, and its checkout step takes less than the 38 s median of the last 6 push runs on `main`.
Evidence: The sparse pattern line of the checkout log, and the step times.

AT-18: A push to main runs every group
App: root
Stories: 5
Given: A full run of `Check` on the Spec branch with the input that marks a push to `main`, or the first push to `main` after the merge.
When: `Check` runs.
Then: Each test job ends with success. On a dispatch, only `rule-tests`, `rule-tests-python`, `rule-tests-site`, `deploy-sites-build`, and `deploy-api-build` skip. The evidence records the wall time.
Evidence: The run id and the job list with the conclusion and the time of each job.

AT-19: A red full run uploads nothing
App: root
Stories: 6
Given: Two red runs. The first is a real red run of `Check` on `main` from the last 40 runs. The second is a run of the changed deploy on a throwaway branch, where one test fails on purpose and a harmless `echo` replaces each upload command. The throwaway branch reads no deploy secret.
When: The deploy workflows read the result of each red run.
Then: No upload ran for either red run. On the throwaway branch, the deploy build ran beside the full run and the `echo` step did not run.
Evidence: The run id of the red run on `main`, and the runs of `Deploy sites` and `Deploy API` for the same commit. The run id of the throwaway run, its job and step list, the diff of the throwaway branch, and a second throwaway run with a passing test where the `echo` step ran.

AT-20: A merge goes live in 7 min 30 s or less
App: root
Stories: 4, 33
Given: A full run of `Check` on the Spec branch with the deploy build beside it, and no upload.
When: The full run and the deploy build run.
Then: The deploy build ends before the full run ends. The full run time plus the median upload step time of the last 5 deploys is 7 min 30 s or less.
Evidence: The run ids, the job times, and the upload step times of the last 5 deploys.

AT-21: The deploy makes one checkout
App: root
Stories: 32
Given: The deploy build of AT-20.
When: The deploy build runs.
Then: The log of the deploy shows one checkout step, not two in a row.
Evidence: The job list and the step list of the deploy run.

AT-22: A PR can merge while main is red
App: root
Stories: 9
Given: The gate job `check` of `Check` on a PR.
When: A reader reads the gate job and the steps before it.
Then: No step of a PR run reads the state of the last run on `main`.
Evidence: The gate job and its needs, quoted from the workflow file.

AT-23: A 4ag skill stops on a red main
App: root
Stories: 10, 11
Given: A real red run of `Check` on `main`, given to the check of the last full run.
When: A `4ag` skill starts and runs its check of the last full run.
Then: The skill stops before its first step. It offers a `4ag:quick` Bug run and names the job log of the red run.
Evidence: The command output of the check with the real red run id.

AT-24: A 4ag skill goes on when main is green
App: root
Stories: 10
Given: A real green run of `Check` on `main`.
When: The check of the last full run runs.
Then: The check prints that `main` is green and exits 0.
Evidence: The command and its output.

AT-25: The api tests run in 3 shards
App: api
Stories: 26
Given: The full run of AT-18.
When: The api tests run.
Then: `Check` shows `api (1)`, `api (2)`, and `api (3)`, all green, and the slowest shard ends at least 100 s before the old api job time of 280 to 370 s.
Evidence: The job list and the job times.

AT-26: No pipeline test takes about 100 s
App: pipeline
Stories: 27
Given: The full run of AT-18.
When: The pipeline tests run with `--durations=10`.
Then: No test takes 20 s or more.
Evidence: The `--durations` lines from the job log.

AT-27: The browser shards end close together
App: site
Stories: 28
Given: The full run of AT-18.
When: The browser shards run.
Then: On the shards of a normal runner, the slowest browser step is at most 120 s longer than the fastest.
Evidence: The browser step time of each shard, and a note of which shards ran on a slow runner.

AT-28: The 3 slow rules browser tests are fast
App: site
Stories: 29
Given: The full run of AT-18.
When: The `rules` pass runs the tests at `evidence-rules.spec.ts` "two clients" and "each verb", and the test at `smoke-rules.spec.ts` "a click on a missing element".
Then: Each of the 3 tests takes 15 s or less.
Evidence: The Playwright report lines of the 3 tests.

AT-29: The Next builds of a browser shard take 100 s or less
App: site
Stories: 30
Given: The full run of AT-18.
When: The browser shards run their Next builds.
Then: The build time of each shard is 100 s or less, and the log of each shard shows each kept candidate.
Evidence: The build lines from the log of each shard, and the time of each candidate.

AT-30: The hook on a one-line site change takes 30 s or less
App: root
Stories: 34, 35
Given: A quiet Mac with a load below 4, and the change of AT-1 staged.
When: `make check-fast STAGED=1` runs, through a real commit.
Then: The hook takes 30 s or less, in each of 2 runs.
Evidence: The commands, the times, the load, and the commit ids. Decision 02 (`decisions/02-research-local-baselines.md`) holds the method.

AT-31: The hook on a one-line pipeline change takes 30 s or less
App: root
Stories: 34
Given: A quiet Mac, and the change of AT-2 staged.
When: The hook runs through a real commit.
Then: The hook takes 30 s or less, in each of 2 runs.
Evidence: The commands, the times, the load, and the commit ids.

AT-32: The hook on a .scratch-only change takes 30 s or less
App: root
Stories: 17, 34
Given: A quiet Mac, and the change of AT-7 staged.
When: The hook runs through a real commit.
Then: The hook takes 30 s or less, in each of 2 runs.
Evidence: The commands, the times, the load, and the commit ids.

AT-33: A third heavy run waits for a free slot
App: root
Stories: 36, 37
Given: A quiet Mac. Two heavy runs hold the 2 slots of the lock.
When: A third heavy run starts.
Then: The third run waits until a slot is free, then runs and passes.
Evidence: The start and end times of the 3 runs, and the output of the third run.

AT-34: The lock logs each wait
App: root
Stories: 38
Given: The 3 runs of AT-33.
When: A reader reads the wait log of the lock.
Then: The log has one line for the third run, with its wait time in seconds.
Evidence: The lines of the wait log.

AT-35: An evidence run builds once per client and opens one browser
App: site
Stories: 39
Given: The Spec worktree. One site evidence run for 1 test with at least 4 shots, for `cpc`.
When: The evidence run runs.
Then: The log shows one build for `cpc` and one start of each browser for all the shots.
Evidence: The command and its log.

AT-36: A run stops what it started
App: root
Stories: 40
Given: A quiet Mac. A smoke run of one flow.
When: The smoke run ends.
Then: No process that the run started is alive, and its ports are free.
Evidence: The process list and `lsof` of the ports before and after the run.

AT-37: A run never stops a process of another session
App: root
Stories: 41
Given: A quiet Mac. A process that the evidence agent starts first, outside the run, holds a port of its own.
When: A smoke run starts and ends.
Then: The outside process is still alive after the run.
Evidence: Its pid and the process list before and after the run.

AT-38: A run removes the worktree that it made
App: root
Stories: 42
Given: A ticket worktree that a build step of `4ag:implement` made, with `node_modules` and `.next`.
When: The ticket merges and the build step ends.
Then: The worktree folder does not exist, and `git worktree list` does not name it.
Evidence: `git worktree list` and `ls` before and after.

AT-39: An agent worktree checks out only its own evidence
App: root
Stories: 24
Given: A new worktree made by the skill step for the feature `fast-loop`.
When: A reader counts the evidence files in it.
Then: It has no file under the evidence folder of another feature, and its `.scratch` is at least 900 MB smaller than in the main checkout.
Evidence: `find` counts and `du -sh .scratch` in both.

AT-40: The evidence runner works in a sparse worktree
App: site
Stories: 25
Given: The worktree of AT-39.
When: One site evidence run of 1 test runs in it.
Then: The run writes its shots under `.scratch/fast-loop/evidence/`.
Evidence: The command, its log, and the list of the new files.

AT-41: The glossary has the three terms, each with one meaning
App: root
Stories: 46
Given: The Spec branch.
When: A reader reads `GLOSSARY.md`.
Then: Diff run, Full run, and Select rule each have one entry, and the skills and AGENTS.md files use each term with that meaning only.
Evidence: The entries, and `git grep` of each term.

AT-42: The evidence checks and the select rule agree on GLOSSARY.md
App: root
Stories: 47
Given: The Spec branch.
When: The scope of the evidence checks and the select rule each run on `GLOSSARY.md` only.
Then: Both say that the path holds only records.
Evidence: The two commands and their output.

AT-43: An ADR records the diff run and the full run
App: root
Stories: 5, 9
Given: The Spec branch.
When: A reader reads `docs/adr/`.
Then: One new ADR says that a PR gets a diff run and that the full run on `main` gates the deploy, with the reasons.
Evidence: The path and the text of the ADR.

AT-44: No retry is added
App: root
Stories: 48
Given: The Spec branch.
When: `python3 scripts/retry_rule.py` runs.
Then: It passes.
Evidence: The command and its output.

AT-45: No paid or self-hosted runner and no Land
App: root
Stories: none
Given: The Spec branch.
When: A reader reads each `runs-on` and each `uses` line of `.github/workflows/`.
Then: Each `runs-on` names a GitHub-hosted free runner, and no line names Land.
Evidence: `git grep -n -E "runs-on|land" .github/workflows/`.

AT-46: No nightly test run, no automatic revert, and no hard block
App: root
Stories: none
Given: The Spec branch.
When: A reader reads the triggers and jobs of `.github/workflows/`.
Then: No `schedule` trigger runs tests, no workflow reverts a commit, and no PR job fails on a red `main`.
Evidence: The `on:` blocks, quoted, and `git grep -n -E "schedule|revert" .github/workflows/`.

AT-47: The evidence runs do not move to GitHub and the history stays
App: root
Stories: none
Given: The Spec branch.
When: A reader compares the workflows and the history of `main`.
Then: No workflow runs a site evidence run, and `git merge-base --is-ancestor 7c0c71ae fast-loop` exits 0.
Evidence: The `git grep` of the evidence command in `.github/workflows/`, and the command and exit code.

## Trace

Story 1: AT-12
Story 2: AT-2, AT-13
Story 3: AT-14
Story 4: AT-20
Story 5: AT-18, AT-43
Story 6: AT-19
Story 7: no test. Reason: The deploy is automatic now, on the `workflow_run` event of `Check`. AT-19 and AT-20 show it.
Story 8: AT-9
Story 9: AT-22, AT-43
Story 10: AT-23, AT-24
Story 11: AT-23
Story 12: no test. Reason: GitHub sends this email by itself. The spec adds no code for it.
Story 13: AT-1, AT-2, AT-11
Story 14: AT-6
Story 15: AT-3
Story 16: AT-1, AT-4, AT-5
Story 17: AT-7, AT-32
Story 18: AT-8
Story 19: AT-7, AT-14
Story 20: AT-10
Story 21: AT-15
Story 22: AT-16
Story 23: AT-17
Story 24: AT-39
Story 25: AT-40
Story 26: AT-25
Story 27: AT-26
Story 28: AT-27
Story 29: AT-28
Story 30: AT-29
Story 31: AT-12
Story 32: AT-21
Story 33: AT-20
Story 34: AT-30, AT-31, AT-32
Story 35: AT-11, AT-30
Story 36: AT-33
Story 37: AT-33
Story 38: AT-34
Story 39: AT-35
Story 40: AT-36
Story 41: AT-37
Story 42: AT-38
Story 43: no test. Reason: This is a rule of the evidence, not a behavior. Each test of a CI ceiling asks for the median of 3 runs.
Story 44: no test. Reason: This is a rule of the evidence. Each timing test records the time that it reaches.
Story 45: no test. Reason: AT-45 covers it as an Out of Scope test.
Story 46: AT-41
Story 47: AT-42
Story 48: AT-44
Out of scope "Paid larger runners": AT-45
Out of scope "A self-hosted runner": AT-45
Out of scope "A move of tests to a nightly run": AT-46
Out of scope "A move of the evidence runs to a GitHub job": AT-47
Out of scope "A rewrite of the history": AT-47
Out of scope "Land": AT-45
Out of scope "A cap on the number of parallel agents": no test. Reason: an agent cannot build it by mistake from this spec.
Out of scope "An automatic revert and a hard block": AT-46

## Revisions

- 2026-11-30: AT-19 also asks for a red run on the changed deploy. The first text proved only the rule of today. Brian agreed to the change.
- 2026-12-09: AT-7 no longer says "no other test". The hook runs the scripts lane in full on each commit (ADR 0040). Brian agreed to the change.
- 2026-12-09: AT-30 names Decision 02 as the file with the method. Ticket 02 holds no method. Brian agreed to the change.
- 2026-12-10: AT-11 says `BASE=fast-loop`, not `BASE=main`. Before the merge, the diff against `main` holds the whole branch diff. Brian agreed to the change.
- 2026-12-10: AT-14 has a ceiling of 45 s, not 30 s. Two rounds of work took the median from 51 s to 35 s, and the start time of a runner changes by about 10 s from run to run. Brian agreed to the change.
- 2026-12-10: AT-17 asks for the sparse pattern line and a checkout step below the 38 s median of the last 6 push runs on `main`. No step runs the `find` count, and the old baseline of 61 to 100 s was wrong. Brian agreed to the change.
- 2026-12-10: AT-18 names the 5 jobs that skip by design on a dispatch. Brian agreed to the change.
- 2026-12-10: AT-20 has a ceiling of 7 min 30 s, not 5 min. The real number on free runners is 403 s. The PRD keeps the aim of 5 min, and the PR body names the miss. Brian agreed to the change.
- 2026-12-10: AT-25 names 3 api shards, not 2. Fix group h made the third shard. Brian agreed to the change.
- 2026-12-10: AT-27 allows a spread of 120 s, not 30 s. The real spread is 92 s. Brian agreed to the change.
- 2026-12-10: AT-29 has a ceiling of 100 s for each shard, not the 59 s baseline. The real builds take 54.6 to 87.5 s, so 6 of 7 shards are slower than the baseline. Brian agreed to the change.
