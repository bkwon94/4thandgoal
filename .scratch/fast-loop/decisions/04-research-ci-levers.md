# 04: The CI levers, measured again

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** open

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

None yet.
