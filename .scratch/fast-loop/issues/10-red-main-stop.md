# 10: A 4ag skill stops on a red main

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-23 and AT-24.

**App:** both

**What to build:** Each `4ag` skill checks the last full run on `main` at its start. On red, it stops and offers a `4ag:quick` Bug run with the job log.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The check reads the last full run on `main` from GitHub, and handles no run, a red run, a green run, and a run in progress.
- [ ] Each `4ag` skill runs the check at its start.
- [ ] On red, the skill stops and offers a `4ag:quick` Bug run with the job log.
- [ ] CI calls no `td` command.

## Comments
