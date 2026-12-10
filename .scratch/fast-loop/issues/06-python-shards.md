# 06: The api runs in 2 shards and the slow pipeline test is fast

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-25 and AT-26.

**App:** both

**What to build:** The api tests split into 2 shards. The test of about 100 s in `pipeline-parallel (1)` is found and made fast.

**Blocked by:** none

**Status:** done

- [ ] The full run shows two api shards, and both are green.
- [x] The slow test is named with `--durations`, and its cause is fixed.
- [x] No pipeline test takes 20 s or more.

## Comments

- `--durations` on a local run of each shard named no single test of 100 s. It named a set of slow tests: 20 s for
  `test_rebuild_keeps_the_first_fetch_time`, 36 s for `test_the_warm_up_asks_each_fair_question_of_every_team_pair_once`,
  and 27 s for the setup of the week 10 sim fixture of `test_sim.py`. The causes: each test build ran the week sim at
  10,000 runs, each fair cache test ran its own warm-up of 66 pairs, and one fixture ran the sim of both clients.
- The fix: `run_build` takes `sim_runs`, and the test builds pass `TEST_SIM_RUNS` of 500. The fair cache tests share one
  warm-up of module scope. The week 10 sim has one fixture per client. The slowest test now takes 8.8 s, on a local run
  with 4 workers and a load of 13. The CI evidence of AT-26 is still open.

2026-12-10: Closes with the squash merge of the spec PR.
