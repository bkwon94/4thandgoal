# 01: The destination and the shape of the spec

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

The destination of the spec, the levers it may pull, and the words it uses. Every later ticket depends on it.

## Decision

Brian decided these on 2026-11-28 in the Stage 1 session of `4ag:plan`.

1. No paid runners. A self-hosted runner is also out, because the M2 Pro has 10 cores and the suite needs about 45 min of CPU.
2. The spec has two goals. The first goal is much less time and CPU on the Mac. The second goal is the fastest free CI.
3. All local load counts: the commit hook, the agent evidence runs and smoke runs, the idle weight, and each test run.
4. One spec covers both clocks. The select rule is the shared core.
5. The ceilings below must each pass. The stretch goal is the lowest time that the free limits allow. The evidence records the time that each ticket reaches.

   | Clock | Now | Ceiling |
   |---|---|---|
   | `Check` on a PR with code changes, median of 3 runs | about 400 to 577 s | 180 s |
   | `Check` on a PR with only `.scratch` or `docs` files | about 400 s | 30 s |
   | Merge to live: the full run on main plus the deploy | about 10 min | 5 min |
   | The commit hook on a one-app change | not measured | 30 s |
   | Peak CPU and swap of one evidence run | not measured | half of the baseline |

6. A PR gets a diff run: only the tests that the select rule picks from its paths. The full run goes on each push to main. A red full run blocks the deploy. Brian chose this over a run of every test before a merge, and over a nightly run.
7. The glossary gets three terms: **Diff run**, **Full run**, and **Select rule**.
