# 4thandgoal

This repo holds three apps. The site and the pipeline each have an AGENTS.md with its own commands and rules. Read the one for the app you change.

- `apps/site/` is the Next.js site. Its build copies `clients/<slug>/published/` of one client into `public/` and renders each `page.json` and its images.
- `apps/pipeline/` is the Python pipeline. It builds each week and publishes it into `clients/<slug>/published/`.
- `apps/api/` is the API of the trade analyzer. It imports the pipeline and deploys to Fly. Run `make help` in it.

The root holds one uv workspace and one pnpm workspace.
Run `uv sync --all-packages` at the root and `pnpm install` in `apps/site/`, which pins the pnpm version. A member runs with `uv run --exact --package <name>`.

## Style

Write all output in Simplified Technical English. Rules: `~/.claude/rules/communication/simplified-technical-english.md`. Active voice, present tense, one instruction per sentence, 20 words or fewer, no `-ing` as a verb, plain words. Code, technical names, and quoted output are exempt.

## Records

- `GLOSSARY.md` holds the terms of both apps, one section per app, and the workflow terms. Each term has one meaning.
- `docs/adr/` holds one ADR series for both apps. `docs/adr/README.md` maps each old app number to its new number.

## The flow

ADR 0042 sets the flow. It supersedes ADRs 0019 to 0021, 0026, and 0033 in part.

1. `main` is the record branch.
2. A feature has one plan file, `.scratch/<feature>/PLAN.md`, with one section per PR.
3. Each section gets one branch, one worktree, and one PR to `main`. A PR stacks on another PR only when its Depends on box names it.
4. The branch is `<feature>` for a plan with one section, and `<feature>-pr-<n>` for section `PR-<n>` of a plan with more.
5. An agent records the evidence of each test `AT-<n>` of a Live box. The agent gives no test verdict.
6. A fresh subagent, the Judge, gives PASS, FAIL, or BLOCKED for each test in `VERDICTS.md`. A check blocks the merge until each test has PASS. A FAIL from Brian in a PR comment overrides the Judge (ADR 0026).
7. Brian merges each PR as a squash merge. No agent merges.

The repo plugin `4ag` takes an idea to a green PR. Brian gives one go, on the plan file.

1. `4ag:plan <outcome statement>` writes the plan file. It settles each open question by a run, and stops for the go of Brian.
2. `4ag:build <feature>` builds each section in its own worktree, records the evidence, runs the smoke run and the Judge, and opens one PR per section. It never merges.
3. Brian posts no comment unless he gives a FAIL. `4ag:babysit <PR number>` does one round per run. The check `verdict` passes when each test has PASS from the Judge and no FAIL from Brian, and Brian merges.

A bug or a small change skips the plan. Run `4ag:fix <description or queue task>` instead. It opens one green PR with the red and green proof in its body. It has no Judge and no check `verdict`, and it never merges.

## Tracker

The tracker is local markdown in `.scratch/<feature>/` at the root, for both apps (ADR 0021). See `docs/agents/issue-tracker.md`.
A new feature has one plan file, `.scratch/<feature>/PLAN.md`. Old features keep their shape.

## Where the work sits

`docs/agents/state.md` lists each old feature with an open ticket, its next ticket, and its blocker.
A plan feature has no row there. Its open PRs show where it sits: run `gh pr list`.

## Upkeep

A launchd job runs `node scripts/upkeep.mjs run` each day at 18:00 (ADR 0046). It runs a pstack upkeep skill only on a signal, and it never merges.
Brian installs it one time in the main checkout with `node scripts/upkeep.mjs install`. `node scripts/upkeep.mjs status` checks it.

## Rules and their checks

Each rule has a check that fails on a break. When Brian corrects an agent, add the rule and its check here in the same change.
`/pstack:reflect` reviews one session. `/pstack:correct` holds a repeated mistake with a check and adds its row to this table.
The upkeep job runs `/pstack:correct` each day at 18:00 on the brief of `node scripts/corrections.mjs` (ADR 0046). Brian merges its PR.

| Rule | Check |
| --- | --- |
| A git child process drops each `GIT_*` variable of the hook. | `scripts/git_env_rule.py` |
| A browser test adds no fixed wait. | The lint rule `design/e2e-no-fixed-wait` |
| A browser test calls no `waitForFunction` on `performance.now()` or `Date.now()`. It records the state inside the page. | The lint rule `design/e2e-no-fixed-wait` |
| `scripts/worktree.py` runs `pnpm install` in the folder that pins the pnpm version. | `scripts/test_worktree.py` |
| A Python test reads no live file of a real client. | `scripts/live_data_rule.py` |
| Each route folder that a client builds has a flow. | `apps/site/scripts/flow-pick.test.mjs` |
| No config sets a retry. | `scripts/retry_rule.py` |
| No Makefile, workflow, or recipe of the verify map names a season year. `docs/agents/new-season.md` lists the steps of a new season. | `scripts/season_year_rule.py` |
| A recipe of the verify map names no week number. It uses `<week>`, `<week-1>`, or `<week-2>`. | `bin/verify map check` |
| The feature map of `4ag:verify` in `verify-map/` follows the feature entry contract. | `bin/verify map check` |
| The copy never says "rival". It says "manager" or "another manager". | The property `noRivalOrInternalNameText` of `bin/verify property-run` |
| The copy never says an internal name: Jev, Advisor, Finder, or front door. | The property `noRivalOrInternalNameText` of `bin/verify property-run` |
| A new script under `scripts/` or `bin/` is a `.mjs` file that Node runs, with a `bun:test` test beside it, not Python. | `scripts/python-rule.mjs` and `scripts/script-test-rule.mjs` |
| Python code holds no comment. It may hold a lint or type directive, a shebang, and one line "# WARNING: <text>" about an outside tool. | `apps/pipeline/tests/test_rule_comments.py` |
| Each row of this table names a check that exists. | `scripts/rule-table-rule.mjs` |
| A site package imports only the design and the league packages. | `apps/site/src/package-boundary-rule.test.ts` |
| A PR merges only into `main`. A stacked PR gets its base changed to `main` after its parent merges. | The status verdict fails on a PR to another base: `scripts/pr-base.mjs` in `.github/workflows/verdict.yml` |
| Site code and root `.mjs` scripts hold no comment, except a one-line `// WARNING:` about an outside tool. | The lint rule `landmines/no-comments` |
| A Then line of a plan test that says what `main` does has a When line that records `evidence/AT-<n>/main/`. | The rule plan/main-evidence of `scripts/plan_file_rule.py` |
| Only `league/parse.py` pairs the raw Sleeper rows by `matchup_id`. A playoff week pairs by the game of the bracket. | `scripts/matchup-pair-rule.mjs` |

## Flaky tests

A flaky test gets a fix of its cause, or a delete with the reason in the commit. A second run is never the fix.

## Commits

The prek hook runs `make check-fast STAGED=1` before each commit.
Never commit with `--no-verify`.
