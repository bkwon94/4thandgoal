# 11: One command does the GitHub steps of a review round

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-46.

**App:** both

**What to build:** One command lists the open threads and comments of Brian on a PR with the round number, posts the replies, and writes the round marker. The GitHub steps leave the text of `4ag:review`.

**Blocked by:** none

**Status:** done

- [x] The command prints the round number and the threads of PR #109, as AT-46 asks.
- [x] The subcommands that write to GitHub have a `--dry-run` option, and the tests use it.
- [x] The script has 120 lines of code or fewer. Over the cap, stop and ask Brian.
- [x] The GitHub page of `4ag:review` shrinks to the command lines and the judgment calls.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-11` merged into `agent-text-checks` on 2026-12-08, with the commits `eaf5b1a3`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/11-review-round.md.
  Closes with the squash merge of the spec PR.
