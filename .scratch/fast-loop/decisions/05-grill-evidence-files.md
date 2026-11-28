# 05: Where the evidence PNG files live

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** open

## Question

The evidence PNG files make up most of the 847 MB in `.scratch`, and each job checks them out. Choose one:

1. a sparse checkout in each job that drops `/.scratch/*/evidence/`. The record rule does not change.
2. a delete of the evidence files from `main` when a spec closes. The PR history keeps them. This changes the record rule.

The local clone and each worktree also pay for these files.

## Decision

None yet.
