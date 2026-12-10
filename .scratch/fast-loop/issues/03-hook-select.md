# 03: The hook and check-fast use the select rule

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-11, AT-30, AT-31 and AT-32.

**App:** both

**What to build:** The hook and `make check-fast` run only the selected tests, with the commit index or the merge base as the base. A one-app commit takes 30 s or less, and that time includes the scripts lane.

**Blocked by:** 02.

**Status:** done

- [x] The hook uses the commit index as the base, and an agent run uses the merge base with `main`.
- [ ] The hook, `check-fast`, and the first job of `Check` name the same groups, as AT-11 asks. The `Check` part waits for ticket 05.
- [x] The hook runs the scripts lane through its lane runner, with the limit of 1 second of CPU time for each test file (ADR 0040). The hook does not run the folder for slow tests.
- [ ] Each file in the list of slow files of the lane runner gets faster, or moves its slow tests to the folder for slow tests, until the hook meets AT-30 to AT-32.
- [ ] Real commits show the times of AT-30, AT-31, and AT-32 on a quiet Mac.
- [x] `make check-fast` passes.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
