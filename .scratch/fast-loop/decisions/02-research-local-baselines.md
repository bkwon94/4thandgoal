# 02: The local baselines of time and load

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** open

## Question

The local ceilings need a baseline. Measure, on a quiet Mac with a load below 4:

1. the time of the commit hook on a one-app change of the site, of the pipeline, and of `.scratch` only;
2. the time of `make check-fast` on the same changes;
3. the peak CPU, the peak RSS, and the swap growth of one site evidence run and one smoke run from `4ag:implement` or `4ag:quick`;
4. which step of each run costs the most.

Write the numbers and the commands to the notes file, so a later ticket can run them again.

## Decision

None yet.
