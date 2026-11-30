# 05: A PR gets a diff run and main gets a full run

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-9, AT-11, AT-14, AT-15, AT-16, AT-18 and AT-22.

**App:** both

**What to build:** A first job of `Check` writes the selected groups. Each job runs only when selected. The gate passes on a skip and fails on a failure. A push to `main` runs every group, except a weekly publish.

**Blocked by:** 02, 04.

**Status:** ready-for-agent

- [ ] A first job writes the selected groups, and each later job runs only when selected.
- [ ] The gate job passes on a skipped job and fails on a failed or cancelled selected job, as AT-15 and AT-16 ask.
- [ ] A push to `main` selects every group. A push that changes only weekly publish paths gets the select rule.
- [ ] A records-only PR runs the tracker rule test.
- [ ] The real CI log of a `.scratch`-only PR before this ticket is in the close comment, with the count of site tests that ran.

## Comments
