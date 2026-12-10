# Fast loop: free CI as fast as it can be, and less load on the Mac

Status: ready-for-agent
Date: 2026-11-29
Apps: both. The site gets a select rule for its unit tests and browser tests, a lighter evidence run, and a lighter smoke run. The pipeline and the api get a select rule for their pytest members and the api tests in 2 shards. The root gets the select rule, the lock, the sparse checkout, and the changes to the `Check` and deploy workflows and to the `4ag` skills.
Spec branch: `fast-loop`.
Source: the map `.scratch/fast-loop/MAP.md` and decision tickets 01 to 10. The sessions of 2026-11-28 and 2026-11-29. ADRs 0019, 0026, 0033, 0037 (each PR of code carries a smoke run, a rerun, and a rebuild), and 0038 (the site checks run on Bun).
Tickets: 01 to 15, in `issues/`.

## Problem Statement

Brian: "it takes way too long to push a bug fix or a new feature." A one-line fix waits about 7 to 10 min for a green `Check` on its PR. After the merge, it waits about 10 to 12 min more to go live. A PR with only `.scratch` or `docs` files, such as a ticket close, waits the same 7 to 10 min.

The Mac pays too. Each commit runs the hook. A one-line site change, or a one-line note in a ticket, runs all 2060 site tests in about 68 s. A change of `GLOSSARY.md` runs every member, in about 93 s. Parallel agents stack these runs, and 3 or more parallel checks make tests fail their 5 s timeouts. Each new worktree also checks out 1.3 GB of `.scratch`, and most of it is evidence PNG files of other features.

Every PR runs every test now. No job has a path condition, and the checkout of each job takes 51 to 89 s because of the evidence files. One `Check` run starts 15 jobs, and the free limit is 20, so two runs at the same time queue jobs for up to 179 s.

## Solution

A PR gets a diff run. The select rule maps the changed paths of the PR to the tests that must run, and the diff run runs only those tests. A PR of code then turns green in 180 s or less. A PR with only records turns green in 30 s or less.

Each push to `main` gets a full run of every test, except a weekly publish. A red full run blocks the deploy, so the live site stays on the last good version. The deploy build runs beside the full run, so a merge goes live in 5 min or less. A weekly publish gets a select-rule run, so a new week goes live in a few minutes.

The same select rule runs in the commit hook and in the agent runs. A one-app commit then takes 30 s or less in the hook. A lock with 2 slots caps the heavy runs on the Mac, and each run cleans up all that it started. Each CI job and each agent worktree uses a sparse checkout that drops the evidence files of other features.

The ceilings below must each pass. The stretch goal is the lowest time that the free limits allow, and the evidence records the time that each ticket reaches.

| Clock | Now | Ceiling |
|---|---|---|
| `Check` on a PR of code, median of 3 runs | about 400 to 577 s | 180 s |
| `Check` on a PR with only `.scratch` or `docs` files | about 400 s | 30 s |
| Merge to live: the full run on `main` plus the deploy | 9.8 to 11.6 min | 5 min |
| The commit hook on a one-app change | 68 s for the site, 11 s for the pipeline | 30 s |
| Peak CPU and swap of the heavy runs at the same time | not capped | 2 heavy runs at most |

## User Stories

1. As Brian, I want a PR of a one-line site fix to turn green in 180 s or less, so that I can merge a bug fix quickly.
2. As Brian, I want a PR of a one-line pipeline fix to turn green in 180 s or less, so that a pipeline fix is as fast as a site fix.
3. As Brian, I want a PR with only `.scratch` or `docs` files to turn green in 30 s or less, so that a ticket close does not wait on tests that it cannot break.
4. As Brian, I want a merge to go live in 5 min or less, so that a fix reaches the managers on the same visit.
5. As Brian, I want the full run on `main` to run every test, so that a break that the diff run missed cannot deploy.
6. As Brian, I want a red full run to block the deploy, so that the live site stays on the last good version.
7. As Brian, I want the deploy to stay automatic after a green full run, so that no fix needs a manual step to go live.
8. As Brian, I want the weekly publish to get a select-rule run, so that a new week goes live in a few minutes and still passes its page tests.
9. As Brian, I want a PR to merge while `main` is red, so that a flaky full run does not block all work.
10. As an agent, I want each `4ag` skill to check the last full run on `main` at its start, so that I do not build on a broken `main`.
11. As an agent, I want a red `main` to stop the skill and offer a `4ag:quick` Bug run with the job log, so that the fix starts from the real failure.
12. As Brian, I want an email from GitHub about a failed full run, so that I know without an agent run.
13. As an agent, I want the select rule to give the same answer in the hook, in my runs, and in CI, so that a green local run predicts a green diff run.
14. As an agent, I want a change of a shared file, such as a lock file, a workflow, `packages/design`, or a test helper, to force the full set, so that the select rule fails safe.
15. As an agent, I want a change of a test helper such as `apps/pipeline/tests/fakes.py` to select each test that imports it, so that the member graph has no miss.
16. As an agent, I want each site test that reads files with `fs` to be selected when those files change, so that Bun `--changed` does not miss it.
17. As an agent, I want a `.scratch` change to run only the tracker rule and README rule tests, so that a ticket note costs seconds, not a minute.
18. As an agent, I want a `GLOSSARY.md` change to run no member tests, so that a glossary edit costs seconds.
19. As an agent, I want the tracker rule test to run on each `.scratch` change in CI, so that a records-only PR cannot break the tracker.
20. As Brian, I want a rule test to guard the select rule, so that a new test file or a new data path cannot fall out of the map without a red test.
21. As Brian, I want the gate job `check` to pass when the select rule skips a job, so that a skipped job does not block a merge.
22. As Brian, I want the gate job to fail when a selected job fails or is cancelled, so that a skip never hides a failure.
23. As Brian, I want each CI job to check out no evidence file, so that the checkout of each job takes about 45 s less.
24. As an agent, I want my worktree to check out only the evidence of my own feature, so that a new worktree is about 1 GB smaller.
25. As an agent, I want the evidence runner to still find the evidence of my feature in a sparse worktree, so that my evidence run works as before.
26. As Brian, I want the api tests in 2 shards, so that the api job is not the critical path of the full run.
27. As Brian, I want the slow test of about 100 s at the end of `pipeline-parallel (1)` found and made fast, so that no shard waits on one test.
28. As Brian, I want the browser shards split by time, so that the slowest shard is near the mean.
29. As Brian, I want the 3 slow `rules` browser tests made fast, so that shards 2 and 7 do not wait on them.
30. As Brian, I want the 6 Next builds in each browser shard made cheaper, so that each shard spends less of its time on builds.
31. As Brian, I want one `Check` run to start fewer jobs on a diff run, so that two runs at the same time do not queue on the limit of 20 jobs.
32. As Brian, I want the deploy to skip its second full checkout, so that the deploy takes less time.
33. As Brian, I want the deploy build to run beside the full run, so that only the upload waits for green.
34. As Brian, I want the commit hook on a one-app change to take 30 s or less, so that a commit does not cost a minute.
35. As Brian, I want the hook to select tests with the same rule as CI, so that the hook catches what the diff run would catch.
36. As Brian, I want at most 2 heavy runs on the Mac at the same time, so that tests stop failing their timeouts under load.
37. As an agent, I want the lock to make my run wait for a free slot, not fail, so that my work goes on.
38. As Brian, I want the lock to log each wait time, so that I can see if 2 slots are too few and raise the cap.
39. As an agent, I want each evidence run to build once per client and keep one browser open for all its shots, so that it uses less CPU.
40. As an agent, I want each run to stop each dev server, browser, and background process that it started, so that no process stays on the Mac after the run.
41. As an agent, I want each run to never stop a process that it did not start, so that I do not break the work of another session.
42. As an agent, I want each worktree that I made to be removed at the end of the run, with its `node_modules` and `.next`, so that the disk and the swap stay free.
43. As Brian, I want the evidence of each ceiling to show the median of 3 CI runs, so that one fast run does not prove a ceiling.
44. As Brian, I want the evidence to record the time that each ticket reaches, so that I can see how far below each ceiling we got.
45. As Brian, I want no paid runner and no paid service, so that this personal project costs nothing more.
46. As a later agent, I want the glossary terms Diff run, Full run, and Select rule to have one meaning each, so that the skills and the docs agree.
47. As a later agent, I want the two rules that disagree on `GLOSSARY.md` to become one rule, so that the scope of the evidence checks and the select rule agree.
48. As Brian, I want a flaky test that this work finds to get a fix of its cause or a delete with the reason, so that no retry hides it.

## Implementation Decisions

**The select rule (ticket 03).**

- One select rule maps a set of changed paths to the test groups that must run. The hook, `make check-fast`, the agent runs, and the diff run in CI all call it.
- The rule starts from the member map that exists now, which maps paths to the members of the uv workspace and the pnpm workspace.
- Inside the site, the rule uses Bun `--changed` against a base, so the hook sets a base too. The base is the commit index for the hook, the merge base with `main` for an agent run, and the base of the PR in CI.
- A list of paths forces the full set. It holds at least the lock files, the workflow files, the `Makefile`, the Bun config and preload, `packages/design`, and the test helpers that tests import through `sys.path`.
- A map of path globs to test groups covers what Bun `--changed` cannot see: the 36 site test files that read files with `fs`, the fixtures, the client TOML files, and the CSS files. The browser half of the site is selected by path globs, not by Playwright `--only-changed`.
- A `.scratch` change selects only the tests that read `.scratch`, such as the tracker rule and README rule tests. A `GLOSSARY.md` change selects no member test. The two rules that disagree on `GLOSSARY.md` become one rule.
- A change of client data under `clients/` selects the tests that read client data, plus the site build. The weekly publish uses this.
- A rule test guards the map. It fails when a test file reads a path that no glob selects.

**The diff run and the full run (tickets 01 and 06).**

- A first job of `Check` runs the select rule and writes the selected groups. Each later job runs only when the rule selects it.
- On a push to `main`, the first job selects every group, except on a weekly publish, which gets the select-rule run.
- The gate job `check` passes when each job passed or was skipped by the rule. It fails when a selected job failed or was cancelled.
- The deploy stays on the `workflow_run` event of `Check`, so a red full run blocks it. The build of the deploy runs beside the full run, and only the upload waits for green.
- A red full run is a soft block. A PR can still merge, and the deploy waits until `main` is green. Then one deploy ships every merge since the last green run.
- Each `4ag` skill checks the last full run on `main` at its start, next to the merge sweep. On red, it stops and offers a `4ag:quick` Bug run with the job log. CI never calls `td`.

**The CI levers (ticket 04).**

- Each job uses a sparse checkout in non-cone mode with the patterns `/*` and `!/.scratch/*/evidence/`. The checkout then fetches with `blob:none` by itself.
- The api tests run in 2 shards, as the pipeline tests do.
- The test of about 100 s at the end of `pipeline-parallel (1)`, new since ee468cd8, is found with `--durations` and made fast.
- The browser shards split by time from a timings file, with the method that site-unit already uses.
- The 3 slow `rules` browser tests are made fast.
- The Next builds in each browser shard get cheaper. The candidates are a build cache keyed on the source and a skip of the repeat TypeScript pass. Each candidate must show its saving in evidence before it stays.
- The deploy drops its second full checkout.

**The evidence files (ticket 05).** The evidence files stay on `main`, so the record rule does not change. Each CI job and each agent worktree uses a sparse checkout. An agent worktree keeps the evidence of its own feature only. No history rewrite.

**The Mac (tickets 07 and 08).**

- One lock with 2 slots caps every heavy run: the hook, `make check-fast`, an evidence run, and a smoke run. The next run waits for a free slot. The lock logs each wait time.
- The lock caps heavy runs, not agents. No cap on parallel agents is set.
- Each evidence run builds once per client and keeps one browser open for all its shots. It stops every server that it started.
- At the end of each run, an agent stops each dev server, browser, and background process that it started, and removes each worktree that it made. It never stops a process that it did not start.
- The evidence runs and the smoke runs stay on the Mac. They do not move to a GitHub job.

**The records.**

- `GLOSSARY.md` holds Diff run, Full run, and Select rule. It is already updated on the Spec branch.
- An ADR records the diff run on each PR and the full run that gates the deploy, because it changes what a green PR proves.
- The `4ag` skills and the AGENTS.md files name the select rule, the lock, and the cleanup. The words of "the check passes" in the flow stay true for the diff run.

## Testing Decisions

A good test checks the behavior that a reader sees: which tests a set of changed paths selects, which jobs a PR runs, how long a run takes, and what the Mac does under load. It does not check how the select rule is built inside.

The seams:

1. **The select rule as a function.** Input: a list of changed paths. Output: the selected test groups. This is the one main seam. The root script tests already test `scope.py` and `parallel.py` this way, and the new tests follow them. Cases: a site file, a pipeline file, a test helper, a lock file, a workflow file, a `.scratch` file, `GLOSSARY.md`, a client data file, and a file that an `fs` test reads.
2. **The rule test over the real tree.** It walks the real test files and fails when one reads a path that no glob selects. The tracker rule tests are the prior art for a test over the real tree.
3. **Real CI runs.** The evidence of each ceiling is the median of 3 real `Check` runs, from `gh api` job times. A diff run of a PR of code, a PR with only records, and a full run on `main` each need their own runs. The research of ticket 04 is the prior art for the method.
4. **A real deploy.** The evidence of the merge-to-live ceiling is the time from the merge commit to the end of the deploy, on a real merge. No unmerged branch deploys to Fly for an acceptance test.
5. **A real commit on the Mac.** The evidence of the hook ceiling is a real commit with `make check-fast STAGED=1`, timed on a quiet Mac. Ticket 02 holds the commands and the baselines. A hook change is proven by a real commit, not by `make -n`.
6. **The lock under load.** Start 3 heavy runs at the same time. The evidence shows that the third run waits, and that the log holds its wait time.

Brian checks these seams with the spec.

## Out of Scope

- Paid larger runners. Brian chose free only.
- A self-hosted runner. The Mac has too few cores, and it would add load to the Mac.
- A move of tests to a nightly run. The full run on each push to `main` gates the deploy instead.
- A move of the evidence runs to a GitHub job. Each round would be slower, and its jobs would slow `Check`.
- A rewrite of the history to remove the old evidence files. It needs a force push to `main`.
- Land. Its merge flow breaks ADR 0019, its runners cost money, and Brian chose not to use its free Action for now.
- A cap on the number of parallel agents.
- An automatic revert of a red `main`, and a hard block of each PR while `main` is red.

## Further Notes

- The full run has a floor of about 250 s on a normal runner and about 330 s on a slow one. 2 of 7 browser shards land on a slow runner in each run, about 1.5 times slower.
- A site diff run meets 180 s only if each browser shard keeps about 95 s of tests or less. A browser job has about 85 s of fixed cost.
- `rerun.yml` and `rebuild.yml` also run on a PR to `main` (ADR 0037). A ticket must check whether they set the time until a PR can merge, and bring them under the select rule if they do.
- A `.scratch`-only PR may run 0 site tests in CI now, so the tracker rule test may not run. One real CI log must confirm this before a ticket relies on it.
- The Bun facts of ticket 03 come from a probe, not from the Bun source. A ticket that relies on a detail, such as a `require` or a `.css` import, reads the source first.
- After the sparse checkout, 158 MB of other `.scratch` PNG files stay in the checkout. A later spec can drop them too.
- 10 of the last 40 runs of `Check` on `main` were red. Nobody read their logs, so the share of flaky tests is not known. Each flaky test that this work finds gets a fix of its cause or a delete with the reason.
- Run the CI dispatches of the evidence one at a time, because two runs at the same time pass the limit of 20 jobs.
