# 08: One command makes a worktree, and one merges a ticket

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-37 to AT-39.

**App:** both

**What to build:** One command makes the worktree of a Spec branch or a Ticket branch and installs its packages. One command merges a ticket into its Spec branch: the merge, the check, the reset on red, the `in-review` status, the queue push, and the remove of the worktree. The steps of both leave the build text of `4ag:implement` and the text of `4ag:quick`.

**Blocked by:** none

**Status:** done

- [x] A new worktree passes the hook on its first commit, as AT-37 asks.
- [x] A green merge sets the ticket to `in-review`, as AT-38 asks.
- [x] A red merge resets the Spec branch and changes no status, as AT-39 asks.
- [x] The tests run on a temp git repo. A test that takes more than 1 second sits in the folder that only the full check of the root scripts runs.
- [x] Each skill keeps one command line for each script, and the step lists are gone.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-08` merged into `agent-text-checks` on 2026-12-08, with the commits `3123feb2`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/08-worktree-and-merge.md.
  Closes with the squash merge of the spec PR.
