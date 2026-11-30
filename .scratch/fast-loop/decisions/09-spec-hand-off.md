# 09: Hand off to the spec

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** spec

**Blocked by:** 02, 03, 04, 05, 06, 07, 08, 10

**Status:** done

## Question

When no fog is left, `4ag:to-spec fast-loop` writes `PRD.md` from this map and the decision tickets.

The spec also records one small choice. Ticket 04 found that the 5 min ceiling from merge to live needs the deploy build to run beside the full run. The deploy itself still waits for a green full run.

## Decision

Brian approved `.scratch/fast-loop/PRD.md` on 2026-11-29. The spec records the small choice of this ticket under Implementation Decisions: the deploy build runs beside the full run, and only the upload waits for green.
