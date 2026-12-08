# 09: How does the spec record the size of the text before and after?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** spec

**Blocked by:** 06

**Status:** done

## Question

The ablation eval comes after this spec and compares text sets. The lean: the spec records the byte count of each in-scope file at the start, and an acceptance test records it at the end. The spec records the method.

## Decision

Brian approved the spec on 2026-12-08, and the spec records the choice. The measure is `wc -c` on each in-scope file. The start count is 158,364 bytes in 29 files at commit `f850659e`. An acceptance test records the end count and the end time of the scripts lane. The spec sets no target for the cut. See "Decision ticket 09" in `.scratch/agent-text-checks/PRD.md`.
