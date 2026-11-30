# 03: The hook and check-fast use the select rule

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-11, AT-30, AT-31 and AT-32.

**App:** both

**What to build:** The hook and `make check-fast` run only the selected tests, with the commit index or the merge base as the base. A one-app commit takes 30 s or less.

**Blocked by:** 02.

**Status:** ready-for-agent

- [ ] The hook uses the commit index as the base, and an agent run uses the merge base with `main`.
- [ ] The hook, `check-fast`, and the first job of `Check` name the same groups, as AT-11 asks. The `Check` part waits for ticket 05.
- [ ] Real commits show the times of AT-30, AT-31, and AT-32 on a quiet Mac.
- [ ] `make check-fast` passes.

## Comments
