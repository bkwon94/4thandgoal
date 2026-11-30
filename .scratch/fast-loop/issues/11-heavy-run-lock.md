# 11: A lock with 2 slots caps the heavy runs

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-33 and AT-34.

**App:** both

**What to build:** The hook, `make check-fast`, the evidence runs, and the smoke runs each take a slot. A third run waits, and the lock logs the wait.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The lock covers the hook, `check-fast`, an evidence run, and a smoke run.
- [ ] A third run waits, then runs, as AT-33 asks. It does not fail when the wait is long.
- [ ] A run that dies leaves no slot held.
- [ ] The wait log holds one line for each wait, as AT-34 asks.

## Comments
