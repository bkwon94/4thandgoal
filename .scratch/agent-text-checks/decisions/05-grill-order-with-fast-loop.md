# 05: Which lands first, this spec or fast-loop?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

The feature `fast-loop` has 15 approved tickets and open ticket worktrees. It changes the `Makefile` and the CI workflows. This spec adds Rule tests to the same files. Which spec merges first, and does this spec start from `main` or from the Spec branch `fast-loop`?

## Decision

Brian decided on 2026-12-08: `agent-text-checks` merges first, and `fast-loop` builds after it.

1. This spec merges into `main` before the build of `fast-loop` starts.
2. This spec stays on `main` as its base. It never starts from the Spec branch `fast-loop`.
3. After this spec merges, `fast-loop` merges `main` into its Spec branch. One session then revises its tickets 03, 10, 13, and 14 before `/4ag:implement fast-loop` starts.
4. The revision changes tickets 10, 13, and 14 to call a Step script, not to write prose. Ticket 03 gets one new line: the select rule covers the scripts lane, and the limit of 1 second per test file stays.
5. The one built commit of `fast-loop`, `115cb6b2` on the Ticket branch `fast-loop-04`, stays on its branch. This spec deletes no branch and no worktree of `fast-loop`.

The reasons. Tickets 10, 13, and 14 of `fast-loop` add prose to the skills, and this spec would have to convert that fresh prose if it landed second. The ablation eval waits on this spec and not on `fast-loop`. This spec changes mostly text and root scripts, and `fast-loop` changes each CI job, so the merge with more risk gains from a smaller text base. The cost is that the slow hook and the slow CI stay for the whole build of this spec.

The facts behind it. On 2026-12-08 all 15 tickets of `fast-loop` were `ready-for-agent`. The Spec branch `fast-loop` was 12 commits ahead of `main` and 38 commits behind it, and it was not on origin. Ticket 03 changes `check-fast` and the hook. Ticket 10 adds a start check to each 4ag skill. Ticket 13 changes the worktree steps of `4ag:implement` and `4ag:quick`. Ticket 14 writes lines in the `AGENTS.md` files and the skills. The commit `115cb6b2` touches `rebuild.yml`, `rerun.yml`, and one new test. This spec touches `verdict.yml` and `check.yml`, so no conflict is likely. The PRD of `fast-loop` has no line on the scripts lane.

Notes for the spec. The revision of the four `fast-loop` tickets is not a ticket of this spec. A task in the queue section `Ideas` holds it, because `queue.py wait` has no kind for it.
