# 06: The api runs in 2 shards and the slow pipeline test is fast

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-25 and AT-26.

**App:** both

**What to build:** The api tests split into 2 shards. The test of about 100 s in `pipeline-parallel (1)` is found and made fast.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The full run shows two api shards, and both are green.
- [ ] The slow test is named with `--durations`, and its cause is fixed.
- [ ] No pipeline test takes 20 s or more.

## Comments
