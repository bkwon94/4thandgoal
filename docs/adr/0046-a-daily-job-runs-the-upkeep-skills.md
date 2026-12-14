# A daily job runs the upkeep skills

This ADR adds to ADR 0042 and ADR 0043. The pstack skill `maintain-verification-skill` keeps the feature map of
`4ag:verify` true, and the pstack skill `correct` holds a repeated mistake with a check. It ran one time, by hand, as PR #140, and nothing starts a second run. Brian decided in the plan
`.scratch/upkeep-loop/PLAN.md` to start the upkeep skills from a daily job on the Mac, with no typed command.

## The facts

- A headless `claude -p` loads a pstack skill only with `--plugin-dir <pstack folder>`. The line `disable-model-invocation: true` does not block it.
- launchd runs `claude -p` on the subscription when the env has no `ANTHROPIC_API_KEY`. So a run adds no cost.
- The harness of Claude Code denies each headless edit of a file under `.claude/` as a sensitive file, also with
  `--permission-mode acceptEdits`. The first build of the job stopped on that denial.
- The PATH of a launchd job is `/usr/bin:/bin:/usr/sbin:/sbin`. The job must set the folders of `claude`, `node`, `gh`, `uv`, `bun`, and `git` itself.
- `--permission-mode acceptEdits` with `--allowedTools` denies each command that the list does not name, with the text "requires approval".
- `bin/verify map stale` needs only git and `pick.json`, and it takes under 1 s.

## The decisions

1. **The map lives out of `.claude/`.** The feature files are in `verify-map/features/`, and the pick list is
   `verify-map/pick.json`. `apps/site/scripts/verify/map.mjs` holds the path. The cause: a headless agent cannot
   edit a file under `.claude/`, so the map step could not change a map there. `SKILL.md` stays in
   `.claude/plugin/skills/verify/`, and the job never edits it.
2. **One job.** `node scripts/upkeep.mjs install` writes the launchd job `com.4thandgoal.upkeep` to
   `~/Library/LaunchAgents/`. It runs `node scripts/upkeep.mjs run` of the main checkout each day at 18:00, and logs
   to `~/Library/Logs/4thandgoal/`. `scripts/preflight.py` warns when the job is not loaded. The cost: the job runs
   only when the Mac is awake.
3. **A step runs only on a signal.** The map step reads `bin/verify map stale --ref <base>`. With no stale feature it
   prints `skip: map: 0 stale features` and calls no model. `--force` runs it anyway. The cost: a drift that no
   source commit causes, such as a change of the data of a week, waits for a forced run.
4. **A step runs in its own worktree of the base.** The base is `origin/main` by default, and `--base <ref>` sets
   another. The map step adds the worktree `upkeep-map-<date>` from the base with `scripts/worktree.py`, and runs
   `/pstack:maintain-verification-skill` on `opus` there. Its PR targets the branch of the base, `main` for
   `origin/main`. The step has a limit of 90 minutes. A clean or blocked step removes its worktree, and a blocked step
   files one task in the queue section `Bugs`.
5. **The prompt sets the bounds of the agent.** The agent edits only `verify-map/`. It reports a fault of `SKILL.md`
   in the PR body. It sends one command per Bash call, with no `cd` and no chain, and gives that rule to each
   subagent. A chained command does not match the tool list, so it fails. The repo is public, so the agent writes the
   PR body to `.verify/pr-body.md` and runs `python3 scripts/names.py` on the body and the title. It fixes each hit
   and opens the PR only after `Hits: none`. After a step ends as changed, the script reads the title and the body of
   the PR with `gh` and runs `scripts/names.py` again. A hit makes the step blocked.
6. **The app gets no model key.** The headless `claude` runs with `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY`
   removed, so the app that it launches has no model key, and a pass costs no API call. A recipe bullet that needs an
   answer of Claude is reported as out of reach, with that cause.
7. **One fixed tool list.** `allowedTools` of `scripts/upkeep.mjs` names each tool and command that the agent can
   use. It holds no `gh pr merge` and no force push. The only push is `git push -u origin <the branch of the step>`.
   The cost: a command that the list does not name fails, and the step can end as blocked.
8. **The job never merges.** A step opens at most one PR, and Brian merges it. An upkeep PR has no Judge and no check
   `verdict`, as a PR of `4ag:fix`.
9. **Each step ends with one outcome line.** `outcome: clean`, `outcome: changed <PR URL>`, or
   `outcome: blocked: <reason>`. A run with no outcome line from the agent is blocked.
10. **The rules step runs after the map step on the corrections brief.** `node scripts/corrections.mjs` prints one line
    per correction of the last 7 days: a merged PR of a `bug-` branch, a failed run of `check.yml` on `main`, a FAIL of
    Brian under "Test verdicts" in a PR comment, and a feedback memory changed in the window. Its last line is
    `ok: <N> corrections`. With no line the step prints `skip: rules: 0 corrections` and calls no model. Else it runs
    `/pstack:correct` with the brief in the prompt, in the worktree `upkeep-rules-<date>`, with the limits and the
    name check of the map step. The agent proves each new check on a past mistake, adds its row to the table "Rules
    and their checks" of `AGENTS.md`, and runs `make check-fast`. `--only rules` runs only this step. The cost: the
    brief reads the names and the descriptions of local memory files, and only the prompt and the name check keep a
    name out of the PR.

## What still holds

- A PR that changes a feature changes its feature file in the same PR. The job catches what slips past that rule.
- The plan adds no step to `4ag:build` or `4ag:fix`.
