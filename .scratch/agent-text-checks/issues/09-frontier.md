# 09: One command names the next ticket

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-40 and AT-41.

**App:** both

**What to build:** One command names each ticket of a feature whose blockers are done. The same command names the next decision ticket of a map, with a `spec` ticket last. The rules of the frontier leave the build text of `4ag:implement` and stage 2 of `4ag:plan`.

**Blocked by:** 08

**Status:** done

- [x] The command prints the eight tickets of AT-40 for `fast-loop`.
- [x] The command prints decision ticket 02 for AT-41.
- [x] No script builds the fix groups of a review. That prose stays.
- [x] Each skill keeps one command line, and the prose of the frontier is gone.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-09` merged into `agent-text-checks` on 2026-12-08, with the commits `da3414d6`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/09-frontier.md.
  Closes with the squash merge of the spec PR.
