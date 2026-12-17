# A property run is a required step of the build and the fix

This ADR replaces decision 3 of ADR 0044. A property run gated no PR, so an agent ran it only when it chose to, and
a UI fault that no recipe reaches could still reach a merge. Brian decided in the plan `.scratch/pstack-checks/PLAN.md`
to make the run a step of `4ag:build` and `4ag:fix`.

## The facts

- A property run of cpc on `main` at `e9f26ae56` was clean at both sizes. The desktop size gave 1133 states in 197 s.
  The size 390x660 gave 1865 states in 188 s. Each run had 0 violations.
- Bombadil has no seed option, so a run cannot repeat. A red run on one machine can be green on the next.
- One `run.log` holds team names, and one trace is 20 to 30 MB.

## The decisions

1. **Two runs after the smoke run.** Step 5 of `4ag:build` and step 3 of `4ag:fix` run
   `bin/verify property-run --time 3m` on cpc at the desktop size, then with `--width 390 --height 660`, one run
   after the other. The cost: about 385 s for each section.
2. **Only a change of the site or the API starts them.** The condition is the command
   `git diff --name-only <base>...HEAD -- apps/site 'packages/*/site' apps/api`. An empty output skips the runs.
3. **A red run stops the section before the Judge and the PR, unless `main` has the same fault.** The orchestrator
   reads the trace with `bombadil browser inspect` and follows the same actions on `main`. If `main` does not show
   the fault, the section stays stopped. A fault of the diff gets a fix by a fresh builder and one fixed test, and a
   run after the fix proves it. If `main` shows the same fault, the orchestrator files it in the queue section `Bugs`
   and tells Brian. Then the section or the run of the fix goes on, and the PR body names the fault. Brian decided
   this on 2026-12-16, because the diff did not cause the fault, so it must not block the PR. A second run with no
   fix is never the answer to a red run.
4. **The proof stays small.** `4ag:build` commits each `run.log` in `evidence/property/` of its run folder.
   `4ag:fix` puts the line `Property run:` and the last line of each run in the PR body, and no other line,
   because `run.log` holds team names. No skill commits a trace.
5. **No CI job runs it.** A run has no seed, so a random red check would block a PR that did not cause it.
   The cost: the step holds only when an agent follows the skill. `scripts/test_skill_smoke.py` fails when a
   skill loses the step.

## What still holds

- Decisions 1, 2, 4, and 5 of ADR 0044 hold. The command calls no model and launches its own instance.
- The smoke run stays the first gate of a section, and the Judge still gives each Test verdict.
