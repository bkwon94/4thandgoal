# 04: Can a pixel diff prove the look stays the same

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** prototype

**Blocked by:** none

**Status:** open

## Question

The spec proves "same look" with a screenshot of each route on `main` and on the branch at 390x660 WebKit, 810x980, 1080x740, and 1280x800, then a pixel diff. Fonts, motion, the hero canvas, and live data can make two runs of one commit differ. Build a throwaway harness on two runs of `main`. Find the threshold and the waits that give a zero diff on one commit, and show Brian a diff of a real change. Delete the harness after.

## Decision

None yet.
