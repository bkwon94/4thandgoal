# 07: Where the agent evidence runs go

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** 02

**Status:** open

## Question

The evidence runs and the smoke runs boot Next builds, Playwright, and the local API on the Mac. Choose one:

1. They move to a GitHub job on the spec branch, and the agent reads the files that the job uploads.
2. They stay local, but run lighter, for example with one client, one build that each test shares, and no dev server left open.

The baseline from ticket 02 sets the size of the gain. The rule still holds that no unmerged branch deploys to Fly for an acceptance test.

## Decision

None yet.
