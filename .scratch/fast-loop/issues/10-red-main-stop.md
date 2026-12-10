# 10: A 4ag skill stops on a red main

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-23 and AT-24.

**App:** both

**What to build:** The preflight Step script checks the last full run on `main`. Each `4ag` skill already runs that script at its start, so no skill gets a new line (ADR 0040). On red, the script exits 1, and its output offers a `4ag:quick` Bug run with the job log.

**Blocked by:** none

**Status:** done

- [x] The check reads the last full run on `main` from GitHub, and handles no run, a red run, a green run, and a run in progress.
- [x] The check runs in the preflight Step script. No skill file changes.
- [x] On red, the script exits 1, offers a `4ag:quick` Bug run, and names the job log. On green, it prints that `main` is green and exits 0.
- [x] For `4ag:quick`, a red `main` prints the same output as a warning and exits 0, so the Bug run that fixes `main` can start.
- [x] The script has 120 lines of code or fewer and uses only the standard library. If the cap does not hold, the check goes in its own script that the preflight Step script calls.
- [x] Each test file of the check uses 1 second of CPU time or less. A slower test goes in the folder for slow tests.
- [x] CI calls no `td` command.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
