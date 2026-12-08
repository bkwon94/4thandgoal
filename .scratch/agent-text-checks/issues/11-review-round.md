# 11: One command does the GitHub steps of a review round

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-46.

**App:** both

**What to build:** One command lists the open threads and comments of Brian on a PR with the round number, posts the replies, and writes the round marker. The GitHub steps leave the text of `4ag:review`.

**Blocked by:** none

**Status:** ready-for-agent

- [x] The command prints the round number and the threads of PR #109, as AT-46 asks.
- [x] The subcommands that write to GitHub have a `--dry-run` option, and the tests use it.
- [x] The script has 120 lines of code or fewer. Over the cap, stop and ask Brian.
- [x] The GitHub page of `4ag:review` shrinks to the command lines and the judgment calls.
- [x] `make check-fast` passes.

## Comments
