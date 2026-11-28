# 02: The local baselines of time and load

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** done

## Question

The local ceilings need a baseline. Measure, on a quiet Mac with a load below 4:

1. the time of the commit hook on a one-app change of the site, of the pipeline, and of `.scratch` only;
2. the time of `make check-fast` on the same changes;
3. the peak CPU, the peak RSS, and the swap growth of one site evidence run and one smoke run from `4ag:implement` or `4ag:quick`;
4. which step of each run costs the most.

Write the numbers and the commands to the notes file, so a later ticket can run them again.

## Decision

A research agent measured the baselines on 2026-11-28 at commit 98adb640, with a load of 2.7 to 4.1. The notes are in `.scratch/fast-loop/decisions/02-research-local-baselines.notes.md`. Each number there has two runs and the command that reproduces it.

| Run | Time | Peak CPU | Peak RSS |
|---|---|---|---|
| Hook, one-line site change | 67.5 s and 68.4 s | about 4.2 cores | 2.0 to 2.2 GB |
| Hook, one-line pipeline change | 11.4 s twice | 2.3 to 2.5 cores | 0.6 to 0.7 GB |
| Hook, `.scratch`-only change | 67.9 s and 68.5 s | | |
| Evidence run, one site test | 30.6 s and 25.4 s | 637 % and 381 % | 3.3 GB and 2.4 GB |
| Smoke run, one flow | 27.3 s and 25.3 s | 533 % and 274 % | 2.3 GB and 2.1 GB |

What the spec needs from these numbers:

1. The largest local cost is the hook, not the evidence run. Any site change or `.scratch` change runs all 2060 site tests with `bun test`, in 66 s.
2. A `.scratch`-only commit gets no help from the pipeline lane. The site lane alone takes the full 68 s.
3. A change of `GLOSSARY.md` selects every member, so one commit took 93 s.
4. The `scripts` lane is the slowest lane of a pipeline-only change, at 11 to 14 s. The `Makefile` comment at line 30 says those tests take under a second.
5. One evidence run or smoke run takes under 31 s and grows no swap. Its top costs are `next build` with `tsc`, at 8 s, and the first WebKit start, at 7.6 s. So the load of an agent comes from many runs in parallel, not from one heavy run.

The agent did not measure a cold worktree with no `.next` folder. The RSS numbers are an upper bound, because the agent summed them over the process tree.
