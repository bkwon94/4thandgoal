# 06: What happens when the full run on main is red

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** 01

**Status:** open

## Question

With a diff run on each PR, a break can merge to `main`. Then the full run is red and the deploy waits. Decide:

- who or what fixes it: an agent, a revert, or Brian;
- whether the weekly `publish` waits on the full run, or deploys on a smaller run of its own, because it stages only client data;
- whether a red full run blocks the next merge of a PR.

## Decision

None yet.
