# 15: The CI ceilings hold on real runs

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-12, AT-13, AT-14 and AT-20.

**App:** both

**What to build:** Run 3 PRs of each kind and one full run, one at a time. Record the median of each ceiling.

**Blocked by:** 03, 05, 06, 07, 08, 09.

**Status:** done

- [x] Three runs of each PR kind of AT-12, AT-13, and AT-14 are in the evidence, with their medians.
- [x] The sum of AT-20 is in the evidence.
- [x] Each run starts after the one before it ends, so no two runs queue on the limit of 20 jobs.
- [x] A ceiling that fails names the job on the critical path and the ticket that must fix it.

## Comments

2026-12-10: The boxes are evidence only. The evidence of AT-12, AT-13, AT-14, and AT-20 in `EVIDENCE.md` covers them. Each entry names the last job before the gate. After the Revisions of 2026-12-10, no ceiling fails.

2026-12-10: Closes with the squash merge of the spec PR.
