# 02: No manager name reaches a PR or the queue

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-9 to AT-12.

**App:** both

**What to build:** One script holds the manager names and the team names of each client. The PR steps of `4ag:implement` and `4ag:quick` run it before the PR opens. The workflow of the status `verdict` runs it on each PR. `queue.py add` refuses text with a name. The inline script of the name check leaves the skill text.

**Blocked by:** none

**Status:** ready-for-agent

- [x] The name check reads the names from the data files of each client, and its output never prints a name.
- [x] A name in a PR title or body is an offense of the verdict script, as AT-9 asks. A clean PR passes, as AT-10 asks.
- [x] Each of the two skills holds one command line for the name check before its `gh pr create` line, as AT-11 asks.
- [x] `queue.py add` prints no `td` command and exits 1 on a name, as AT-12 asks.
- [x] The inline script and its prose are gone from the text of `4ag:quick` and `4ag:retro`.
- [ ] `make check-fast` passes.

## Comments
