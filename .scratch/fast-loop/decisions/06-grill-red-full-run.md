# 06: What happens when the full run on main is red

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** 01

**Status:** done

## Question

With a diff run on each PR, a break can merge to `main`. Then the full run is red and the deploy waits. Decide:

- who or what fixes it: an agent, a revert, or Brian;
- whether the weekly `publish` waits on the full run, or deploys on a smaller run of its own, because it stages only client data;
- whether a red full run blocks the next merge of a PR.

## Decision

Brian decided these on 2026-11-29.

1. **The next agent run fixes a red full run.** Each `4ag` skill checks the last full run on `main` at the start, next to the merge sweep. On red, the skill stops and offers a `4ag:quick` Bug run with the job log. GitHub also emails Brian about the failed run. CI never calls `td`, so no workflow files a queue task.
2. **The deploy stays automatic after a green full run.** A red full run already blocks it, through the `workflow_run` event of `Check`, so the live site stays on the last good version. Brian asked whether to drop the automatic deploy. It would add a manual step to each fix and make nothing safer, so it stays.
3. **The select rule picks the run of a `publish` push.** Client data selects the tests that read client data, plus the site build. This push is the one exception to a full run on each push to `main`. A page test caught a real fault in client data at the week 11 publish, so the publish keeps its page tests.
4. **A red full run is a soft block.** A PR can still merge. The skills stop, so no agent starts new work. The deploy waits until `main` is green, and then one deploy ships every merge since the last green run.

The reasons against the other options:

- An automatic revert is unsafe. 10 of the last 40 runs of `Check` on `main` were red. Nobody read their logs, so some can be flaky tests, and a revert would then undo good work.
- A hard block of every PR needs a rule that marks the fix PR. A flaky full run would then block all work.
