# 12: The evidence and smoke runs are lighter and clean up

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-35, AT-36 and AT-37.

**App:** site

**What to build:** An evidence run builds once per client and starts each browser once. Each run stops what it started and leaves other processes alone.

**Blocked by:** 11.

**Status:** ready-for-agent

- [ ] An evidence run makes one build per client and one browser start, as AT-35 asks.
- [ ] Each run stops each process that it started, and frees its ports, as AT-36 asks.
- [ ] A run never stops a process that it did not start, as AT-37 asks.

## Comments
