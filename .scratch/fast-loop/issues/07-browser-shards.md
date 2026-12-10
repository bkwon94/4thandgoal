# 07: The browser shards end close together

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-27 and AT-28.

**App:** site

**What to build:** The browser shards split by time from a timings file. The 3 slow `rules` tests take 15 s or less each.

**Blocked by:** none

**Status:** done

- [x] The browser shards split by time with the method that the site unit tests use.
- [x] Each of the 3 slow `rules` tests takes 15 s or less, with no retry and no lower assertion.
- [ ] A real full run shows the spread of AT-27.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
