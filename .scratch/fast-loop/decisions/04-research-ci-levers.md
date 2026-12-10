# 04: The CI levers, measured again

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** done

## Question

`.scratch/fast-loop/decisions/04-research-ci-levers.notes.md` holds the research of 2026-11-21. The checkout cost has grown from 41 s to 63 to 88 s since then. Measure each lever again on the main of today:

- A: the evidence PNG files out of the checkout;
- B: the 3 slow `rules` tests;
- C: a split of the browser shards by time;
- E: the api tests in 2 shards, and the pipeline-parallel shard 1 at 355 s;
- F: a profile of the CPU of `test_api.py`;
- the Next build cache, and the 35 Next builds in each run;
- the deploy: its checkout of 63 to 88 s and its wait on the full run.

Add the new numbers to the notes file. Rank the levers by the saving on the critical path of a diff run and of a full run.

## Decision

A research agent measured the levers again on 2026-11-28. The new section "Measured again on 2026-11-28" is at the top of `.scratch/fast-loop/decisions/04-research-ci-levers.notes.md`. The research of 2026-11-21 stays below it.

The levers, ranked by the saving on the critical path:

| Lever | Saving |
|---|---|
| A: the sparse checkout of decision 05 | about 45 s on each job |
| D: skip the heavy jobs on a records-only PR | the full run on those PRs |
| E: the api tests in 2 shards | about 120 s off the api job |
| A test of about 100 s at the end of `pipeline-parallel (1)`, new since ee468cd8 | about 100 s on that shard |
| C: split the browser shards by time | about 30 to 35 s |
| B: the 3 slow `rules` tests | about 25 s on shards 2 and 7 |
| A skip of TypeScript in each Next build | 10 to 16 s per shard |
| A Next build cache from `main` | 5 to 10 s per shard |

What the spec needs from these findings:

- The full run has a floor of about 250 s on a normal runner and about 330 s on a slow one.
- A site diff run meets 180 s only if each browser shard keeps about 95 s of tests or less. A browser job has about 85 s of fixed cost.
- 2 of 7 shards land on a slow runner in each run, about 1.5 times slower.
- One `Check` run starts 15 jobs, and the free limit is 20. Two runs at the same time queued jobs for up to 179 s.
- `Deploy sites` runs 2 full checkouts one after the other. Push to live took 9.8 to 11.6 min. The floor is about 5.6 to 6.9 min, so the 5 min ceiling needs the deploy build to run beside the full run.
- After the sparse checkout, 158 MB of other `.scratch` PNG files stay in the checkout.
