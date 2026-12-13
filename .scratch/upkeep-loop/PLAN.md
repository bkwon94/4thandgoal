# Upkeep loop

Status: in-progress
Outcome: A weekly job on the Mac runs the pstack skills `correct` and `maintain-verification-skill` with no typed command, so that the rules and the feature map stay true and the codebase stays dependable.

## What changes

Each skill ran one time, by hand, on 2026-12-10: `correct` as PR #141 and `maintain-verification-skill` as PR #140. Nothing starts a second run. The feature map of `4ag:verify` has had no full pass.

This plan adds two signals, one job, and two checks. Brian said on 2026-12-12 to avoid Python in this repo from now on. So each new script is a `.mjs` file that Node runs, with a `bun:test` test file beside it, as the scripts of the site app, and the first PR holds that rule with a check. The rule covers the tooling under `scripts/` and `bin/`. The pipeline and the API stay Python apps.

- **The rule on new Python.** `scripts/python-rule.mjs` fails on a new `.py` file under `scripts/` or `bin/`. The 85 Python scripts of today stay, and a later change can move one.
- **The rule table check.** `scripts/rule-table-rule.mjs` fails when a row of the rule table of `AGENTS.md` names a check that does not exist.
- **The stale signal.** `bin/verify map stale` lists each feature whose source changed after the last change of its feature file.
- **The corrections brief.** `scripts/corrections.mjs` lists the corrections of a time window: each merged fix PR, each red run of `main`, each FAIL comment of Brian, and each feedback memory.
- **The upkeep job.** A launchd job starts `node scripts/upkeep.mjs run` each Wednesday at 18:00, after the Tuesday publish. The job runs `claude -p` on the subscription, so a run adds no cost.

The job does two steps in sequence, each in its own worktree of `main`.

1. The map step runs `/pstack:maintain-verification-skill` when the stale signal names a feature. It opens at most one PR, on the branch `upkeep-map-<date>`.
2. The rules step runs `/pstack:correct` with the corrections brief when the brief has a line. It opens at most one PR, on the branch `upkeep-rules-<date>`.

A step with no signal calls no model. Each step ends with one line in the log: `outcome: clean`, `outcome: changed <PR URL>`, or `outcome: blocked: <reason>`. A blocked step files one task in the queue section `Bugs`. The job never merges. Brian merges each PR. An upkeep PR has no Judge and no check `verdict`, as a PR of `4ag:fix`.

The plan adds no step to `4ag:build` or `4ag:fix`, and no variation of `reflect`. The feedback memories already hold each correction of Brian, and the corrections brief reads them.

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The Bun lane of the root scripts and the rule on new Python | none | Brian reads it before the merge: it sets how later work runs, with a language rule and a Bun test lane |
| PR-2 | The rule table check | PR-1 | none: it adds one check of a table that exists |
| PR-3 | The stale signal and the upkeep job with the map step | PR-1 | Brian reads it before the merge: it sets how later work runs, with a scheduled agent and an ADR |
| PR-4 | The corrections brief and the rules step | PR-3 | Brian reads it before the merge: the job then opens PRs that add rules |

PR-2 and PR-3 each add a test to the Bun lane of PR-1. PR-4 adds a step to the script of PR-3. The stale signal is in PR-3, because the map step is its only reader.

After the merge of PR-3, Brian runs `node scripts/upkeep.mjs install` one time in the main checkout. `node scripts/upkeep.mjs status` then prints `ok: the upkeep job is loaded`.

## Proven before this plan

Each run was on `main` at `dbece6b2`, on 2026-12-12.

1. A headless run loads a pstack skill only with `--plugin-dir`. Run: `claude -p "/pstack:correct ..."` in an empty folder gave `NO SKILL`. The same run with `--plugin-dir ~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51` gave `Correct`, the first heading of the skill.
2. The line `disable-model-invocation: true` of a skill does not block a headless run. Run: fact 1.
3. launchd can run `claude -p` on the subscription. Run: a job in the domain `gui/503` ran the command of fact 1 and wrote `Correct` and `exit: 0` to its log. The job is removed.
4. The PATH of a launchd job is `/usr/bin:/bin:/usr/sbin:/sbin`. Run: the job of fact 3 printed it. So the job must set the folders of `claude`, `node`, `gh`, and `uv` itself.
5. `--permission-mode acceptEdits` with `--allowedTools` lets a headless run write and commit, and denies each command that the list does not name. Run: a write and a `git commit` passed, and `curl` got "This command requires approval".
6. The stale signal needs only git and `pick.json`. Run: for each of the 7 features of `pick.json`, `git log <last commit of the feature file>..HEAD -- <globs>` gave 0 commits. The map is 2 days old.
7. The feature `Weekly build` has a feature file and no entry in `pick.json`, so it has no globs.
8. Each of the 8 rows of the rule table names a check that a script can find: 5 file paths, 1 lint rule in `packages/design/lint/rules/`, 1 `bin/verify` command, and 1 property name in `apps/site/properties/spec.ts`.
9. The corrections have sources that a script can read. Run: `gh pr list` gave 12 merged `bug-` PRs from 2026-12-10 to 2026-12-11. `gh run list --branch main` gave 10 red runs of the last 60. The comment of Brian on PR #11 holds `AT-7: FAIL`. The memory folder holds 26 feedback files.
10. `bin/verify map check` takes 0.10 s. Run: `time bin/verify map check`.
11. Brian said on 2026-12-12 that a run at 18:00 or later is fine for the load of the Mac.
12. Bun 1.4.5 runs a root test file with no package and no install. Run: `bun test ./scripts` on one probe file that calls git gave 1 pass in 0.03 s. The probe file is removed.
13. `bun test scripts/`, with no `./`, is a name filter. Run: it ran 241 tests of 21 files of the site app, and 1 failed. So the lane must name `./scripts`.
14. The root has no `package.json`, and `scripts/` holds 85 Python files and no `.mjs` file. The CI job `scripts` sets up no Node version and no Bun. The site jobs read the Bun version from `.bun-version`.

## PR-1: The Bun lane of the root scripts and the rule on new Python

- [ ] Depends on: none
- [ ] Files: `scripts/python-rule.mjs`, `scripts/python-rule.test.mjs`, `Makefile`, `.github/workflows/check.yml`, `AGENTS.md`.
- [ ] Change: Add a Bun lane to the scripts lane of `make check-fast`: it runs `bun test ./scripts`, with no package and no install. A test file imports `bun:test`, as each test of `apps/site/scripts/`. Give the CI job `scripts` the Bun version of `.bun-version`. Add `scripts/python-rule.mjs`. It fails on a `.py` file under `scripts/` or `bin/` that its kept list does not name. The kept list holds the 85 Python files of `main`. A test `test_<name>.py` of a kept file passes. A kept name with no file is an offense, so the list gets shorter with each delete. Add the rule and its check to the rule table of `AGENTS.md`, and one sentence that a new root script is a `.mjs` file with a `bun:test` test.
- [ ] Result: A commit that adds a Python script to `scripts/` or `bin/` fails the hook and CI, and a root `.mjs` script has a test lane.
- [ ] Unit: `scripts/python-rule.test.mjs` checks a clean folder, a new `.py` file, a new test of a kept file, and a kept name with no file, each in a temp folder.
- [ ] Live:

AT-1: The scripts of main pass the rule
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/python-rule.mjs` at the root of the worktree.
Then: the exit code is 0, and the last line is `ok: 85 kept files, 0 offenses`.

AT-2: A new Python script fails the rule
Flow: none: the test runs a script, not the site.
When: the builder writes the empty file `scripts/probe_rule.py`, runs `node scripts/python-rule.mjs`, then removes the file. Do not commit the file.
Then: the exit code is 1, and one output line holds `scripts/probe_rule.py` and the words "write it as a .mjs file".

- [ ] Perf: The metric is the clock time of the Bun lane. The probe is `time bun test ./scripts`. The baseline on `main` is 0.03 s for one test file. A time above 5 s fails.

## PR-2: The rule table check

- [ ] Depends on: PR-1
- [ ] Files: `scripts/rule-table-rule.mjs`, `scripts/rule-table-rule.test.mjs`, `AGENTS.md`.
- [ ] Change: Add the script. It reads each row of the table "Rules and their checks" and resolves each backticked name of the Check cell: a file path, a lint rule of `packages/design/lint/rules/`, a `bin/verify` command, or a property of `apps/site/properties/spec.ts`. An offense names the line of `AGENTS.md` and the missing name. The Bun lane of PR-1 runs its test, and that test runs the rule on the real table. Add its own row to the table.
- [ ] Result: A commit that removes or renames a check, and leaves its row, fails the hook and CI.
- [ ] Unit: `scripts/rule-table-rule.test.mjs` has one case per kind of name, one case of a missing name per kind, and one case of a row with no backticked name.
- [ ] Live:

AT-3: The rule table of main passes
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/rule-table-rule.mjs` at the root of the worktree.
Then: the exit code is 0, and the last line is `ok: <N> rows, 0 offenses`, where N is the count of rows of the table of `AGENTS.md`, 10 or more.

AT-4: A row with a missing check fails
Flow: none: the test runs a script, not the site.
When: the builder changes `scripts/retry_rule.py` to `scripts/no_such_rule.py` in the table of `AGENTS.md`, runs `node scripts/rule-table-rule.mjs`, then restores the file. Do not commit the change.
Then: the exit code is 1, and one output line holds `AGENTS.md:`, a line number, and `scripts/no_such_rule.py`.

- [ ] Perf: n/a: the Perf box of PR-1 limits the Bun lane to 5 s.

## PR-3: The stale signal and the upkeep job with the map step

- [ ] Depends on: PR-1
- [ ] Files: `apps/site/scripts/verify/map.mjs`, `apps/site/scripts/verify/map-command.mjs`, `apps/site/scripts/verify/map.test.mjs`, `scripts/upkeep.mjs`, `scripts/upkeep.test.mjs`, `scripts/preflight.py`, `scripts/test_preflight.py`, `docs/adr/0045-a-weekly-job-runs-the-upkeep-skills.md`, `docs/adr/README.md`, `GLOSSARY.md`, `AGENTS.md`, `.claude/plugin/skills/verify/SKILL.md`.
- [ ] Change: Add the action `stale` to `bin/verify map`. For each feature of `pick.json`, it counts the commits on the globs of the feature after the last commit of its feature file. It prints `stale: <feature>: <n> commits` or `fresh: <feature>`, then `no globs: <feature>` for a feature file with no entry in `pick.json`. The last line is `ok: <N> features, <M> stale`, and the exit code is 0. Each git call drops the `GIT_*` variables. Add `scripts/upkeep.mjs` with the subcommands `run`, `install`, `uninstall`, and `status`. `run` fetches `main`, then does the map step: it reads `bin/verify map stale`, and on a stale feature it adds a worktree with `scripts/worktree.py`, and runs `claude -p "/pstack:maintain-verification-skill"` on `opus` there. The call drops `ANTHROPIC_API_KEY`, reads the pstack folder from `~/.claude/plugins/installed_plugins.json`, and uses `--permission-mode acceptEdits` with one fixed `--allowedTools` list that holds no merge and no force push. The prompt limits the edits to `.claude/plugin/skills/verify/` and tells the agent to end with one `outcome:` line. A step has a limit of 90 minutes, then it ends as `blocked: time limit`. A clean or blocked step removes its worktree. A blocked step calls `scripts/queue.py add Bugs`. `--force` runs a step with no signal, `--only map` chooses the step, and `--dry-run` prints each command and calls no model. `install` writes a launchd plist to `~/Library/LaunchAgents/` for Wednesday 18:00, with a PATH that holds the folders of `claude`, `node`, `gh`, and `uv`, and a log under `~/Library/Logs/4thandgoal/`. `--label` and `--run-args` set a second job for a test. `scripts/preflight.py` prints a `warning:` line when the job is not loaded. This is the only Python change of the plan: one check in a file that exists. ADR 0045 records the job, the two steps, the tool list, and the rule that the job never merges. The glossary gets the term "upkeep run".
- [ ] Result: Each Wednesday at 18:00 the Mac checks the feature map against its source. A stale map gets one PR of proven corrections with no typed command, and a fresh map costs nothing.
- [ ] Unit: `map.test.mjs` builds a temp git repo with one feature file and one source file. It checks `fresh` before a source commit, `stale` with the count 1 after it, and `fresh` again after a commit on the feature file. `scripts/upkeep.test.mjs` checks the plist text of `install --dry-run`, the skip of the map step on a fresh map, the parse of each `outcome:` line, a missing `outcome:` line as `blocked`, and that the tool list holds no `gh pr merge` and no `--force`. It runs no model. `scripts/test_preflight.py` checks the warning line.
- [ ] Live:

AT-5: The command reports each feature of the map
Flow: none: the test runs a command of the CLI, not the site.
When: the builder runs `bin/verify map stale` at the root of the worktree.
Then: the exit code is 0. The output has one line for each of Front door, Week report, Managers, Analyzer, Power rankings, Midseason report, and The Race, each a `fresh:` or a `stale:` line. It has the line `no globs: Weekly build`. The last line starts with `ok: 8 features,`.

AT-6: A source commit makes its feature stale
Flow: none: the test runs a command of the CLI, not the site.
When: the builder clones the worktree to a temp folder with `git clone`. In the clone, the builder adds one blank line to one file under `packages/sim/site/`, commits it, and runs `bin/verify map stale`. Do not push the commit.
Then: the output of the clone has the line `stale: The Race: 1 commits`, and no other `stale:` line that the run of AT-5 did not have.

AT-7: The install writes the right job
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/upkeep.mjs install --dry-run` at the root of the worktree.
Then: the output is a plist with the label `com.4thandgoal.upkeep`, `Weekday` 3, `Hour` 18, `Minute` 0, a `PATH` key, and the arguments `scripts/upkeep.mjs` and `run` under the path of the main checkout. The last line is `ok: dry run, no file written`.

AT-8: A fresh map calls no model
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/upkeep.mjs run --dry-run` at the root of the worktree, on a map where `bin/verify map stale` ends with `0 stale`.
Then: the output has the line `skip: map: 0 stale features`, and the last line is `ok: upkeep, 0 model calls`. `git worktree list` shows no path that holds `upkeep-map`.

AT-9: launchd starts the job
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/upkeep.mjs install --label com.4thandgoal.upkeep-test --run-args "--dry-run"`, then `launchctl kickstart gui/$(id -u)/com.4thandgoal.upkeep-test`, reads the log of that job, and runs `node scripts/upkeep.mjs uninstall --label com.4thandgoal.upkeep-test`.
Then: the log of the job ends with `ok: upkeep, 0 model calls`. After the uninstall, `node scripts/upkeep.mjs status --label com.4thandgoal.upkeep-test` prints `warning: the upkeep job is not loaded`.

AT-10: A forced map step makes a full pass of the feature map
Flow: none: the job drives each feature itself, through the skill `4ag:verify`.
When: the builder runs `node scripts/upkeep.mjs run --force --only map` at the root of the worktree, after 18:00 or with no other heavy run on the Mac.
Then: the log of the run ends with `outcome: clean` or with `outcome: changed` and a PR URL. The log holds no line with "requires approval". On `changed`, `gh pr diff <PR> --name-only` lists only paths under `.claude/plugin/skills/verify/`, and the PR is open and not merged. On `clean`, `git worktree list` shows no path that holds `upkeep-map`.

- [ ] Perf: The metric is the clock time of a run with no signal. The probe is `time node scripts/upkeep.mjs run --dry-run` on a fresh map. The baseline on `main` is 0 s, because no job exists. A time above 10 s fails, and one model call fails.

## PR-4: The corrections brief and the rules step

- [ ] Depends on: PR-3
- [ ] Files: `scripts/corrections.mjs`, `scripts/corrections.test.mjs`, `scripts/upkeep.mjs`, `scripts/upkeep.test.mjs`, `docs/adr/0045-a-weekly-job-runs-the-upkeep-skills.md`, `AGENTS.md`.
- [ ] Change: Add `scripts/corrections.mjs --since <date> --until <date>`, with the last 7 days as the default. It prints one line per correction: `fix PR: #<n> <title>` for a merged PR of a `bug-` branch, `red main: <date> <SHA>` for a failed run of `check.yml` on `main`, `FAIL comment: #<n> AT-<n>` for a FAIL of Brian in a PR comment, and `memory: <name>: <description>` for a feedback memory changed in the window. `--memory <folder>` sets the memory folder. The last line is `ok: <N> corrections`. Add the rules step to `scripts/upkeep.mjs run`, after the map step: on a brief with a line, it adds a worktree and runs `claude -p "/pstack:correct"` with the brief in the prompt, with the limits of the map step. The prompt tells the agent to prove each new check on a past mistake, to add its row to the rule table, to run `make check-fast`, and to name no league manager and no team. `--only rules` chooses the step. The ADR and the section "Rules and their checks" of `AGENTS.md` name the weekly run.
- [ ] Result: A mistake that agents repeat in one week gets a check in the next week, in a PR that Brian only merges.
- [ ] Unit: `scripts/corrections.test.mjs` checks the parse of each of the four sources from saved `gh` output and a temp memory folder, and the window edges. `scripts/upkeep.test.mjs` checks the skip of the rules step on an empty brief, and that the brief is in the prompt.
- [ ] Live:

AT-11: The brief lists the fix PRs and the red runs of a known week
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/corrections.mjs --since 2026-12-05 --until 2026-12-12` at the root of the worktree.
Then: the output has a line that starts with `fix PR: #164`, a line that starts with `fix PR: #158`, and at least one line that starts with `red main: 2026-12-11`. The last line starts with `ok:` and names 14 or more corrections.

AT-12: The brief lists a FAIL comment of Brian
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/corrections.mjs --since 2026-11-05 --until 2026-11-06` at the root of the worktree.
Then: the output has the line `FAIL comment: #11 AT-7`.

AT-13: A forced rules step ends with an honest outcome
Flow: none: the test runs a script, not the site.
When: the builder runs `node scripts/upkeep.mjs run --force --only rules` at the root of the worktree, after 18:00 or with no other heavy run on the Mac.
Then: the log of the run ends with `outcome: clean` or with `outcome: changed` and a PR URL. The log holds no line with "requires approval". On `changed`, the PR is open and not merged, its body names each mistake class with its proof on a past mistake, and its diff adds one row to the rule table of `AGENTS.md` for each new check.

- [ ] Perf: The metric is the clock time of the brief. The probe is `time node scripts/corrections.mjs`. The baseline on `main` is 0 s, because no script exists. A time above 30 s fails.

## What stays unproven

- No run measured a full pass of `maintain-verification-skill` on the feature map. AT-10 is the first one. The limit of 90 minutes is a guess.
- No run measured the load of a pass beside the work of Brian in the evening. The job takes the slots of `scripts/heavy_run.py` for each launch, and no more.
- No run showed a `stale:` line on the real history, because the map is 2 days old. The unit test and AT-6 show it on a made commit.
- The fixed `--allowedTools` list is not written. AT-10 and AT-13 fail on a denied command, so the builder finds the list by those runs.
- A weekly run uses the subscription limits of Brian. No run measured the tokens of one pass.
- The Mac must be awake at 18:00 on Wednesday. launchd starts a missed job at the next wake.
- A pstack update can change the text of the two skills. The job reads the installed version, and no check compares the texts.
- The rules step reads names and descriptions of local memory files, and the repo is public. The prompt forbids names of managers and teams, but no check reads the PR body.
- No run showed the Bun lane in the CI job `scripts`. The build of PR-1 is the first one.
- The job still calls the Python scripts `worktree.py`, `queue.py`, and `heavy_run.py` as child processes. This plan moves no old script to Node.
- `Weekly build` has no globs, so the stale signal never names it.

## Comments
