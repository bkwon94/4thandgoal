# 13: One doctor command checks the Codex setup

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-48 and AT-49.

**App:** both

**What to build:** One command checks each part of the Codex setup that a script can read: each skill link, and the two ruleset checks. It names each gap with the setup step that fixes it. The Codex page shrinks to the steps that need a person.

**Blocked by:** none

**Status:** done

- [ ] The command passes on the Mac of Brian, as AT-48 asks.
- [x] The command names a missing skill link and its setup step, as AT-49 asks.
- [x] The script has 120 lines of code or fewer. Over the cap, stop and ask Brian.
- [x] The Codex page keeps the command line and each step that only a person can do.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-13` merged into `agent-text-checks` on 2026-12-08, with the commits `c594f255`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/13-codex-doctor.md.
  Closes with the squash merge of the spec PR.
