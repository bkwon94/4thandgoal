# Why CI takes about 6 minutes, and what we can do

## Measured again on 2026-11-28

This section holds the new numbers. The old text of 2026-11-21 is below it and has no change. CI has no change.

### Sample and method

- 10 green `Check` runs on `main`, newest first: 45680553344, 45680187858, 45675912936, 45526160369, 45518783904,
  45505803224, 45469155778, 45272553615, 44942514920, 44938498978. Wall time 346 to 576 s. Source:
  `gh api repos/bkwon94/4thandgoal/actions/workflows/check.yml/runs?branch=main&status=success`.
- 5 green `Deploy sites` runs: 45682184112, 45681501052, 45677178496, 45527002735, 45519634866.
- 5 green `Deploy API` runs: 45815125157 (a dispatch), 45682184084, 45681501158, 45677178686, 45527003652. Three of
  them deployed nothing, because the path gate found no API change.
- Step times come from `gh api .../actions/runs/<id>/jobs`. Phase times inside a step come from the raw job logs, from
  `gh api .../actions/jobs/<id>/logs`. I read the raw logs of every job of runs 45680187858, 45675912936, and 45526160369.
- Tree sizes come from `git ls-tree -r -l <commit>`. Packed sizes come from `git cat-file --batch-check='%(objectsize:disk)'`.

### The critical path now

| Run | Commit | Wall | Slowest browser shard | api | pipeline-parallel (1) |
|---|---|---|---|---|---|
| 45680553344 | 7c0c71ae | 576 s | 571 s, shard 2, after a queue | 280 s | 453 s |
| 45680187858 | ee468cd8 | 473 s | 459 s, shard 2 | 370 s | **467 s** |
| 45675912936 | 3be8b9fa | 436 s | 429 s, shard 2 | 369 s | 358 s |
| 45526160369 | 3c3c63f4 | 398 s | 391 s, shard 5 | 335 s | 286 s |
| 45518783904 | 85fc9b0a | 384 s | 379 s, shard 2 | 331 s | 278 s |

Each time is the end of the job, from the start of the run. A browser shard ends last in 9 of 10 runs, and shard 2 is the
slowest shard in 6 of 10. `pipeline-parallel (1)` ends last in run 45680187858.

The wall time grew from about 380 s to 436 to 576 s at #98 (117118f3) and after it. #98 added three costs:

1. 295 MB of evidence files. The checkout of every job grew by about 15 s.
2. Slower Python tests. The `pipeline-parallel` test step grew from 219 to 221 s (run 45526160369) to 283 to 286 s (run
   45675912936). The `packages/sim` tests grew from "78 passed in 11.40s" to "113 passed in 39.52s".
3. 18 more pipeline tests, 884 to 902 per shard.

### A: the checkout

The tree of 7c0c71ae is 1712 MB in 11,701 files. The tree of 3c3c63f4, before #98, is 1386 MB.

| Part of the tree at 7c0c71ae | Files | Packed size |
|---|---|---|
| `.scratch/*/evidence/` | 7,351 | 1040 MB |
| Other `.scratch` PNG files, in `.scratch/*/screenshots/` and `.scratch/bugs/*/smoke/` | 413 | 158 MB |
| `clients/*/data/` | 303 | 31 MB |
| The rest | 3,634 | 26 MB |

The time of the checkout step, from the raw logs. The fetch phase runs from "Fetching the repository" to "Determining the
checkout info". The file phase runs from "Checking out the ref" to "Updating files: 100%".

| Run | Fetch phase, all 14 jobs | File phase |
|---|---|---|
| 45680187858 | 54.6 to 88.7 s, most near 58 s | 4.6 to 7.8 s |
| 45675912936 | 51.2 to 84.8 s, most near 58 s | 4.9 to 7.6 s |
| 45526160369, before #98 | 38.2 to 63.2 s, most near 45 s | 3.6 to 6.2 s |

- The fetch is `git fetch --depth=1` (log line 101 of the api job of run 45680187858). History is not the cost. The
  bytes of the tree are the cost, at about 22 MB/s (1256 MB packed in about 58 s).
- Some jobs of one run take 75 to 89 s, and others take 55 to 60 s. All fetch the same bytes, so the runner or the
  network sets this spread.
- The check step "Check out the repository" takes 61 to 100 s in the 3 newest runs, and 35 to 71 s before #98.

What `actions/checkout@v7` does (release v7.0.1, 2026-07-20):

- `action.yml` lines 60 to 73: `filter` "Partially clone against a given filter. Overrides sparse-checkout if set."
  `sparse-checkout` takes patterns, one per line. `sparse-checkout-cone-mode` has the default `true`.
- `src/git-source-provider.ts` lines 182 to 185: with `sparse-checkout` and no `filter`, the fetch uses
  `filter: 'blob:none'` itself. So decision 05 needs no `filter` line.
- `src/git-source-provider.ts` lines 260 to 264 and `src/git-command-manager.ts` line 206: with cone mode `false`, the
  action appends the patterns to `info/sparse-checkout`. A pattern that starts with `!` is valid only in non-cone mode.
- So the input of decision 05 is `sparse-checkout-cone-mode: false` with the two lines `/*` and
  `!/.scratch/*/evidence/`.

The saving, from the packed sizes and the measured rate:

| Pattern | Packed bytes left | Fetch phase | Checkout step | Saving per job |
|---|---|---|---|---|
| None, now | 1256 MB | about 58 s | 61 to 100 s | 0 |
| Decision 05: drop `/.scratch/*/evidence/` | 216 MB | about 10 s | about 15 to 20 s | about 45 s, up to 80 s on a slow job |
| Also drop each `.scratch` PNG file | 57 MB | about 3 s | about 8 to 12 s | about 52 s |

The 158 MB of other `.scratch` PNG files are 73 % of what decision 05 leaves. The estimate is not a measurement. A blob:none
fetch adds one more round trip, when the checkout fetches the blobs of the sparse tree. The build ticket must time it.

### B: the 3 slow `rules` tests

The `rules` pass is the first Playwright pass of each browser shard. Times from the raw logs of 3 runs:

| Test | Shard | Time |
|---|---|---|
| `evidence-rules.spec.ts:387`, two clients | 2 | 46.2 to 47.2 s |
| `evidence-rules.spec.ts:266`, each verb | 7 | 46.3 to 47.1 s |
| `smoke-rules.spec.ts:143`, a click on a missing element. The old note named line 134. | 7 | 25.8 to 28.4 s |
| `evidence-rules.spec.ts:425` | 3 | 23.2 to 23.4 s |
| `smoke-rules.spec.ts:211` | 5 | 22.1 s, one run |

- The `rules` pass takes 49.2 to 51.2 s on shards 2 and 7, and 14.7 to 27.5 s on the other shards.
- The test at line 266 sets `test.setTimeout(120_000)`. Its comment says it takes 14 shots, each with a 1200 ms settle.
- The test at line 387 sets the same timeout. Its comment says it takes 24 shots.
- The test at line 143 waits for a 10 s timeout at each of 2 sizes. Its regex expects "Timeout 10000ms".
- Saving: about 25 s on shard 2 and shard 7, if each 47 s test drops to about 20 s. Shard 2 is the slowest shard in 6
  of 10 runs, so this lands on the critical path often.
- After C, the 47 s test is the floor of its shard for this pass. A split by time cannot split one test.

### C: a split of the browser shards by time

The browser step per shard in 3 runs, and the sum of the 6 build phases inside it:

| Run | Browser step, shards 1 to 7 | Build phases, shards 1 to 7 |
|---|---|---|
| 45680187858 | 210, 306, 198, 214, 216, 182, 290 s | 60, 75, 52, 49, 50, 49, 74 s |
| 45675912936 | 193, 242, 194, 307, 298, 195, 229 s | 49, 49, 49, 81, 81, 54, 53 s |
| 45526160369 | 205, 240, 194, 196, 290, 254, 221 s | 58, 48, 49, 47, 74, 69, 49 s |

- **A slow runner is the largest term.** In each run, 2 of 7 shards do every phase about 1.5 times slower. In run
  45675912936, shards 4 and 5 take 81 s for the builds against 49 s. They take 60 to 66 s for the 44-test pass against
  31 to 36 s. Their tests are not heavier.
- The test time of a shard is the browser step minus its builds. On the normal runners of run 45675912936 it is 141 to
  193 s, with a mean near 160 s. Shard 2 holds the most, 193 s, because of the 47 s `rules` test.
- So a split by time saves about 30 to 35 s on a normal runner. It does not help a shard on a slow runner, which adds
  60 to 100 s.
- More, smaller shards cut the cost of a slow runner. Each shard adds about 85 s of fixed cost after A: checkout, setup,
  browsers, and builds. See the free limit below.
- `site-unit` already splits by time with `apps/site/bun-test-timings.json`.

### E: the api tests in 2 shards, and `pipeline-parallel (1)` at 355 s

The api job:

- "697 passed in 280.42s" (run 45680187858) and "697 passed in 285.58s" (run 45675912936), with 4 workers.
- The api job ends at 251 to 370 s, and never last in the 10 runs. After A, B, and C, it is near the browser path.
- Two shards, with the method of `apps/pipeline/tests/shard.py`, give about 145 s of tests per shard. With the
  checkout of A, the job takes about 170 s. That saves about 120 to 130 s off the api job.

`pipeline-parallel`:

- Shard 1 took "902 passed in 350.14s" in run 45680187858. The same shard took "902 passed in 276.82s" in run
  45675912936. Shard 2 took 282.98 to 294.52 s.
- The raw logs show the cause. In run 45680187858 the shard reached 95 % at 19:02:15.6 and 100 % at 19:04:05.6, so the
  last 5 % took 110 s. Run 45680553344 shows the same: 95 % at 19:04:19.6, 100 % at 19:06:09.2. In run 45675912936 the
  last 5 % took 11.6 s.
- So one test, or a few, of about 100 s each runs at the end of shard 1 since commit ee468cd8.
- ee468cd8 is a weekly publish commit. Outside the evidence, it changes 4 files. One is
  `clients/cpc/published/2026/week-11/sim.json`, and its `records` lists gained a fourth value.
- Tests that read published sim data: `test_sim.py`, `test_topics.py`, `test_midseason*.py`, `test_pipeline.py`,
  and `test_measures.py` in `apps/pipeline/tests`. This is a lead, not a proven cause.
- The logs run `pytest -q` with no `--durations`, so no log names the slow test. One CI run with `--durations=20`
  names it. That needs no local run.
- Shard 1 also runs `ruff` and `pyright`, about 9.5 s (18:58:02.8 to 18:58:12.2), and pytest start takes about 10 s.
- With 2 shards and the tail, the floor of `pipeline-parallel` is about 280 s. A third shard gives about 190 s, but a
  100 s test sets a floor on its shard.

### F: a CPU profile of `test_api.py`

- `apps/api/tests/test_api.py` has 2992 lines and 171 tests. The old note gives it 177 s of CPU.
- The fixture `repo` at line 82 has function scope. It builds a repo with the week 6 history in `tmp_path` for each test.
  The fixtures `sources` (line 118) and `settings` (line 134) also have function scope. This is a suspect, not a cause.
- A profile needs one process, so it must turn off xdist: `-p no:xdist`.
- The first step needs no new package: `pytest -p no:xdist tests/test_api.py --durations=0`. It splits each test into
  setup and call, so it shows the cost of the fixtures.
- A full profile: `python -m cProfile -o api.prof -m pytest -p no:xdist tests/test_api.py`. `cProfile` is in the
  standard library. `py-spy` or `pyinstrument` would add a dependency.
- Cost: about 3 min of one core. Run it in a CI job and keep `api.prof` as an artifact, or run it on an idle Mac.

### The Next build cache, and the builds of each shard

- Each browser shard runs **6** Next builds, not 5: three for `cpc` and three for `norcal`. The three are
  `build`, a second `build` for `check:grade-bar-export`, and a build for `check:trades-closed`. One run does 42
  Next builds. The order comes from `apps/site/scripts/build-each-client.mjs` and the `==> site` lines of the log.
- Only the first build of a shard prints `No build cache found`. Later builds of the same job reuse `.next/cache`. The
  second `cpc` build compiles in 0.8 s against 8.9 s.
- The parts of the 6 builds of one shard, from the log: compile 18 to 31 s, TypeScript 10 to 16 s, static pages 8 to 14 s.
  The rest of the build phases is the prebuild, the export, and the start of each pass.
- A cache keyed on the source saves only the cold first build: about 8 s of compile and about 4 s of TypeScript.
  The restore of the cache costs about 2 to 3 s, because the local `.next/cache` is 80 MB (`du -sh`). So the net saving
  is about 5 to 10 s per shard.
- The Next.js docs (https://nextjs.org/docs/app/guides/ci-build-caching, updated 2025-04-22) cache
  `.next/cache` with `actions/cache`. The key hashes the lock file and the source, and `restore-keys` falls back to the
  key of the lock file alone.
- The GitHub docs ("Restrictions for accessing a cache", https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching):
  a run can restore a cache of its own branch or of the default branch, and a PR run can restore a cache of its base
  branch. So a PR gets the cache of `main`. The limit is 10 GB per repo, and a cache with no access in 7 days goes.
- A larger lever sits beside it. Each of the 6 builds runs TypeScript again, 10 to 16 s per shard. `site-unit` already
  runs typecheck. `typescript.ignoreBuildErrors` in `next.config.ts` skips the step
  (https://nextjs.org/docs/app/api-reference/config/next-config-js/typescript). The docs call this dangerous unless a
  separate type check runs. This is a new option, not a recommendation.

### The deploy

`Deploy sites`, 5 runs:

- The job `clients` takes 57 to 78 s. Its checkout takes 53 to 72 s, only to list `clients/*/client.toml`.
- Then the 2 `deploy` jobs run. Each takes 84 to 165 s: checkout 46 to 115 s, pnpm and Node 8 to 20 s, install 2 to 4 s,
  build and check of the export 13 to 22 s, and wrangler 11 to 16 s.
- So one run takes 162 to 248 s, and 2 full checkouts in sequence take 101 to 187 s of it.

`Deploy API`, 5 runs:

- The job `changes` takes 53 to 75 s. Its checkout, depth 2, takes 49 to 70 s, only for one `git diff`.
- The job `deploy` takes 118 to 163 s: checkout 51 to 68 s, and `flyctl deploy --remote-only` 63 to 91 s.
- The Fly image takes only the paths of `apps/api/Dockerfile.dockerignore`, so the job needs no `.scratch` file.

The `workflow_run` wait: the end of `Check` to the start of the deploy run is 4 to 7 s in all 5 runs. Example: Check
45675912936 ends 18:38:07, and deploy run 45677178496 starts 18:38:14.

Push to live, measured:

| Commit | Push | Check ends | Last deploy ends | Total |
|---|---|---|---|---|
| 3be8b9fa | 18:30:45 | 18:38:07 | 18:42:22, sites | 11.6 min |
| 3c3c63f4 | 01:29:47 | 01:36:30 | 01:39:35, sites | 9.8 min |
| 85fc9b0a | 00:31:49 | 00:38:19 | 00:41:47, API | 10.0 min |

The push time is the commit time of `head_commit`. The run starts 4 s later.

The floor of the deploy:

- With sparse checkouts, the `clients` job takes about 10 s, and a site deploy job about 70 s. `Deploy sites` then
  takes about 80 s.
- The API floor is the remote build of Fly, 63 to 91 s, plus about 25 s of checkout and setup.
- Push to live = the full run + about 6 s + the deploy. With a full run of 250 to 330 s, that is about 5.6 to 6.9 min.
  The ceiling of decision 01 is 5 min.
- To reach 5 min, the deploy build must run beside the full run, with only the upload after the gate. For example, a
  job in `check.yml` on a push to `main` that builds each export, and a wrangler step that needs the gate `check`.
  This is an option, not a decision. It changes the trigger of the deploy.

### The free limit

- The GitHub docs, "Job concurrency limits for GitHub-hosted runners" (https://docs.github.com/en/actions/reference/limits):
  on the Free plan the total concurrent jobs limit is 20, and the macOS limit is 5. A matrix can make up to 256 jobs.
- A standard Linux runner of a public repo has 4 CPU, 16 GB of RAM, and a 14 GB SSD
  (https://docs.github.com/en/actions/reference/runners/github-hosted-runners).
- One `Check` run starts 15 jobs: 7 `site-browser`, 1 `site-unit`, 2 `pipeline-parallel`, `pipeline-serial`,
  `api`, `packages`, `scripts`, and the gate `check`. A push to `main` then starts 3 jobs of `Deploy sites` and
  2 of `Deploy API`.
- Two runs at the same time ask for 30 jobs. Run 45680553344 started 2 min after run 45680187858. Four of its jobs
  waited in the queue: `scripts` 152 s, `site-browser (2)` 153 s, `site-browser (3)` 179 s, and `site-browser (5)`
  83 s. That queue set its wall time of 576 s.
- E adds 1 job, and a third pipeline shard adds 1 more. Then one full run starts 17 jobs, and any second run queues.
- A diff run starts only the jobs that the select rule picks, so it leaves room under the limit.

### The levers, ranked

The diff run column assumes that the select rule picks the job that the lever changes. A lever on a job that the diff
run skips saves 0 s there.

| Rank | Lever | Saving on the full run critical path | Saving on a diff run | Work | Floor after the lever |
|---|---|---|---|---|---|
| 1 | A: sparse checkout of decision 05 | about 45 s on each job, so about 45 s on the path | about 45 s on each job. A short diff run is mostly checkout and setup | small | checkout 15 to 20 s; 8 to 12 s if each `.scratch` PNG also drops |
| 2 | D: skip the jobs that the select rule does not pick | 0 s | 400 to 576 s on a records-only PR | small | about 20 s: one job with a checkout and the gate |
| 3 | E: api tests in 2 shards | 0 s now. The api is not last in 10 of 10 runs. After A to C, about 60 s | about 120 s, when the diff run picks api | small | api job about 170 s |
| 4 | Find the 100 s test at the end of `pipeline-parallel (1)` | 0 to 70 s. It was last in 1 of 10 runs | up to 100 s, when the diff run picks it | a CI run with `--durations=20` first | about 280 s with 2 shards |
| 5 | C: browser shards split by time | about 30 to 35 s on a normal runner. 0 s against a slow runner | only if the picked browser tests fill a shard | medium | slowest normal shard about 250 s after A, B, and C |
| 6 | B: the 2 tests of 47 s and the test of 27 s | about 25 s when shard 2 or 7 is last, 7 of 10 runs | about 25 s, when the diff run picks them | small | rules pass about 25 s on each shard |
| 7 | Skip TypeScript in the 6 Next builds | 10 to 16 s on each browser shard | the same, on each picked browser shard | small, but see the warning of the docs | build phases about 35 to 40 s per shard |
| 8 | Next build cache from `main` | about 5 to 10 s on each browser shard | the same | small | first build compile about 1 to 4 s |
| 9 | F: profile of `test_api.py` | unknown. Diagnosis first | unknown | medium | unknown |
| 10 | Deploy: sparse checkouts in all 4 deploy jobs | not on the Check path. It cuts push to live by about 90 to 150 s | 0 s. No deploy on a PR | small | `Deploy sites` about 80 s |
| 11 | Deploy build beside the full run | not on the Check path. It cuts push to live by about 60 to 80 s | 0 s | medium, a new trigger | push to live = full run + about 20 s |

The floor of each clock, as an estimate:

- **Full run, 7 browser shards.** The slowest shard on a normal runner: checkout about 15 s, setup and browsers about 40 s,
  builds about 35 s, tests about 160 s. That is about 250 s. On a slow runner it is about 330 s. The Python jobs stay
  under it after E. 10 browser shards give about 210 s on a normal runner, at 19 jobs, so a second run would queue.
- **Diff run of a code PR.** The fixed cost of a Python job is about 25 s after A. The fixed cost of a browser job is
  about 85 s after A, before its first test. So the ceiling of 180 s holds for a site PR only if the select rule leaves
  about 95 s of browser tests on each shard.
- **Diff run of a records-only PR.** About 20 s with D. The ceiling is 30 s.
- **Push to live.** About 5.6 to 6.9 min with A to C and the deploy checkouts. About 4.5 to 5.8 min with the deploy build
  beside the full run. The ceiling is 5 min.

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
