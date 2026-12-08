# 12: One command finds the run of a Retro

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-47.

**App:** both

**What to build:** One command resolves the branch, the PR, the session logs, and the time window of one finished run, and prints the time of each stage. Steps 1 to 4 leave the text of `4ag:retro`.

**Blocked by:** 02

**Status:** ready-for-agent

- [x] The command prints the branch, the PR number, and the stage times of PR #109, as AT-47 asks.
- [x] Each text assert of the deleted steps in the Retro skill test becomes a test of the command.
- [x] The script has 120 lines of code or fewer. Over the cap, stop and ask Brian.
- [x] The text of `4ag:retro` keeps one command line for the lookup, and its judgment calls stay.
- [x] `make check-fast` passes.

## Comments
