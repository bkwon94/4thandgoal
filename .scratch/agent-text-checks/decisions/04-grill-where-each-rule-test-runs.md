# 04: Where does each Rule test run?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** open

## Question

A Rule test can run in the prek hook, in `make check-fast`, or in CI only. ADR 0016 limits the hook to 30 seconds. Some candidates need the PR, such as the check for a manager name in the PR body, so they can run only in CI. Which rule puts a Rule test in each place, and what is the time limit of the hook after this spec?

## Decision

None yet.
