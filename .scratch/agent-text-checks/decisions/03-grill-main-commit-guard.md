# 03: How does the main commit guard tell an agent from Brian?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** open

## Question

Candidate 9 of `inv-1.md` is a prek hook step that fails a commit on `main`, except for the publish paths. A hook sees only the branch and the staged paths. It cannot see who commits. Does the guard also stop Brian, does an environment variable open it, or does the guard check only the harness? The spec needs the rule before it can delete step 1 of the flow in the root `AGENTS.md`.

## Decision

None yet.
