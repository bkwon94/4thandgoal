# 08: Limits on the idle weight of the Mac

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** 02

**Status:** open

## Question

Parallel agents, worktrees with their own `node_modules` and `.next`, and dev servers that stay open add to the load. Decide on:

- a cap on parallel check runs and parallel agents;
- the cap of the lock on evidence runs and smoke runs, from ticket 07;
- the cleanup of worktrees and dev servers at the end of a run;
- whether these rules go in this spec or in a `4ag:quick` run.

## Decision

None yet.
