# 01: The root guards and ADR 0040

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-1 to AT-8 and AT-56.

**App:** both

**What to build:** A commit on `main` fails in the hook, except a commit of only the three publish folders. `make check-fast` stops on an old Node with a fix line. A Rule test fails a second lock file, and a Rule test fails a slow test file of the scripts lane. ADR 0040 records the Step script, the full delete of prose, and the limits. The prose of these rules leaves the root `AGENTS.md`.

**Blocked by:** none

**Status:** done

- [x] The guard of `main` is a second entry of the prek hook config. It reads only the branch and the staged paths, and it uses the path list of the rule `publish/scope`.
- [x] The guard passes AT-1 to AT-5, and no variable or flag of the guard opens it.
- [x] `make check-fast` exits before a lane starts when Node is older than 24, as AT-6 asks. The engines line of the site names Node 24.
- [x] The Rule test of the lock files prints the Offense of AT-7 in the report shape of ADR 0016.
- [x] The Rule test of the limit of 1 second prints the Offense of AT-8. Each present slow test file sits in a list inside the Rule test, with its time. A new entry in the list is an Offense.
- [x] ADR 0040 exists, the ADR index lists it, and ADRs 0016, 0019, and 0033 each name it, as AT-56 asks.
- [x] The prose of each rule is gone from the root `AGENTS.md`, and the comment on the guard of `main` in the Codex config is true.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: Brian decided that the limit of 1 second counts CPU time, because clock time fails at random under load. He approved the Revision of AT-8.

- 2026-12-09: The merge: the branch `agent-text-checks-01` merged into `agent-text-checks` on 2026-12-09, with the commits `3232f8b6`, `8147d768`, `abc5fda9`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/01-root-guards.md.
  Closes with the squash merge of the spec PR.
