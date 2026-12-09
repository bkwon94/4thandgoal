# 04: Rule tests hold the tracker refs and formats

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-21 to AT-28.

**App:** both

**What to build:** Rule tests of the root scripts fail a bad ticket file name, a `Blocked by` number with no ticket, and a state row that skips the lowest open ticket. They fail a map or a decision ticket with a bad shape, an acceptance test with no ticket, and a ticket or a spec with a missing header line. The format pages and the templates leave the text of `4ag:plan`, `4ag:to-spec`, and `4ag:to-tickets`.

**Blocked by:** none

**Status:** done

- [x] Each Rule test lives in the root scripts and reads the tracked files only.
- [x] Each rule applies to the new shape of a feature only. Each old feature passes in its old shape.
- [x] The Rule tests print the Offenses of AT-21 to AT-28.
- [x] Each test file runs in 1 second or less.
- [x] The prose of each rule is gone from the issue tracker page, the state page, and the three skills. A skill that still needs a shape names the Rule test command.
- [x] `make check-fast` passes on the real tracker.

## Comments

- 2026-12-09: Brian decided on a split into three Rule tests with one shared reader: the tracker refs (AT-21 to AT-23), the map format (AT-24 to AT-26), and the tracker formats (AT-27 and AT-28). The table of AT-52 counts the shared reader.

- 2026-12-09: The merge: the branch `agent-text-checks-04` merged into `agent-text-checks` on 2026-12-09, with the commits `85d0a102`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/04-tracker-formats.md.
  Closes with the squash merge of the spec PR.
