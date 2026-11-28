# Why CI takes about 6 minutes, and what we can do

Written 2026-11-21 from the handoff `.handoff/2026-11-21-ci-time-research.md`. This is research only. CI has no change.

## Sample

10 green `Check` runs after #89: 44921047505, 44931349199, 44932931157, 44935717472, 44936270941, 44936591891,
44938498978, 44940549142, 44941433490, 44942514920. Wall time 325 to 392 s. Step times come from
`gh api .../actions/runs/<id>/jobs`. Phase times inside a step come from the raw job logs.

## The critical path

The slowest `site-browser` shard ends last in 9 of 10 runs. The `api` job ends last in 1 run (44936591891 is close).
One shard, run 44942514920 shard 2, 367 s in total:

| Phase | Time | Source |
|---|---|---|
| Checkout | 41 s | the `git fetch --depth=1` ran 19:44:13.5 to 19:44:49.6 in the api log of the same run |
| pnpm, Node, install, caches | about 18 s | step times |
| apt packages and browsers | 19 s | step time, cache hits |
| `rules` pass | 50 s | 8 tests, the slowest takes 47 s |
| 5 Next builds | 59 s | `> next build` to the next `Running N tests` |
| Other Playwright passes | about 175 s | 8 passes |

Queue time is 2 to 3 s per job. The one exception is run 44936591891: 4 shards waited 49 to 63 s, because PR run
44936270941 ran at the same time. One run starts 15 jobs, and two runs pass the limit of 20.

## Findings

1. **Checkout costs 39 to 53 s in every job.** The tracked tree is 1.2 GB. `.scratch` holds 961 MB of it, and 847 MB of
   that is 4112 evidence PNG files. The checkout is already depth 1, so the size of the tree, not the history, sets the time.
2. **Each of the 7 shards repeats 5 Next builds, 40 to 62 s per shard.** It builds cpc twice, norcal twice, and the
   midseason fixture once. Each build prints `No build cache found`. One run does 35 Next builds.
3. **The `rules` pass is slow on shards 2 and 7 only, about 50 s against 15 to 26 s.** The split is fixed, so the same
   tests land there each run. The three slow tests:
   - `evidence-rules.spec.ts:387`, two clients, 47.1 s.
   - `evidence-rules.spec.ts:266`, each verb, 46.2 s.
   - `smoke-rules.spec.ts:134`, a click on a missing element, 27.3 s. It waits out a 10 s timeout twice.
4. **#88 is the cause of the drift.** `trade-block.spec.ts` added 82 browser tests, 809 to 891. The `grade-bar` pass grew
   from 6 to 12 tests per shard, and it runs once per client. The mean browser step grew from 197 s (run 44932931157) to
   237 s (run 44942514920).
5. **The shards split by count, not by time.** In one run the browser step spans 211 to 288 s. The mean is 237 s, so a
   split by time could save about 40 s on the slowest shard. site-unit already splits by time with `bun-test-timings.json`.
6. **The api job is CPU bound, with no single slow test.** 668 tests take 262 s on 4 vCPU. Locally, 4 workers take 108 s
   wall and 382 s of CPU. The slowest test takes 7.6 s. `test_api.py` takes 177 s of CPU and `test_trade_topics.py` 103 s.
   After a fix of the browser path, the api job is the critical path at 250 to 366 s.
7. **Every PR runs every job.** No job has a path condition. `scripts/scope.py` scopes the evidence checks, not CI jobs. A
   PR of only `.scratch` or `docs` files, such as a ticket close, still runs about 6 min. Only site-unit narrows its tests
   to the diff, with `BUN_TEST_BASE`.
8. **The caches hit.** The browser restore takes 4 s, and the apt step takes 18 to 23 s. uv installs 51 packages in 133 ms.
   pnpm install takes 1.8 s. No cache fix is needed, except the Next build cache.

## Options, ranked by the saving on the critical path

All options are free. None needs a paid runner.

| # | Option | Saving | Work | Risk |
|---|---|---|---|---|
| A | Keep the evidence PNG files out of the checkout | 30 to 35 s on each job | small | See note A |
| B | Speed up the 3 slow `rules` tests | about 25 to 30 s on shards 2 and 7 | small | low |
| C | Split the browser shards by time, with a timings file | about 40 s on the slowest shard | medium | timings go stale; the site-unit method exists |
| D | Skip the heavy jobs on a records-only PR | the full 6 min on those PRs, 0 s on a code PR | small | the gate job must pass on a skip |
| E | Shard the api tests in 2 jobs, as pipeline does | about 100 s off the api job | small | needed only after A to C |
| F | Profile the per-test CPU of `test_api.py` | unknown, maybe large | medium | a diagnosis first |

**Note A.** Some tests read `.scratch`: `tracker-rule.test.ts`, `readme-rule.test.ts`, `test_rule_tracker.py`, and the
evidence specs. So a checkout cannot drop all of `.scratch`. Two ways:

1. `actions/checkout` with `filter: blob:none` and a non-cone sparse pattern that drops `/.scratch/*/evidence/`. CI then
   fetches no evidence blob. A build ticket must check that no test reads a file under `evidence/`.
2. Delete the evidence files from `main` when a spec closes, and keep them in the PR history. This changes the record
   rule, so it is Brian's decision.

**Rejected for wall time: one build job that feeds the shards an artifact.** The build job needs its own checkout and setup,
about 60 s, plus about 60 s of builds. The shards would then start about 120 s later and save only about 55 s. It saves
CPU, not wall time. A Next build cache, keyed on the source, is a smaller safe step. It saves part of each build.

## Estimate

A + B + C together put the slowest browser shard near 250 s. The api job, at 250 to 366 s, then sets the wall time. Add
E or F to get the run near 4 min. D makes a records-only PR almost instant.

## Recommendation

Do A, B, and D first, as one `4ag:quick` run. Each is small and free, and each has its own Test. Then measure. Then decide
on C and E with the new numbers.
