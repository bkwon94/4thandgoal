# Inventory 1: root and app instructions, docs/agents, Codex config

Repo: /Users/brian.kwon/repos/4thandgoal at 8d3145c3 (main). Read-only audit, 2026-12-07.
Classes: RESTATES, ENFORCED, ENFORCEABLE, JUDGMENT (CONCISE or VERBOSE), STALE.

## AGENTS.md (7277 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Three apps; each app has its own AGENTS.md | RESTATES | `apps/*/AGENTS.md` exist; `apps/site/src/readme-rule.test.ts` allows one AGENTS.md per app |
| Site build copies clients/<slug>/published into public/ | RESTATES | `apps/site/scripts/client-build.mjs`; also repeated in `apps/site/AGENTS.md` |
| Pipeline builds and publishes into clients/<slug>/published | RESTATES | `apps/pipeline/src/cornerstone/publish.py` docstring |
| apps/api imports the pipeline, deploys to Fly; run make help | RESTATES | `apps/api/Makefile` help target, `.github/workflows/deploy-api.yml` |
| One uv and one pnpm workspace, one lock file each | ENFORCEABLE | `scripts/test_lockfiles.py`: `git ls-files` holds only root `uv.lock` and `pnpm-lock.yaml` (today true) |
| Run uv sync --all-packages and pnpm install at root | JUDGMENT CONCISE | setup step; no check |
| Member runs with uv run --exact --package | RESTATES | `Makefile` `RUN`/`package-check` macros |
| Write output in STE (Style section) | JUDGMENT CONCISE | prose quality; a word-list lint is possible but weak |
| GLOSSARY.md one section per app plus workflow | RESTATES | `GLOSSARY.md` headings: Site, Pipeline, Client, Workflow language (also a Client section, not named here) |
| docs/adr one series; README maps old numbers | RESTATES | `docs/adr/README.md` |
| ADRs 0018-0021, 0026 set the flow; .scratch/one builds it | STALE | spec `one` is merged (memory one-workflow; flow in use since #11); "still merge to main" note is dead |
| No agent commits or pushes on main | ENFORCED (remote) | GitHub ruleset on `main` with check `verdict` (`docs/agents/codex.md` step 5). No local hook guard: `Makefile` and `.pre-commit-config.yaml` have no branch check |
| Spec branch named <slug> from main | ENFORCEABLE | `scripts/verdict.py` or a PR check: head branch of a spec PR equals a `.scratch/<slug>/` folder name |
| Ticket branch <slug>-<NN>, local, own worktree | JUDGMENT CONCISE | lives in `.claude/plugin/skills/implement/SKILL.md`; skill text restates it |
| Ticket merges with git merge --no-edit after check | RESTATES | `.claude/plugin/skills/implement/SKILL.md` |
| One squash PR from spec branch to main | ENFORCEABLE | GitHub repo setting "allow squash only"; check via `gh api repos/... --jq .allow_merge_commit` |
| Agent records evidence, gives no verdict | ENFORCED | `scripts/verdict.py` reads only `VERDICTS.md`; `scripts/test_verdict.py` |
| Judge gives PASS/FAIL/BLOCKED; check blocks merge | ENFORCED | `.github/workflows/verdict.yml`, `scripts/test_verdict.py` (TheVerdictRule: one_fail_fails, one_blocked_fails, missing, unknown) |
| Brian's FAIL comment overrides the Judge | ENFORCED | `scripts/verdict.py` + `scripts/fixtures/verdict/judge/comments-fail.json` |
| Weekly publish may push main, stages only three folders | ENFORCED | `apps/pipeline/tests/test_rule_publish.py` (rule id `publish/scope`) |
| Run the 4ag skills in order; Brian approves 2-4 | JUDGMENT CONCISE | workflow order; each skill already names its input |
| Each 4ag skill writes its named file | RESTATES | `.claude/plugin/skills/*/SKILL.md` |
| Brian posts no comment unless FAIL; verdict check rule | RESTATES | `.github/workflows/verdict.yml` header comment |
| Bug or small change uses 4ag:quick, up to five items | RESTATES | `.claude/plugin/skills/quick/SKILL.md`, ADR 0033 |
| Harness word table, Claude vs Codex | JUDGMENT VERBOSE | needed by skill text; 11 rows, ~2.3 KB; could move to a skill reference file loaded on demand |
| Skill files never name Skill tool or Agent tool | ENFORCED | `apps/pipeline/tests/test_rule_harness.py` (`TOOL_RULE`) |
| Never use fork for a fresh subagent | JUDGMENT CONCISE | no machine check |
| Codex model gpt-6-astra, reasoning high | JUDGMENT CONCISE | could move to `.codex/config.toml` profile |
| Codex counts skill when ~/.agents/skills/<name>/SKILL.md exists | RESTATES | `docs/agents/codex.md` steps 4 and 8 |
| Start Codex at main checkout root, never a worktree | RESTATES | `.codex/config.toml` header comment; `docs/agents/codex.md` step 2 |
| Tracker is local markdown, repo is public (ADR 0021) | RESTATES | `docs/agents/issue-tracker.md` intro |
| Tracker path, shared subfolders, new feature shape | RESTATES | `docs/agents/issue-tracker.md`; `TICKET_PATH` regex in `apps/site/src/tracker-rule.test.ts` |
| state.md lists open features; read it next | ENFORCED (content) | `apps/site/src/tracker-rule.test.ts`, `apps/pipeline/tests/test_rule_tracker.py`; the "read it next" part is JUDGMENT CONCISE |
| Flaky test: fix cause or delete; no rerun | ENFORCED | `scripts/retry_rule.py`, `scripts/test_retry_rule.py::test_the_configs_of_the_repo_pass` |
| retry_rule.py fails on Playwright, Bun, pytest retries | RESTATES | `scripts/retry_rule.py` docstring and regexes |
| prek hook runs make check-fast STAGED=1 | RESTATES | `.pre-commit-config.yaml` |
| Root script tests always run; staged paths pick members | RESTATES | `Makefile` `check-fast` comment and `scripts-lane` |
| Hook needs Node 24 first on PATH | ENFORCEABLE | `Makefile` `check-fast`: fail fast when `node -p process.versions.node` < 24; also `apps/site/package.json` engines says `>=22`, so it contradicts this claim |
| Never commit with --no-verify | JUDGMENT CONCISE | no local check can see a skipped hook; CI `make check` catches the effect |

## CLAUDE.md, apps/site/CLAUDE.md, apps/pipeline/CLAUDE.md (11 bytes each)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| File holds only @AGENTS.md | ENFORCED | `apps/pipeline/tests/test_rule_harness.py` (`harness/claude-md`) |

## apps/site/AGENTS.md (10077 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Title "Cornerstone site" | STALE | the site builds two clients (cpc, norcal) and the brand is 4thandgoal |
| Site builds one client named by CLIENT | RESTATES | `apps/site/scripts/client-build.mjs` |
| Renders public/<season>/week-NN/page.json | RESTATES | `apps/site/src/lib/data/` readers |
| Root AGENTS.md holds style, flow, tracker | JUDGMENT CONCISE | pointer |
| Install pnpm install; dev; build commands | RESTATES | `apps/site/package.json` scripts `dev`, `build`, `predev`, `prebuild` |
| prebuild checks client.toml, writes generated files | RESTATES | `package.json` `prebuild = node scripts/client-build.mjs` |
| pnpm test runs test:bun; needs generated files first | RESTATES | `package.json` `test`; `check:fast` builds client first |
| bun-test.mjs runs bun test --isolate on four roots | RESTATES | `apps/site/scripts/bun-test.mjs` lines 41-45 |
| --isolate semantics, preload, bunfig loads it | RESTATES | `apps/site/bunfig.toml` comments; `bun-test.mjs` comment |
| BUN_TEST_SHARD, timings file refresh | RESTATES | `bun-test.mjs` header lines 4-5; `scripts/test-scope.mjs` `shardArg` |
| BUN_TEST_BASE, FULL_SUITE_FILES, CI sets on PR | RESTATES | `scripts/test-scope.mjs` line 10; `.github/workflows/check.yml` line 64 |
| check:export / check:floor after build, same CLIENT | RESTATES | `package.json`; `scripts/check-export.mjs`, `scripts/check-floor.mjs` |
| test:floor needs Chromium and WebKit install | RESTATES | `package.json` `test:floor`; Playwright error names the install |
| Flow pick command and default base | RESTATES | `apps/site/scripts/flow-pick.mjs` |
| Smoke run viewports, ports, --no-api | RESTATES | `apps/site/e2e/smoke.ts`, `scripts/smoke.mjs`, `.claude/skills/verify/SKILL.md` |
| pnpm check runs fast, floor rules, each client build | RESTATES | `package.json` `check`, `check:browser`, `scripts/build-each-client.mjs` |
| CI runs pnpm check on every push | STALE (wording) | CI runs `make check-site-unit` and `make check-site-browser` in `.github/workflows/check.yml`, same commands split |
| typecheck runs next typegen then bun check --no-script | RESTATES | `package.json` `typecheck`; `scripts/typecheck.test.mjs` |
| PLAYWRIGHT_SHARD, 7 shards, shard reporter | RESTATES | `.github/workflows/check.yml` lines 99-114 |
| Lint: oxlint with root config, LINT_FILES | RESTATES | `package.json` `lint`; `.oxlintrc.json` |
| Format and format check, FMT_FILES | RESTATES | `package.json` `fmt`, `fmt:check`; `bunfig.toml` |
| .bun-version pins Bun; needs 1.4.5 | RESTATES | `.bun-version` = 1.4.5; CI installs it |
| check:fast: client build then four lanes, worker counts | RESTATES | `package.json` `check:fast`; `bun-test.mjs` `workerCount`; `Makefile` `HOOK_TEST_WORKERS = 3` |
| Each site test runs on bun test, no Vitest | ENFORCED (partly) | no `vitest` dep in any `package.json`, so an import fails. Lint ban is ENFORCEABLE in `.oxlintrc.json` `no-restricted-imports` |
| Rule 1: mock, spyOn, mock.module replace vi | RESTATES | follows from no Vitest; `bun:test` API |
| Rule 2: app tests use stubGlobal, stubEnv of test/stubs.ts | ENFORCEABLE | oxlint `no-restricted-syntax` on `globalThis.x =` and `process.env.X =` in `apps/site/**/*.test.ts` |
| Rule 3: package test imports nothing from app | ENFORCEABLE | oxlint `no-restricted-imports` override for `packages/*/site/**/*.test.ts` banning `apps/site` and `@/` paths |
| Rule 4: restore nothing by hand | ENFORCEABLE | lint: ban `mockRestore`/`restoreAllMocks` in test files |
| Rule 5: spies and stubs in beforeEach, not top level | ENFORCEABLE | design lint rule: `spyOn`/`stubGlobal` call at module scope fails |
| Rule 6: resetModules for env-at-load modules | JUDGMENT CONCISE | needs knowledge of which module reads env at load |
| Rule 7: setSystemTime, setDefaultTimeout | JUDGMENT CONCISE | API pointer |
| Rule 8: run pnpm test:bun in full before merge | ENFORCED | CI `make check-site-unit` runs it; `check.yml` |
| Preload unmounts renders; handles AbortError | RESTATES | `apps/site/test/preload.ts` |
| Menu sheet tests call stubPhone | JUDGMENT CONCISE | `apps/site/test/phone.ts` exists; when to call is a judgment |
| Need for real jsdom goes to Brian | JUDGMENT CONCISE | escalation rule |
| Preload fetch rejects non-localhost hosts | RESTATES | `apps/site/test/preload.ts` |
| network-leak-check.mjs fails on live-API request | ENFORCEABLE | script exists but no caller: not in `package.json`, `Makefile`, or `.github/workflows`. Add it to `check:fast` |
| Five happy-dom browser fixes, dom.test.ts proves | ENFORCED | `apps/site/test/dom.test.ts` |
| Never jest.useFakeTimers with Framer Motion | ENFORCEABLE | lint: a test file that imports `framer-motion` or renders a motion part bans `useFakeTimers` |
| Never spy on the storage object itself | ENFORCEABLE | lint: ban `spyOn(localStorage` and `spyOn(sessionStorage` |
| happy-dom differences: matchMedia, IO, animate, isolate | JUDGMENT VERBOSE | ~1.4 KB of facts an agent needs only when a test fails; move to a comment in `test/preload.ts` |
| Hook does not run pnpm install; new worktree needs it | JUDGMENT CONCISE | could be ENFORCEABLE: `Makefile` check-fast prints a fix when `apps/site/node_modules` is missing |
| Pipeline owns schema; change schema and writer together | ENFORCEABLE | contract test: pipeline writes fixture JSON, `packages/*/site/schema` parse it; only `packages/sim/site/schema/sim.test.ts` exists |
| Never edit a GENERATED file | RESTATES | `.gitignore` line 15 ignores `apps/site/src/generated/`; `client-build.mjs` line 507 deletes and rewrites it each build |
| Component reads no file, env, config (ADR 0012) | ENFORCED | `apps/site/src/component-rule.test.ts` |
| Package README headings Knows, Ports, Does not do | ENFORCED | `apps/site/src/readme-rule.test.ts`, `apps/pipeline/tests/test_rule_readmes.py` |

## apps/pipeline/AGENTS.md (2590 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Builds weekly report for Cornerstone league | STALE | two clients now (cpc, norcal); `clients/` folder |
| Reads Sleeper, writes chapters and page data | RESTATES | `apps/pipeline/src/cornerstone/` modules |
| GLOSSARY names prose chapter "Prose block" | RESTATES | `GLOSSARY.md` line 287 |
| Run in apps/pipeline; make help for list | RESTATES | `apps/pipeline/Makefile` `help` |
| make install; root uv.lock | RESTATES | `apps/pipeline/Makefile` `install` |
| make check; hook runs check-fast | RESTATES | `apps/pipeline/Makefile` `check`, `check-fast` |
| make build CLIENT WEEK | RESTATES | `apps/pipeline/Makefile` `build: need-client need-week` |
| make publish commits three folders, pushes main | RESTATES | `apps/pipeline/Makefile` `publish`; `publish.py` |
| Local API on 8080 via make -C ../api api | RESTATES | `apps/api/Makefile` line 45 |
| Six pipeline steps, fetch to publish | RESTATES | `apps/pipeline/src/cornerstone/cli.py` build path |
| state.md lists open features; read it | RESTATES | root `AGENTS.md` "Where the work sits" (duplicate) |
| Nothing publishes without cornerstone publish | STALE | `cornerstone midseason-publish` also commits and pushes (`publish.py` line 137, `Makefile` `midseason-publish`); `make push` pushes main |
| No other command or script pushes the site | STALE | same evidence; `apps/pipeline/Makefile` `push` target runs `git push origin main` |
| pytest skips live tests by default | RESTATES | `apps/pipeline/pyproject.toml` `addopts = "-m 'not live'"` |
| live marker calls real API; run -m live | RESTATES | `pyproject.toml` `markers` |
| Run make check before merge | ENFORCED | CI `make check-pipeline-*` in `check.yml` |
| Name rule test tests/test_rule_<topic>.py | RESTATES | `apps/pipeline/Makefile` `rules: ... $(wildcard tests/test_rule_*.py)` |
| House style STE | RESTATES | root `AGENTS.md` Style (duplicate) |
| Issue tracker pointer | RESTATES | root `AGENTS.md` Tracker (duplicate) |
| Triage labels: five default names unchanged | STALE | `docs/agents/triage-labels.md` has seven tracker labels; `scripts/queue.py` has nine statuses |
| Domain docs single-context pointer | RESTATES | root `AGENTS.md` Records (duplicate) |

## .codex/config.toml (1940 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Profile 4ag default; approval never | RESTATES | the config keys themselves (it is code) |
| Why comments: sandbox, absolute path, prek caches | JUDGMENT CONCISE | rationale; keep |
| .git write path names ~/repos/4thandgoal | ENFORCEABLE | `apps/pipeline/tests/test_rule_harness.py`: the grant path equals the main checkout path of `git worktree list` |
| Ruleset, skill text, hook keep agents off main | STALE (partly) | no hook guard against main in `Makefile` or `.pre-commit-config.yaml` |

## docs/agents/codex.md (7004 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| One-time manual setup by Brian, in order | JUDGMENT CONCISE | runbook frame |
| Step 1: trust project; codex doctor check | JUDGMENT CONCISE | manual, outside repo |
| Step 2: start at main root; $ skill picker | RESTATES | root `AGENTS.md`; `.codex/config.toml` comments |
| Restart Codex after skill change | JUDGMENT CONCISE | tool fact |
| Step 3: copy config before codex-flow merge | STALE | codex-flow merged as 7a9bc341 (#39); `.codex/config.toml` and `.agents/skills/` are tracked on main |
| Step 4: link research skill, version 1.3.1 | ENFORCEABLE | `scripts/doctor.py`: `test -f ~/.agents/skills/research/SKILL.md`; not CI, a local doctor |
| Step 5: GitHub ruleset values and gh checks | ENFORCEABLE | `scripts/doctor.py` runs the two `gh api` checks and asserts `main active`, `verdict`, actor 5 |
| Step 6: remove stale files after the merge | STALE | one-time cleanup after codex-flow merge, done |
| Step 7: turn off cached plugin, cpc@cpc-local | JUDGMENT CONCISE | user config outside repo; doctor can check count 1 per skill |
| Step 8: link diagnosing-bugs | ENFORCEABLE | same doctor check as step 4 |

## docs/agents/domain.md (1531 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Read GLOSSARY.md and docs/adr before work | RESTATES | root `AGENTS.md` Records |
| README maps old numbers | RESTATES | `docs/adr/README.md` |
| Pipeline has no glossary or ADR folder | RESTATES | true: only `apps/pipeline/docs/runbook-site-api.md` exists |
| File tree with ADR 0001 and 0002 | RESTATES | `git ls-files docs/adr` (44 files); tree is a partial copy |
| Use glossary terms, not synonyms | JUDGMENT CONCISE | an "Avoid" word lint is ENFORCEABLE on `.scratch` titles, low value |
| Missing term: reconsider or note for grill-with-docs | JUDGMENT CONCISE | |
| Flag ADR conflicts explicitly | JUDGMENT CONCISE | |

## docs/agents/folder-move.md (6321 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Whole runbook: move cpcfantasyfootball to 4thandgoal | STALE | `.scratch/rebrand/issues/03-*.md` has `**Status:** done`; `~/repos/cpcfantasyfootball` is gone; repo runs at `~/repos/4thandgoal` |
| Not on Tuesday; close sessions first | STALE | same |
| Steps 1-9 with shell commands and checks | STALE | same; 9 steps, ~5.5 KB |

## docs/agents/issue-tracker.md (7946 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Tracker is .scratch, not GitHub Issues (ADR 0021) | RESTATES | root `AGENTS.md` Tracker |
| One feature per directory; issues/<NN>-<slug>.md | ENFORCED (partly) | `TICKET_PATH` in `apps/site/src/tracker-rule.test.ts`; NN format is ENFORCEABLE there |
| Status line near top; role strings | ENFORCED | `apps/pipeline/tests/test_rule_tracker.py` `STATUSES` set |
| Comments under ## Comments | ENFORCEABLE | tracker rule: a closed ticket has a `## Comments` heading |
| Blocked by: NN names same-folder ticket | ENFORCEABLE | tracker rule: each `Blocked by:` number resolves to a file in the same `issues/` |
| Old shape: PRD.md and issues/ | RESTATES | `.scratch/*` layout |
| Nine shared features with site/ and pipeline/ | RESTATES | all nine folders have both subfolders (checked) |
| Relative refs stay in own subfolder | JUDGMENT CONCISE | |
| New shape: MAP, decisions, PRD, ACCEPTANCE, issues, EVIDENCE, evidence/, VERDICTS | RESTATES | `.claude/plugin/skills/plan`, `to-spec`, `to-acceptance`, `implement` SKILL.md files |
| Decision kind grill/research/prototype/spec | RESTATES | `scripts/queue.py` `DECISION_KINDS` |
| VERDICTS committed alone, one per round | ENFORCEABLE | `scripts/verdict.py`: the commit that touches `VERDICTS.md` touches no other path |
| Queue is Todoist; tracker is record (ADR 0032) | JUDGMENT CONCISE | |
| Who owns what; git wins on conflict | RESTATES | `scripts/queue.py` push/pull logic and `scripts/test_queue.py` |
| Status labels list, done/wontfix | RESTATES | `scripts/queue.py` lines 25-33 |
| Key line 4ag: <path> | RESTATES | `scripts/queue.py`; `scripts/test_queue.py` |
| queue.py subcommands; add sections; td fail exits 0 | RESTATES | `scripts/queue.py` `ADD_SECTIONS` line 425, argparse |
| Quick file paths bugs/ and quick-wins/ | RESTATES | `scripts/queue.py` `QUICK_SECTIONS` line 74 |
| Quick file gets no state.md row | ENFORCED | tracker rule matches only `issues/`; `test_rule_tracker.py` line 206 fixture |
| Quick file template | JUDGMENT VERBOSE | ~0.7 KB; also in `.claude/plugin/skills/quick/SKILL.md`. Header fields are ENFORCEABLE by a quick-file rule |
| State file columns and open-ticket definition | ENFORCED | `apps/site/src/tracker-rule.test.ts`, `apps/pipeline/tests/test_rule_tracker.py` (both pass now) |
| in-review only on spec branch; done before push | ENFORCEABLE | `scripts/verdict.py` or PR check: no tracked ticket on the PR head has `Status: in-review` |
| Close comment four lines incl. files read | JUDGMENT CONCISE | format could be a lint; content is judgment |
| Close comment updates state.md same commit | ENFORCED | tracker rules fail the commit when the row is stale |
| Folder listed three times becomes README | JUDGMENT CONCISE | |
| "publish to tracker" and "fetch ticket" mappings | JUDGMENT CONCISE | adapter text for generic skills |

## docs/agents/state.md (1358 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| One row per feature with open ticket | ENFORCED | `apps/site/src/tracker-rule.test.ts` (10 pass), `test_rule_tracker.py` |
| Next ticket is the lowest open number | ENFORCEABLE | add to tracker rule: Next ticket number equals min open ticket number |
| Close comment updates file same commit | ENFORCED | tracker rules |
| App column values; shared feature rows | ENFORCED | `test_rule_tracker.py` `APPS` |
| The table rows | RESTATES | data held by the tracker rules |
| Hold: publish by hand before week 9 publish | STALE | week 9 published 2026-11-10; week 11 live 2026-11-24 |

## docs/agents/triage-labels.md (2657 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Five canonical roles map to same strings | RESTATES | `scripts/queue.py` `TRIAGE_STATUSES` |
| in-review and blocked meanings | RESTATES | `docs/agents/issue-tracker.md` state file section (duplicate) |
| Queue label equals status name | RESTATES | `scripts/queue.py` `FLOW_LABELS` |
| queue.py reads and writes labels via key line | RESTATES | `scripts/queue.py`; `issue-tracker.md` (duplicate) |
| Status table: who sets it, task state | RESTATES | `scripts/queue.py` `CLOSED_STATUSES`, push/pull |
| Use table label when skill names a role | JUDGMENT CONCISE | adapter line |
| Edit right-hand column to match your vocabulary | STALE | template text from the upstream skill; the column is fixed by `queue.py` |

## Totals

R = RESTATES, E = ENFORCED, EA = ENFORCEABLE, J = JUDGMENT, S = STALE. Delete share is rough: R + E + S bytes, plus EA bytes once the check exists.

| file | bytes | R | E | EA | J | S | delete share |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AGENTS.md | 7277 | 16 | 7 | 4 | 9 | 1 | ~45% (keep harness table, flow order, STE line) |
| CLAUDE.md x3 | 33 | 0 | 3 | 0 | 0 | 0 | 0% (the import line is required) |
| apps/site/AGENTS.md | 10077 | 24 | 6 | 8 | 7 | 2 | ~75% (Commands block and preload facts) |
| apps/pipeline/AGENTS.md | 2590 | 15 | 1 | 0 | 0 | 5 | ~85% |
| .codex/config.toml | 1940 | 1 | 0 | 1 | 1 | 1 | ~5% (it is config; one stale comment) |
| docs/agents/codex.md | 7004 | 1 | 0 | 3 | 4 | 2 | ~35% now; ~90% with a doctor script |
| docs/agents/domain.md | 1531 | 4 | 0 | 0 | 3 | 0 | ~55% |
| docs/agents/folder-move.md | 6321 | 0 | 0 | 0 | 0 | 3 | 100% |
| docs/agents/issue-tracker.md | 7946 | 11 | 4 | 5 | 6 | 0 | ~50% |
| docs/agents/state.md | 1358 | 1 | 3 | 1 | 0 | 1 | ~35% of prose (table stays, it is data) |
| docs/agents/triage-labels.md | 2657 | 5 | 0 | 0 | 1 | 1 | ~85% |
| **all** | **48734** | **78** | **24** | **22** | **31** | **16** | **~60% (~29 KB)** |

## Top 10 ENFORCEABLE claims

1. Node 24 for the hook. Check: `Makefile` `check-fast` exits with a fix line when Node < 24; set `apps/site/package.json` engines to `>=24`. Shrinks root `AGENTS.md`. It also fixes a contradiction (engines says `>=22`).
2. Network leak. Check: add `node scripts/network-leak-check.mjs` to `check:fast` or CI; the script has no caller today. Shrinks `apps/site/AGENTS.md`.
3. Site test rules 2-5. Check: oxlint rules in `.oxlintrc.json` for `apps/site/**/*.test.ts` and `packages/*/site/**/*.test.ts`: ban direct `globalThis`/`process.env` writes, app imports from package tests, `mockRestore`, and module-scope `spyOn`. Shrinks `apps/site/AGENTS.md` (~1 KB).
4. Test traps. Check: lint bans `useFakeTimers` in files that import `framer-motion`, and `spyOn(localStorage|sessionStorage`. Shrinks `apps/site/AGENTS.md`.
5. Schema and writer move together. Check: contract test in each `packages/*/python/tests` writes fixture JSON that the TS schema of `packages/*/site/schema` parses. Shrinks `apps/site/AGENTS.md`.
6. No in-review ticket reaches main. Check: `scripts/verdict.py` fails when the PR head holds `Status: in-review`. Shrinks `docs/agents/issue-tracker.md` and `triage-labels.md`.
7. Tracker refs. Check: extend `tracker-rule.test.ts`: `issues/NN-slug.md` format, each `Blocked by: NN` resolves, Next ticket is the lowest open number. Shrinks `issue-tracker.md` and `state.md`.
8. Codex setup doctor. Check: `scripts/doctor.py` runs the skill-link tests and the two `gh api` ruleset checks. Shrinks `docs/agents/codex.md` (~4 KB).
9. Local main guard. Check: prek hook step fails a commit when `git branch --show-current` is `main`, except the publish paths. Makes the `.codex/config.toml` comment true; shrinks root `AGENTS.md` flow step 1.
10. One lock file per workspace. Check: `scripts/test_lockfiles.py` asserts `git ls-files` holds only root `uv.lock` and `pnpm-lock.yaml`. Shrinks root `AGENTS.md`.
