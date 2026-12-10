# Fast loop: free CI as fast as it can be, and less load on the Mac: evidence

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests: `.scratch/fast-loop/ACCEPTANCE.md`.
Built from: `eaa501b9`, on 2026-12-10. The agent gives no Test verdict. The Judge gives one for each test in `VERDICTS.md`.
Round time: 1 min for 2 site tests.

Smoke run: `Smoke run: 8 flows, 8 passed, 0 failed` (the last line of `evidence/smoke/smoke.log`, built from `e450b9e0`). Folder: `evidence/smoke/`. The command and its full output are in `evidence/smoke/output.txt`.

AT-14, AT-18, AT-25 to AT-27, and AT-29 are from `eaa501b9`. AT-11 to AT-13, AT-15 to AT-17, AT-20, and AT-28 are from `5dc17ac8`. After `5dc17ac8`, the commits merge `main` (pnpm 12.28.0), add the PR job `rule-tests-python`, run the scripts lane of a PR in 4 processes, and change `apps/pipeline/tests/test_sim.py`. AT-19 and AT-21 are from `4cb34285`. The hook times (AT-30 to AT-32) are from `701c4b94`. The smoke run and AT-23, AT-24, AT-35 to AT-38, and AT-40 are from `e450b9e0`. Each other test is from `3c393301`. After `3c393301`, the commits change the select rule for site source (no browser group in a diff run), the shards and the checkouts of `check.yml`, test files, the Makefiles, `apps/site/playwright-timings.json`, the ports module of the site runs, and `scripts/main_run.py`.

## AT-1: A site source file selects only the site tests that reach it

App: root
Then: The output holds the site unit group with a Bun `--changed` base, and no pipeline, api, or package group. The site unit tests that run are fewer than 2060.
Files: `evidence/AT-1/check-fast.txt`, `evidence/AT-1/output-2.txt`, `evidence/AT-1/output-3.txt`, `evidence/AT-1/output.txt`
Observation: `output-3.txt` shows the select rule CLI on the changed `apps/site/src/lib/config.ts`: groups `site-unit site-browser`, `site-unit: bun test --changed=HEAD`, and no pipeline, api, or package group; `output-2.txt` shows the same as a function. `check-fast.txt` shows `make check-fast BASE=fast-loop` run the site unit tests of the selection: 436 pass across 35 files plus 22 pass across 5 files, 458 in total.

## AT-2: A pipeline source file selects only the pipeline groups

App: root
Then: The output holds the pipeline groups and no site group.
Files: `evidence/AT-2/output-2.txt`, `evidence/AT-2/output-3.txt`, `evidence/AT-2/output.txt`
Observation: `output-2.txt` and `output-3.txt` show the groups `pipeline-parallel pipeline-serial api` for the changed `cli.py`, `site-unit: none`, and no site group. The api group is there because the api depends on the pipeline.

## AT-3: A shared test helper selects each test that imports it

App: root
Then: The output holds the tests of `packages/waiver`, and of each other package whose tests import `fakes.py`.
Files: `evidence/AT-3/grep.txt`, `evidence/AT-3/output-2.txt`, `evidence/AT-3/output-3.txt`, `evidence/AT-3/output.txt`
Observation: `output-3.txt` shows that `apps/pipeline/tests/fakes.py` forces the full set: `full: yes`, with every group, `packages/waiver` among them. `grep.txt` lists the test files that import `fakes`: files of `apps/api`, `apps/pipeline`, and `packages/waiver`, and each of those owners is in the selected groups.

## AT-4: A fixture that a site test reads with fs selects that test

App: root
Then: The output selects `apps/site/src/app/front-door/answer-block.test.ts`.
Files: `evidence/AT-4/output-2.txt`, `evidence/AT-4/output-3.txt`, `evidence/AT-4/output.txt`
Observation: `output-2.txt` and `output-3.txt` show that the change in `block-list.sse` selects `apps/site/src/app/front-door/answer-block.test.ts`, with four more front door tests and the tree rule tests.

## AT-5: A client TOML file selects the site tests that read it

App: root
Then: The output selects `apps/site/src/app/brand-tokens.test.ts`.
Files: `evidence/AT-5/output-2.txt`, `evidence/AT-5/output-3.txt`, `evidence/AT-5/output.txt`
Observation: `output-2.txt` and `output-3.txt` show that the change in `clients/cpc/brand.toml` selects `apps/site/src/app/brand-tokens.test.ts`. The same output also shows `full: yes`, so every group runs too.

## AT-6: A shared file forces the full set

App: root
Then: Each of the 6 runs selects every group.
Files: `evidence/AT-6/output-2.txt`, `evidence/AT-6/output-3.txt`, `evidence/AT-6/output-4.txt`, `evidence/AT-6/output-5.txt`, `evidence/AT-6/output-6.txt`, `evidence/AT-6/output.txt`
Observation: The 6 files show `full: yes` and the same list of every group for `pnpm-lock.yaml`, `uv.lock`, `.github/workflows/check.yml`, `Makefile`, `apps/site/bunfig.toml`, and `packages/design/site/brand/brand.ts`.

## AT-7: A .scratch change selects only the tests that read .scratch

App: root
Then: The output selects the tracker rule tests and the README rule tests, and no other site, pipeline, api, or package test. The scripts lane runs in full, as ADR 0040 sets.
Files: `evidence/AT-7/output-2.txt`, `evidence/AT-7/output-3.txt`, `evidence/AT-7/output-4.txt`, `evidence/AT-7/output.txt`
Observation: `output-3.txt` shows `groups: none` and only the tests `test_rule_readmes.py`, `test_rule_tracker.py`, `readme-rule.test.ts`, and `tracker-rule.test.ts` for the change in `MAP.md`. `output-4.txt` shows `make check-fast BASE=fast-loop` run those 4 files (22 pytest and 18 bun tests), the site lint, format, and typecheck steps, and the scripts lane with 432 tests.

## AT-8: A GLOSSARY.md change selects no member test

App: root
Then: The output selects no member test.
Files: `evidence/AT-8/output-2.txt`, `evidence/AT-8/output-3.txt`, `evidence/AT-8/output.txt`
Observation: `output-2.txt` and `output-3.txt` show `groups: none`, `site-unit: none`, and `tests: none` for the change in `GLOSSARY.md`.

## AT-9: A weekly publish selects the client data tests and the site build

App: root
Then: The output selects the tests that read client data and the site build, and not every group.
Files: `evidence/AT-9/output-2.txt`, `evidence/AT-9/output-3.txt`, `evidence/AT-9/output-4.txt`, `evidence/AT-9/output-5.txt`, `evidence/AT-9/output.txt`
Observation: `output-3.txt` shows `full: no`, the groups `site-browser pipeline-parallel pipeline-serial api`, and the client data tests `midseason-fixture.test.mjs` and `published-files.test.ts` for the two paths of `7c0c71ae`; `output-4.txt` shows the same for a push to main in `ci_select.py`, with `packages=false` and `site-unit=false`. The files name the site build only as the group `site-browser`; `output-5.txt` shows that this job runs `make check-site-browser`, and its comment says each job builds each client.

## AT-10: The rule test fails on a test file that no glob selects

App: root
Then: The rule test fails and names the new test file and the path that it reads.
Files: `evidence/AT-10/output-2.txt`, `evidence/AT-10/output-3.txt`, `evidence/AT-10/output.txt`
Observation: The Given asks for a scratch commit, but the hook stopped it: `output.txt` shows `git commit` exit 1, and the hook run of `test_path_readers` names `apps/site/src/app/zz-evidence-reader.test.ts:6` and `zz-evidence-data.txt`. `output-2.txt` shows the rule test red on the throwaway branch with the two files staged, not committed, with the same names; `output-3.txt` shows the same command green (5 tests OK) on `fast-loop` at 3c393301.

## AT-11: The hook, check-fast, and CI select the same groups

App: root
Then: The three selections name the same groups.
Files: `evidence/AT-11/ci.txt`, `evidence/AT-11/local.txt`
Observation: The first job of Check on PR #126 (ci.txt, run 48589002787) prints site-unit=true and rule-tests=true with the 5 site tests component-rule, no-plate, readme-rule, suppression-rule, and no-push, and every other group false, site-browser included. In local.txt, `make check-fast STAGED=1` and `make check-fast BASE=fast-loop` each print "groups site-unit" with the same 5 tests.

## AT-12: A PR of a one-line site fix turns green in 180 s or less

App: root
Then: The median wall time from the start of the run to the end of the gate job `check` is 180 s or less.
Files: `evidence/AT-12/diff-1.txt`, `evidence/AT-12/diff-2.txt`, `evidence/AT-12/diff-3.txt`, `evidence/AT-12/jobs-1.json`, `evidence/AT-12/jobs-2.json`, `evidence/AT-12/jobs-3.json`, `evidence/AT-12/median.txt`, `evidence/AT-12/pr-1.txt`, `evidence/AT-12/pr-2.txt`, `evidence/AT-12/pr-3.txt`, `evidence/AT-12/run-1.json`, `evidence/AT-12/run-2.json`, `evidence/AT-12/run-3.json`
Observation: The 3 PR runs 48589002787, 48589484586, and 48589964684 (PRs #126, #127, #128, each closed) are green, with wall times of 78, 94, and 66 s, so the median is 78 s (median.txt). site-unit (1) is the critical path in each run.

## AT-13: A PR of a one-line pipeline fix turns green in 180 s or less

App: root
Then: The median wall time to the end of the gate job `check` is 180 s or less.
Files: `evidence/AT-13/diff-1.txt`, `evidence/AT-13/diff-2.txt`, `evidence/AT-13/diff-3.txt`, `evidence/AT-13/jobs-1.json`, `evidence/AT-13/jobs-2.json`, `evidence/AT-13/jobs-3.json`, `evidence/AT-13/median.txt`, `evidence/AT-13/pr-1.txt`, `evidence/AT-13/pr-2.txt`, `evidence/AT-13/pr-3.txt`, `evidence/AT-13/run-1.json`, `evidence/AT-13/run-2.json`, `evidence/AT-13/run-3.json`
Observation: The 3 PR runs 48590296235, 48590959861, and 48591733154 (PRs #129, #130, #131, each closed) are green, with wall times of 155, 181, and 169 s, so the median is 169 s (median.txt). The pipeline-parallel shards are the critical path in each run.

## AT-14: A PR with only records turns green in 45 s or less

App: root
Then: The median wall time to the end of the gate job `check` is 45 s or less, and the tracker rule test ran in each run.
Files: `evidence/AT-14/diff-1.txt`, `evidence/AT-14/diff-2.txt`, `evidence/AT-14/diff-3.txt`, `evidence/AT-14/jobs-1.json`, `evidence/AT-14/jobs-2.json`, `evidence/AT-14/jobs-3.json`, `evidence/AT-14/logs-1.txt`, `evidence/AT-14/logs-2.txt`, `evidence/AT-14/logs-3.txt`, `evidence/AT-14/median.txt`, `evidence/AT-14/pr-1.txt`, `evidence/AT-14/pr-2.txt`, `evidence/AT-14/pr-3.txt`, `evidence/AT-14/run-1.json`, `evidence/AT-14/run-2.json`, `evidence/AT-14/run-3.json`, `evidence/AT-14/tracker-lines.txt`
Observation: The 3 PR runs 48641304371, 48641519631, and 48641742206 (PRs #136, #137, #138, each closed, head of the base `eaa501b9`) are green, with wall times of 26, 35, and 37 s, so the median is 35 s (median.txt); rule-tests-site is the last job before the gate in each run. Each run changes `.scratch/fast-loop/MAP.md` and selects the rule tests: in each run rule-tests-site ran tracker-rule.test.ts (each "the tracker rule" line "(pass)", "Ran 18 tests across 2 files"), rule-tests-python ran test_rule_tracker.py and test_rule_readmes.py ("22 passed"), and the scripts job ran the scripts lane ("Ran 448 tests") (tracker-lines.txt).

## AT-15: The gate passes when the rule skips a job

App: root
Then: The gate job `check` is green, and the jobs that the rule did not select show as skipped.
Files: `evidence/AT-15/output-2.txt`, `evidence/AT-15/output.txt`
Observation: In run 48592506126 (AT-14 run 1) the gate job check is success, and site-unit, site-browser, pipeline-parallel, pipeline-serial, api, packages, deploy-sites-build, and deploy-api-build show as skipped (output.txt). Run 48592770736 (AT-14 run 2) shows the same, with rule-tests skipped as well (output-2.txt).

## AT-16: The gate fails when a selected job fails

App: root
Then: The site unit job is red, and the gate job `check` is red.
Files: `evidence/AT-16/diff.txt`, `evidence/AT-16/failed-run.txt`, `evidence/AT-16/jobs.json`, `evidence/AT-16/output.txt`, `evidence/AT-16/pr.txt`, `evidence/AT-16/run.json`
Observation: Run 48593239431 on PR #135 (closed, not merged, pr.txt) has site-unit (1) failure, with "(fail) fails on purpose in CI for the fast-loop evidence of AT-16" in the log, and the gate job check failure (output.txt, failed-run.txt). select, scripts, rule-tests, and rule-tests-site are success, and the other jobs are skipped.

## AT-17: A CI job checks out no evidence file

App: root
Then: The checkout log of the job shows the sparse pattern `!/.scratch/*/evidence/`, and its checkout step takes less than the 38 s median of the last 6 push runs on `main`.
Files: `evidence/AT-17/find-in-log.txt`, `evidence/AT-17/site-unit-log.txt`, `evidence/AT-17/step-times.txt`
Observation: The site-unit (1) job of AT-12 run 1 (run 48589002787) has the sparse pattern `!/.scratch/*/evidence/` in its checkout log (find-in-log.txt, site-unit-log.txt), and its checkout step took 21 s. The same step on the last 6 push runs on main took 32 to 40 s, median 38 s (step-times.txt).

## AT-18: A push to main runs every group

App: root
Then: Each test job ends with success. On a dispatch, only `rule-tests`, `rule-tests-python`, `rule-tests-site`, `deploy-sites-build`, and `deploy-api-build` skip. The evidence records the wall time.
Files: `evidence/AT-18/if-lines.txt`, `evidence/AT-18/jobs.json`, `evidence/AT-18/output.txt`, `evidence/AT-18/run.json`, `evidence/AT-18/times.txt`
Observation: Run 48639870021 (gh workflow run on fast-loop, head eaa501b9, event workflow_dispatch, select prints full=true) is green in 374 s, and every test job ran with success; site-browser (2) is the last test job before the gate (times.txt). Five jobs show as skipped: rule-tests (the full run selects no single tests), rule-tests-python and rule-tests-site (the `if:` of each needs a pull_request), and deploy-sites-build and deploy-api-build (their `if:` needs a push to main or an input `deploy`, which the dispatch did not give) (if-lines.txt). No other job is skipped.

## AT-19: A red full run uploads nothing

App: root
Then: No upload ran for either red run. On the throwaway branch, the deploy build ran beside the full run and the `echo` step did not run.
Files: `evidence/AT-19/main-check-48464378403.txt`, `evidence/AT-19/main-deploy-api-48465258253.json`, `evidence/AT-19/main-deploy-sites-48465257373.json`, `evidence/AT-19/main-last-40-runs.json`, `evidence/AT-19/throwaway-diff.txt`, `evidence/AT-19/throwaway-green-echo.txt`, `evidence/AT-19/throwaway-green-run-48494262526.json`, `evidence/AT-19/throwaway-red-failed.txt`, `evidence/AT-19/throwaway-red-run-48493323658.json`, `evidence/AT-19/throwaway-runs.txt`
Observation: The red push run 48464378403 on main (69e557d9, one of 7 red runs in the last 40) has Deploy sites 48465257373 and Deploy API 48465258253 for the same commit, and each job of both is skipped with no step. On the throwaway branch, the red run 48493323658 (a site unit test fails on purpose) ran check / deploy-sites-build green from 07:10:05 to 07:11:15Z beside the full run, and the job deploy with the echo was skipped; the green run 48494262526 ran the deploy job, which printed "The upload of cpc would run here" and the same for norcal; no Deploy API run started on either branch.

## AT-20: A merge goes live in 7 min 30 s or less

App: root
Then: The deploy build ends before the full run ends. The full run time plus the median upload step time of the last 5 deploys is 7 min 30 s or less.
Files: `evidence/AT-20/deploy-echo.txt`, `evidence/AT-20/jobs.json`, `evidence/AT-20/run.json`, `evidence/AT-20/throwaway-diff.txt`, `evidence/AT-20/times.txt`, `evidence/AT-20/upload-steps.json`
Observation: In run 48597910881 (throwaway branch fast-loop-ev-deploy-green from 5dc17ac8, uploads replaced by echo, no secret) the deploy build ended at 16:52:52Z, 284 s before the gate ended at 16:57:36Z. The full run took 389 s, plus a median upload of 14 s from the last 5 deploys, for 403 s, which is 6 min 43 s; the site-browser shards are the critical path (the last, site-browser (2), ended at 16:57:29Z), and the API image build did not run, because it needs the Fly secret and Brian did not approve it yet.

## AT-21: The deploy makes one checkout

App: root
Then: The log of the deploy shows one checkout step, not two in a row.
Files: `evidence/AT-21/log-steps.txt`, `evidence/AT-21/steps.txt`
Observation: The job check / deploy-sites-build of run 48494262526 has one step "Check out the repository", and its log has one `Run actions/checkout@v7` group, then pnpm, Node, install, build, and upload-artifact. The job deploy has no checkout step: it downloads the artifact, then runs the upload step.

## AT-22: A PR can merge while main is red

App: root
Then: No step of a PR run reads the state of the last run on `main`.
Files: `evidence/AT-22/output-2.txt`, `evidence/AT-22/output-3.txt`, `evidence/AT-22/output-4.txt`, `evidence/AT-22/output.txt`
Observation: `output.txt` shows the gate job `check`: it needs only the jobs of the run and reads only `needs.*.result` and `needs.select.outputs.full`. `output-4.txt` shows the select job reads only the event, the ref, and the diff base. `output-2.txt` shows the one `gh run list --branch main` call, and `output-3.txt` shows that it sits in the job `deploy-api-build`, which runs only on a push to main or an API deploy input, not on a PR.

## AT-23: A 4ag skill stops on a red main

App: root
Then: The skill stops before its first step. It offers a `4ag:quick` Bug run and names the job log of the red run.
Files: `evidence/AT-23/run.txt`, `evidence/AT-23/output.txt`, `evidence/AT-23/output-2.txt`
Observation: `run.txt` shows that run 48464378403 is a failed `Check` push on `main`. With that real id, `main_run.py` prints `main is red`, the two failed jobs, `Job log: gh run view 48464378403 --log-failed`, and the `4ag:quick` Bug offer, exit 1; `preflight.py plan --dry-run` prints the same lines and `preflight/red-main: main is red. Stop before the first step.`, exit 1. Before that stop, preflight prints its dry-run merge sweep, with 2 commands planned and none sent.

## AT-24: A 4ag skill goes on when main is green

App: root
Then: The check prints that `main` is green and exits 0.
Files: `evidence/AT-24/run.txt`, `evidence/AT-24/output.txt`
Observation: `run.txt` shows that run 48461878640 is a successful `Check` push on `main`. With that real id, `main_run.py --run 48461878640` prints `main is green: run 48461878640 (Merge pull request #112 from bkwon94/bug-webkit-smoke, 39f886c9).` and exits 0.

## AT-25: The api tests run in 3 shards

App: api
Then: `Check` shows `api (1)`, `api (2)`, and `api (3)`, all green, and the slowest shard ends at least 100 s before the old api job time of 280 to 370 s.
Files: `evidence/AT-25/times.txt`
Observation: The full run 48639870021 shows 3 api shards, api (1), api (2), and api (3), each success, with job times of 99, 118, and 98 s. The slowest shard, 118 s, is 162 s below 280 s and 252 s below 370 s.

## AT-26: No pipeline test takes about 100 s

App: pipeline
Then: No test takes 20 s or more.
Files: `evidence/AT-26/ci-log.txt`
Observation: The 5 pipeline pytest calls of the full run 48639870021 (head `eaa501b9`) each print `--durations=10`. The slowest line is 14.38 s (setup, tests/test_fair_cache.py::test_a_warm_up_after_a_load_asks_only_the_keys_the_file_did_not_hold, shard 2); the next slowest are 13.22 s and 13.01 s. No line shows 20 s or more.

## AT-27: The browser shards end close together

App: site
Then: On the shards of a normal runner, the slowest browser step is at most 120 s longer than the fastest.
Files: `evidence/AT-27/browser-steps.txt`
Observation: The browser step of the 7 shards of the full run 48639870021 took 203 to 283 s, so the slowest (shard 2) is 80 s longer than the fastest (shard 5). The install step took 20 to 43 s on 6 shards and 82 s on shard 3, which may be a slow runner; shard 3 is not the slowest and not the fastest, so the spread is 80 s with it or without it. Shards 2, 4, 5, and 6 ran on image 20261207.23.1 and the others on 20261129.15.1.

## AT-28: The 3 slow rules browser tests are fast

App: site
Then: Each of the 3 tests takes 15 s or less.
Files: `evidence/AT-28/playwright-lines.txt`
Observation: The Playwright lines of the full run 48593547494 show "two tests with two clients" at 9.8 s, "a test with two clients" at 4.0 s, "each verb runs" at 13.1 s, and "a click on a missing element" at 11.6 s, all 15 s or less. Each test has a check mark.

## AT-29: The Next builds of a browser shard take 100 s or less

App: site
Then: The build time of each shard is 100 s or less, and the log of each shard shows each kept candidate.
Files: `evidence/AT-29/build-lines.txt`, `evidence/AT-29/candidates.txt`
Observation: By the method of the 59 s baseline (the `next build` line to the next `Running N tests` line), the Next builds of each shard took 66.5, 79.6, 64.0, 56.0, 48.8, 75.7, and 59.3 s on shards 1 to 7 of the full run 48639870021, so the longest is 79.6 s. The kept candidate, the skip of the type check, shows in the log of each shard: "Skipping validation of types" 6 times on each of shards 2 to 7 with no TypeScript pass, and 2 times on shard 1, which keeps 4 TypeScript passes (build-lines.txt, candidates.txt).

## AT-30: The hook on a one-line site change takes 30 s or less

App: root
Then: The hook takes 30 s or less, in each of 2 runs.
Files: `evidence/AT-30/output-1.txt`, `evidence/AT-30/output-2.txt`
Observation: In each file, `git diff --cached --name-only` prints `apps/site/src/lib/config.ts` before the timed commit, and `git show --stat` of the commit names the same file. Two real commits of a one-line comment in `apps/site/src/lib/config.ts` ran the hook `make check-fast STAGED=1`, which passed both times. The real times are 19.03 s and 17.13 s, with a load before of 7.56 and 3.92, on commits 89b90e06 and a8333ab7. The load of run 1 was above 4, because other sessions used the Mac; the commit of run 2 holds 2 comment lines of the same file.

## AT-31: The hook on a one-line pipeline change takes 30 s or less

App: root
Then: The hook takes 30 s or less, in each of 2 runs.
Files: `evidence/AT-31/output-1.txt`, `evidence/AT-31/output-2.txt`
Observation: In each file, `git diff --cached --name-only` prints `apps/pipeline/src/cornerstone/cli.py` before the timed commit, and `git show --stat` of the commit names the same file. Two real commits of a one-line comment in `apps/pipeline/src/cornerstone/cli.py` ran the hook `make check-fast STAGED=1`, which passed both times. The real times are 13.36 s and 13.57 s, with a load before of 3.94 and 8.38, on commits 4cd684bc and 7393a17a. The load of run 2 was above 4.

## AT-32: The hook on a .scratch-only change takes 30 s or less

App: root
Then: The hook takes 30 s or less, in each of 2 runs.
Files: `evidence/AT-32/output-1.txt`, `evidence/AT-32/output-2.txt`
Observation: In each file, `git diff --cached --name-only` prints `.scratch/fast-loop/MAP.md` before the timed commit, and `git show --stat` of the commit names the same file. Two real commits of one line in `.scratch/fast-loop/MAP.md` ran the hook `make check-fast STAGED=1`, which passed both times. The real times are 14.49 s and 15.51 s, with a load before of 7.67 and 7.30, on commits 5787a8e1 and 11f4f16c. The load of each run was above 4.

## AT-33: A third heavy run waits for a free slot

App: root
Then: The third run waits until a slot is free, then runs and passes.
Files: `evidence/AT-33/run1.txt`, `evidence/AT-33/run2.txt`, `evidence/AT-33/run3.txt`
Observation: Run 1 started at 00:23:14 and ended 00:23:27; run 2 started 00:23:14, waited 13.1 s, and ended 00:23:39; run 3 started 00:23:17, printed `waits for a free slot`, got a slot after 22.5 s, ran 432 tests `OK`, and ended 00:23:51 with exit 0. Run 2 waited too, so a heavy run outside these three held one slot; the files do not name it. The load was 4 or more, as `run1.txt` shows, so the Mac was not quiet.

## AT-34: The lock logs each wait

App: root
Then: The log has one line for the third run, with its wait time in seconds.
Files: `evidence/AT-34/output.txt`
Observation: `output.txt` shows two new lines in the wait log: `at33-run3 waited 22.5 s` and `at33-run2 waited 13.1 s`, each with the worktree path. The third run has one line with its wait time in seconds; run 2 also has a line, because it waited too.

## AT-35: An evidence run builds once per client and opens one browser

App: site
Then: The log shows one build for `cpc` and one start of each browser for all the shots.
Files: `evidence/AT-35/steps.json`, `evidence/AT-35/output.txt`, `evidence/AT-35/375-light.png`, `evidence/AT-35/375-dark.png`, `evidence/AT-35/1280-light.png`, `evidence/AT-35/1280-dark.png`
Observation: The log has one line `build cpc: 3.9 s`, one line `browser chromium: start`, and `AT-35 / cpc: 4 shots in 9.4 s`; the run exits 0 and writes the 4 shots. Chromium is the only browser that the log names.

## AT-36: A run stops what it started

App: root
Then: No process that the run started is alive, and its ports are free.
Files: `evidence/AT-36/load.txt`, `evidence/AT-36/before.txt`, `evidence/AT-36/during.txt`, `evidence/AT-36/after.txt`, `evidence/AT-36/run-pids-after.txt`, `evidence/AT-36/output.txt`
Observation: The smoke run of "Week report" passes and starts a site server, the API on ports 54295 and 54296, `make api-evidence`, `uvicorn`, Next.js workers, chromium, and webkit, as `during.txt` shows. After the run, `ps -p` finds none of the 22 pids of the run, `lsof` finds nothing on either port, and the run log ends with `cleanup: no process of the run is alive` and both ports free. The load average was 5.16 at the start, above 4, after a wait of about 10 minutes with no sample below 4 except one short dip.

## AT-37: A run never stops a process of another session

App: root
Then: The outside process is still alive after the run.
Files: `evidence/AT-37/load.txt`, `evidence/AT-37/outside-before.txt`, `evidence/AT-37/outside-after.txt`, `evidence/AT-37/before.txt`, `evidence/AT-37/during.txt`, `evidence/AT-37/after.txt`, `evidence/AT-37/run-pids-after.txt`, `evidence/AT-37/output.txt`
Observation: The outside process pid 86762, `python3 -m http.server 18937`, starts before the run and holds 127.0.0.1:18937; after the smoke run of "Week report" passes, it is still alive (elapsed 00:31) and still holds the port. The run stops its own 21 pids and frees its ports 54418 and 54419. The load average was 7.37 at the start, above 4.

## AT-38: A run removes the worktree that it made

App: root
Then: The worktree folder does not exist, and `git worktree list` does not name it.
Files: `evidence/AT-38/merge-before.txt`, `evidence/AT-38/merge-run.txt`, `evidence/AT-38/merge-after.txt`, `evidence/AT-38/merge_ticket.txt`, `evidence/AT-38/output.txt`, `evidence/AT-38/output-2.txt`, `evidence/AT-38/output-3.txt`
Observation: The worktree `fast-loop-fix-d` is a fix worktree of the build, not a ticket worktree; `merge_ticket.py` removes both kinds with the same merge rule. `merge-before.txt` shows it in `git worktree list` with its folder, `node_modules`, `apps/site/node_modules`, and `apps/site/.next`; `merge-run.txt` shows `python3 scripts/merge_ticket.py fast-loop-fix-d` fast-forward `fast-loop`, run check-fast, and print `Merged fast-loop-fix-d into fast-loop.`; `merge-after.txt` shows that `git worktree list` does not name it and `ls -d` of the folder gives "No such file or directory". The files of the first recording stay: `output.txt`, `output-2.txt`, and `output-3.txt` show the worktree `fast-loop-ev-38`, with no `.next`, removed by `worktree.py --remove`, not by a merge, and `merge_ticket.txt` quotes the remove lines of `scripts/merge_ticket.py`.

## AT-39: An agent worktree checks out only its own evidence

App: root
Then: It has no file under the evidence folder of another feature, and its `.scratch` is at least 900 MB smaller than in the main checkout.
Files: `evidence/AT-39/output-2.txt`, `evidence/AT-39/output-3.txt`, `evidence/AT-39/output.txt`
Observation: `output.txt` shows the worktree `fast-loop-flags`, made by `worktree.py ... --detach` as the evidence-flags step makes it, with the sparse patterns that drop `/.scratch/*/evidence/` except `/.scratch/fast-loop/evidence/`. `output-2.txt` shows 0 evidence files of other features and `du -sh .scratch` of 272M; `output-3.txt` shows 7845 evidence files in the main checkout and 1.5G, so the worktree is about 1.2 GB smaller. The worktree name does not start with `fast-loop-ev-`, because only the names `<slug>-NN`, `-fix-x`, or `-flags` map to the feature.

## AT-40: The evidence runner works in a sparse worktree

App: site
Then: The run writes its shots under `.scratch/fast-loop/evidence/`.
Files: `evidence/AT-40/worktree.txt`, `evidence/AT-40/steps.json`, `evidence/AT-40/output.txt`, `evidence/AT-40/new-files.txt`, `evidence/AT-40/1280-light.png`
Observation: `worktree.txt` shows that `worktree.py` makes `fast-loop-fix-z` at e450b9e0 as a sparse worktree that keeps only `/.scratch/fast-loop/evidence/`, with 0 evidence files and a 272M `.scratch`. In it, the evidence run of AT-40 exits 0 with `AT-40 / cpc: 1 shot`, and `find -newer` lists one new file, `.scratch/fast-loop/evidence/AT-40/1280-light.png`; the agent copied that shot into the Spec worktree.

## AT-41: The glossary has the three terms, each with one meaning

App: root
Then: Diff run, Full run, and Select rule each have one entry, and the skills and AGENTS.md files use each term with that meaning only.
Files: `evidence/AT-41/output-2.txt`, `evidence/AT-41/output-3.txt`, `evidence/AT-41/output-4.txt`, `evidence/AT-41/output-D.txt`, `evidence/AT-41/output-F.txt`, `evidence/AT-41/output-S.txt`, `evidence/AT-41/output.txt`
Observation: `output.txt` shows one entry each for **Diff run**, **Full run**, and **Select rule** in the Workflow section of `GLOSSARY.md`. `output-2.txt` and `output-3.txt` show the uses of diff run and full run in the skills and `apps/site/AGENTS.md`, each as a run of `Check`. `output-4.txt` shows no use of select rule in the skills or the AGENTS.md files.

## AT-42: The evidence checks and the select rule agree on GLOSSARY.md

App: root
Then: Both say that the path holds only records.
Files: `evidence/AT-42/output-2.txt`, `evidence/AT-42/output.txt`
Observation: `output.txt` shows the select rule print `records only` and no group or test for `GLOSSARY.md`. `output-2.txt` shows `scripts/scope.py` print `records only` and `selects: none` on a throwaway commit that changes only `GLOSSARY.md`.

## AT-43: An ADR records the diff run and the full run

App: root
Then: One new ADR says that a PR gets a diff run and that the full run on `main` gates the deploy, with the reasons.
Files: `evidence/AT-43/output.txt`
Observation: `output.txt` shows `docs/adr/0041-a-pr-gets-a-diff-run-and-the-full-run-gates-the-deploy.md`. Its rules say that a PR gets a diff run and that a red full run on main blocks the deploy, and its section Why gives the reasons.

## AT-44: No retry is added

App: root
Then: It passes.
Files: `evidence/AT-44/output.txt`
Observation: `output.txt` shows `python3 scripts/retry_rule.py` print nothing and exit 0.

## AT-45: No paid or self-hosted runner and no Land

App: root
Then: Each `runs-on` names a GitHub-hosted free runner, and no line names Land.
Files: `evidence/AT-45/output.txt`
Observation: `output.txt` shows 20 `runs-on` lines, each `ubuntu-latest`, and no line that names Land.

## AT-46: No nightly test run, no automatic revert, and no hard block

App: root
Then: No `schedule` trigger runs tests, no workflow reverts a commit, and no PR job fails on a red `main`.
Files: `evidence/AT-46/output-2.txt`, `evidence/AT-46/output-3.txt`, `evidence/AT-46/output.txt`
Observation: `output.txt` quotes each `on:` block; only `refresh.yml` has a `schedule`. `output-3.txt` shows that its one job calls the refresh route with curl and runs no test. `output-2.txt` shows no `revert` line. The `on:` blocks hold no job that reads main; for that, see the gate job in AT-22.

## AT-47: The evidence runs do not move to GitHub and the history stays

App: root
Then: No workflow runs a site evidence run, and `git merge-base --is-ancestor 7c0c71ae fast-loop` exits 0.
Files: `evidence/AT-47/output-2.txt`, `evidence/AT-47/output.txt`
Observation: `output.txt` shows that `.github/workflows/` names `evidence` only in sparse patterns, a comment, and the `verdict.yml` read of `EVIDENCE.md`, and the grep for the evidence command finds nothing. `output-2.txt` shows `git merge-base --is-ancestor 7c0c71ae fast-loop` exit 0.
