# 07: One preflight command starts each 4ag skill

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-35 and AT-36.

**App:** both

**What to build:** Each `4ag` skill starts with one command. It checks the global skills that the skill needs, the `gh` login, and the files of the feature, and it runs the Merge sweep. It names each gap with its fix. The blocks "The queue" and "Before you start" of each skill shrink to that one line.

**Blocked by:** none

**Status:** done

- [x] The command takes the name of the skill and the feature slug.
- [x] A gap gives exit code 1 and one line with the fix, as AT-35 asks.
- [x] The command runs the Merge sweep, as AT-36 asks. A failed `td` call still prints a warning and stops nothing.
- [x] A check that needs a harness tool, such as the skill list of the session, stays in the skill in the neutral words of the harness table.
- [x] Each text assert of the deleted prose in the skill tests becomes a test of the command.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-07` merged into `agent-text-checks` on 2026-12-08, with the commits `c53cb1e7`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/07-preflight.md.
  Closes with the squash merge of the spec PR.
