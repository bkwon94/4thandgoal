# A weekly job runs the upkeep skills

This ADR adds to ADR 0042 and ADR 0043. The pstack skill `maintain-verification-skill` keeps the feature map of
`4ag:verify` true. It ran one time, by hand, as PR #140, and nothing starts a second run. Brian decided in the plan
`.scratch/upkeep-loop/PLAN.md` to start the upkeep skills from a weekly job on the Mac, with no typed command.

## The facts

- A headless `claude -p` loads a pstack skill only with `--plugin-dir <pstack folder>`. The line `disable-model-invocation: true` does not block it.
- launchd runs `claude -p` on the subscription when the env has no `ANTHROPIC_API_KEY`. So a run adds no cost.
- The PATH of a launchd job is `/usr/bin:/bin:/usr/sbin:/sbin`. The job must set the folders of `claude`, `node`, `gh`, `uv`, `bun`, and `git` itself.
- `--permission-mode acceptEdits` with `--allowedTools` denies each command that the list does not name, with the text "requires approval".
- `bin/verify map stale` needs only git and `pick.json`, and it takes under 1 s.

## The decisions

1. **One job.** `node scripts/upkeep.mjs install` writes the launchd job `com.4thandgoal.upkeep` to
   `~/Library/LaunchAgents/`. It runs `node scripts/upkeep.mjs run` of the main checkout each Wednesday at 18:00,
   after the Tuesday publish, and logs to `~/Library/Logs/4thandgoal/`. `scripts/preflight.py` warns when the job
   is not loaded. The cost: the job runs only when the Mac is awake.
2. **A step runs only on a signal.** The map step reads `bin/verify map stale --ref origin/main`. With no stale
   feature it prints `skip: map: 0 stale features` and calls no model. `--force` runs it anyway. The cost: a drift
   that no source commit causes, such as a change of the data of a week, waits for a forced run.
3. **A step runs in its own worktree of main.** The map step adds the worktree `upkeep-map-<date>` with
   `scripts/worktree.py`, and runs `/pstack:maintain-verification-skill` on `opus` there. The prompt limits the
   edits to `.claude/plugin/skills/verify/`. The step has a limit of 90 minutes. A clean or blocked step removes its
   worktree, and a blocked step files one task in the queue section `Bugs`.
4. **One fixed tool list.** `allowedTools` of `scripts/upkeep.mjs` names each tool and command that the agent can
   use. It holds no `gh pr merge` and no force push. The only push is `git push -u origin <the branch of the step>`.
   The cost: a command that the list does not name fails, and the step ends as blocked.
5. **The job never merges.** A step opens at most one PR, and Brian merges it. An upkeep PR has no Judge and no check
   `verdict`, as a PR of `4ag:fix`.
6. **Each step ends with one outcome line.** `outcome: clean`, `outcome: changed <PR URL>`, or
   `outcome: blocked: <reason>`. A run with no outcome line from the agent is blocked.

## What still holds

- A PR that changes a feature changes its feature file in the same PR. The job catches what slips past that rule.
- The plan adds no step to `4ag:build` or `4ag:fix`.
