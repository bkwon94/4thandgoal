# 08: Limits on the idle weight of the Mac

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** 02

**Status:** done

## Question

Parallel agents, worktrees with their own `node_modules` and `.next`, and dev servers that stay open add to the load. Decide on:

- a cap on parallel check runs and parallel agents;
- the cap of the lock on evidence runs and smoke runs, from ticket 07;
- the cleanup of worktrees and dev servers at the end of a run;
- whether these rules go in this spec or in a `4ag:quick` run.

## Decision

Brian decided these on 2026-11-29.

1. **One lock with 2 slots caps every heavy run on the Mac.** A heavy run is the commit hook, `make check-fast`, an evidence run, or a smoke run. Each one takes one slot, and the next run waits. The lock logs each wait time, from ticket 07, so the cap can rise later with real numbers.
2. **Each run cleans up all that it started.** At the end of a run, an agent stops each dev server, browser, and background process that it started. It removes each worktree that it made, with its `node_modules` and `.next`. It never stops a process that it did not start.
3. **These rules go in this spec,** not in a `4ag:quick` run.

The reasons:

- The Mac has 10 cores and 16 GB of RAM. A site hook run uses about 4.2 cores and an evidence run up to about 6 cores, so 2 site runs fit.
- 3 or more parallel checks failed their 5 s timeouts in the design-checks-speed build.
- The select rule makes each hook run lighter, so the wait log may later show that 3 slots are safe.

The lock caps the heavy runs, not the agents. No separate cap on parallel agents is set.
