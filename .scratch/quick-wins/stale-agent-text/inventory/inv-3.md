# Inventory 3: the 4ag workflow skills (review, retro, plan, to-spec, to-acceptance, to-tickets) and verify

Scope note: `.agents/skills/*` holds no copies. Each entry is a symlink into `.claude/plugin/skills/<name>` or `.claude/skills/verify`. `apps/pipeline/tests/test_rule_harness.py` (`test_each_skill_has_a_symlink_that_resolves_to_it`) enforces the 4ag links. The `verify` link has no check (the rule covers only `.claude/plugin/skills`). The bytes count once.

Shared block: six of the seven SKILL.md files repeat the same "The queue" paragraph (about 260 bytes each, about 1.5 KB in total).

## .claude/plugin/skills/review/SKILL.md (5750 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| One run is one feedback round | JUDGMENT | CONCISE |
| Agent never writes a Test verdict; Judge does | ENFORCED (partly) | `scripts/verdict.py` + `.github/workflows/verdict.yml` check VERDICTS.md shape and SHAs; who wrote it is not checked |
| Brian FAIL in PR comment overrides Judge | ENFORCED | `scripts/verdict.py` `brian_fails`, rule `verdict/brian-fail`; `scripts/test_verdict.py` |
| Queue call fails with warning and exit 0 | RESTATES | `scripts/queue.py:783` (`print warning, return 0`); `scripts/test_queue.py` `test_a_failed_push_warns_in_one_line_and_exits_0` |
| Start with `queue.py sweep` | ENFORCEABLE | `scripts/test_skill_text.py`: each 4ag SKILL.md "The queue" section has `queue.py sweep` (only retro has this test) |
| Check skills `tdd`, `agent-browser` present | ENFORCEABLE | a preflight script `scripts/skill_preflight.py <skill>` reads a `requires:` frontmatter list |
| Run `gh auth status`; stop on fail | ENFORCEABLE | same preflight script runs `gh auth status` |
| PR must be open with base main | ENFORCEABLE | `scripts/review_round.py` fetches `gh pr view` and exits non-zero |
| Find or add the worktree of the Spec branch | ENFORCEABLE | same script runs `git worktree list`/`add` and the setup of `implement/build.md` |
| `git pull --ff-only`; read PRD and ACCEPTANCE | JUDGMENT | CONCISE |
| Select threads unresolved with no agent marker | ENFORCEABLE | `scripts/review_round.py` returns the action list from the GraphQL and REST output |
| Select PR comments after last round comment | ENFORCEABLE | same script |
| Run `verdict.py` for offenses | RESTATES | `scripts/verdict.py` CLI (`--verdicts --evidence --comments --owner`, lines 256-267) |
| Run `make check-fast BASE=main` before push | ENFORCED | prek hook `.pre-commit-config.yaml` runs `make check-fast STAGED=1` per commit; CI `check.yml` |
| CI check `Check` runs full check after push | RESTATES | `.github/workflows/check.yml` (`name: Check`) |
| Plain push; no force, no squash, no --no-verify | ENFORCEABLE | branch protection (no force-push) + a Claude Code PreToolUse hook that blocks `--force` and `--no-verify` |
| Reply ends with agent marker | ENFORCEABLE | `review_round.py reply` appends `AGENT_MARKER` from `scripts/verdict.py:28` |
| Round comment: "Feedback round n", lines, marker | ENFORCEABLE | `review_round.py` builds the body; the round number comes from the last marker comment |
| Action table: change request, question, conflict | JUDGMENT | VERBOSE (10 rows; 4 rows point to other skills) |
| FAIL from Brian: fix, evidence, fresh Judge | JUDGMENT | VERBOSE; the "fresh Judge" part is ENFORCED by SHA lines (`verdict/stale-evidence`) |
| A PASS stays valid after a correction commit | RESTATES | `scripts/verdict.py` checks only ACCEPTANCE and EVIDENCE SHAs, not head |
| Record new evidence only for fixed tests | JUDGMENT | CONCISE |
| Each round one commit "Record the Test verdicts of the Judge" | ENFORCEABLE | commit-msg check on commits that touch only VERDICTS.md |
| Run Judge after last EVIDENCE.md change | ENFORCED | `verdict/stale-evidence` in `scripts/verdict.py:38` |
| Never write `AT-n: PASS` or "Test verdicts" in a comment | ENFORCED (partly) | `verdict.py` reads only comments by `--owner`; an agent comment under Brian's login is not caught. ENFORCEABLE: `review_round.py reply` refuses a body that matches `VERDICT_LINE` |
| Brian resolves threads, agent does not | ENFORCEABLE | PreToolUse hook blocks `resolveReviewThread` in `gh api graphql` |
| Leave tracker; set no ticket done | ENFORCEABLE | `review_round.py` diff guard: fail if a `Status: done` line appears in the round diff |
| Status change: run `queue.py push` | ENFORCEABLE | post-commit hook runs `queue.py push` for each changed ticket |
| Round done when each item has reply | JUDGMENT | CONCISE |

## .claude/plugin/skills/review/github.md (3096 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| GraphQL query for review threads | ENFORCEABLE | move into `scripts/review_round.py threads` |
| REST query for review bodies | ENFORCEABLE | same script |
| Paginated PR comments to comments.json | ENFORCEABLE | same script |
| Last round comment rule and round number | ENFORCEABLE | same script |
| `verdict.py` command line | RESTATES | `scripts/verdict.py` argparse |
| Meaning of each `verdict/*` rule | RESTATES | `scripts/verdict.py` offense text has a `fix` per rule (lines 130-218) |
| Brian never needs to post PASS | RESTATES | `scripts/verdict.py` `brian_fails` flags only FAIL and BLOCKED |
| Write each file in scratch outside repo | JUDGMENT | CONCISE |
| Reply commands for thread, comment, round | ENFORCEABLE | `review_round.py reply --thread <id> | --comment` |
| Evidence link shape `blob/<sha>/.../AT-n/` | ENFORCEABLE | `review_round.py link AT-n` prints it |

## .claude/plugin/skills/retro/SKILL.md (10448 B)

`scripts/test_retro_skill.py` checks that this text exists (21 tests). It checks the text, not the behavior. Those tests pin the prose, so a delete must also change the tests.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Retro reviews one run; finds struggles; proposes fixes | JUDGMENT | CONCISE |
| Only Brian starts a Retro | JUDGMENT | CONCISE; `test_no_other_part_of_quick_or_implement_names_retro` ENFORCES that other skills only name it at the end |
| Retro writes no repo file, no branch | ENFORCEABLE | Stop hook: `git status --porcelain` and `git branch` unchanged since start |
| Queue block (sweep, exit 0) | RESTATES | `scripts/queue.py:783`; text pinned by `test_retro_starts_with_the_merge_sweep` |
| Check skill `writing-for-agents`; stop if missing | ENFORCEABLE | preflight script with `requires:` frontmatter |
| `gh auth status` | ENFORCEABLE | preflight script |
| Read ADR 0033 and GLOSSARY Workflow | JUDGMENT | CONCISE |
| Invocation table of four inputs | ENFORCEABLE | `scripts/retro_run.py <arg>` resolves branch, worktree, PR (pinned by `test_retro_takes_four_inputs...`) |
| Step 1: branch prefix bug-/win- means quick run | ENFORCEABLE | same script; prefix rule also in `scripts/queue.py` QUICK_SECTIONS |
| Step 2: read record files and CI runs | ENFORCEABLE | `retro_run.py record` prints file list and `gh run list` red ids |
| Name each record file and CI run | JUDGMENT | CONCISE |
| Step 3: Claude log folder naming rule | ENFORCEABLE | `retro_run.py logs` computes `~/.claude/projects/<path with / and . as ->` |
| grep logs by branch, filter by time window | ENFORCEABLE | same script |
| "No log matched the run." | ENFORCEABLE | same script prints it |
| Step 4: stage times from log timestamps | ENFORCEABLE | `retro_run.py times` prints `<stage>: <minutes> min` and Total |
| Stage line shape `<stage>: <minutes> min` | ENFORCEABLE | output of the same script |
| Step 5: load `writing-for-agents` | JUDGMENT | CONCISE |
| Look for struggle moments in logs | JUDGMENT | CONCISE |
| Copy full UTC timestamp; never label local | ENFORCEABLE | `retro_run.py moments` greps retries and red checks with timestamps |
| Drop candidate with no moment | JUDGMENT | CONCISE |
| Read Makefile, scripts, rule tests before a check | JUDGMENT | CONCISE |
| Category table (7 rows) | JUDGMENT | VERBOSE but load-bearing |
| Never propose a rule in AGENTS.md or CLAUDE.md | ENFORCED (partly) | `test_rule_harness.py` `test_each_claude_md_holds_only_the_agents_import` covers CLAUDE.md only |
| Step 6: numbered list, severity order, wait | JUDGMENT | CONCISE |
| Section choice per ADR 0033 four rules | JUDGMENT | CONCISE |
| Step 7: inline Python manager-name check | ENFORCEABLE | move into `scripts/queue.py add`: refuse a title or description that matches a name in `clients/*/data/**/users.json` |
| File only with `queue.py add` | RESTATES | `scripts/queue.py` `add`, `ADD_SECTIONS` (line 425) |
| Section must be Bugs, Quick Wins, Ideas | ENFORCED | `scripts/queue.py:835`; `test_an_add_of_a_bad_section_prints_one_warning...` |
| The rules (4 bullets) | RESTATES | repeat of steps 5-7 above |
| The end: report stage times and tasks | JUDGMENT | CONCISE |

## .claude/plugin/skills/plan/SKILL.md (5062 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Map of fog, decision tickets, one per session | JUDGMENT | CONCISE |
| A bug goes to `4ag:quick` | JUDGMENT | CONCISE |
| Decision ticket writes no product code | ENFORCEABLE | Stop hook: diff on the Spec branch touches only `.scratch/<slug>/`, `docs/adr/`, `GLOSSARY.md` |
| Queue block | RESTATES | `scripts/queue.py:783` |
| Check skills grilling, domain-modeling, research, prototype | ENFORCEABLE | preflight script |
| Read issue-tracker.md and GLOSSARY Workflow | JUDGMENT | CONCISE |
| Invocation table (3 rows) | JUDGMENT | CONCISE |
| Never answer for Brian | JUDGMENT | CONCISE |
| Outcome statement has two parts | JUDGMENT | CONCISE |
| Grill breadth first: app, seam, glossary | JUDGMENT | CONCISE |
| Slug: 2 to 4 lowercase hyphen words, folder absent | ENFORCEABLE | `scripts/new_spec.py <slug>` asserts regex `^[a-z]+(-[a-z]+){1,3}$` and no `.scratch/<slug>/` |
| `git worktree add ... -b <slug> main` | ENFORCEABLE | same script runs it |
| Write MAP.md in formats.md shape | ENFORCEABLE | `test_rule_tracker.py`: each tracked MAP.md has the four headings and an `App:` line |
| Decision ticket path `<NN>-<kind>-<slug>.md` | ENFORCEABLE | tracker rule: path regex, kind in {grill, research, prototype, spec} |
| Do not add a state.md row at stage 1 | ENFORCED | `test_rule_tracker.py` STALE_RULE: a row with no open ticket fails |
| Commit; `queue.py push` each decision ticket | ENFORCEABLE | post-commit hook pushes changed tickets |
| Stage 2: `queue.py pull`, commit Status lines | RESTATES | `scripts/queue.py pull` writes the Status lines |
| grep Kind, Blocked by, Status | ENFORCEABLE | `scripts/next_decision.py <slug>` prints the lowest open unblocked ticket, spec last |
| Choose lowest open unblocked; spec last | ENFORCEABLE | same script |
| Clear by kind: grill, research, prototype | JUDGMENT | CONCISE |
| Research notes path `<NN>-research-<slug>.notes.md` | ENFORCEABLE | tracker rule: a done research ticket has its notes file |
| Write Decision; set Status done | ENFORCEABLE | tracker rule: a done decision ticket has text other than "None yet." under `## Decision` |
| Move fog line to DECISIONS SO FAR | ENFORCEABLE | tracker rule: each done decision ticket path is in DECISIONS SO FAR, each open one in NOT YET SPECIFIED |
| New fog: add ticket; past destination: OUT OF SCOPE | JUDGMENT | CONCISE |
| ADR or term via domain-modeling | JUDGMENT | CONCISE |
| Clear one ticket per session; then stop | JUDGMENT | CONCISE |

## .claude/plugin/skills/plan/formats.md (1821 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| MAP.md template: App, Spec branch, 4 headings | ENFORCEABLE | MAP rule in `test_rule_tracker.py` (see above) |
| "None." under empty heading | ENFORCEABLE | same rule: no empty heading |
| Kind meanings: grill default, research, prototype, spec | JUDGMENT | CONCISE |
| Decision ticket template (Map, Kind, Blocked by, Status) | ENFORCEABLE | tracker rule: four labelled lines present; Status already ENFORCED by `tracker/status` |
| Slug names the question in 2 to 5 words | ENFORCEABLE | path regex |
| On clear: decision, reason, who decided | JUDGMENT | CONCISE |

## .claude/plugin/skills/plan/build-out.md (1203 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Three approvals; stop for Brian each time | JUDGMENT | CONCISE |
| Load to-spec, to-acceptance, to-tickets in order | RESTATES | root `AGENTS.md` "The flow" steps 2-4 |
| Set spec decision tickets done after approval | ENFORCEABLE | tracker rule: no open `spec` decision ticket when PRD.md exists |
| Run `make check-fast`; commit | ENFORCED | prek hook `.pre-commit-config.yaml` |
| End: name Spec branch and first ticket | JUDGMENT | CONCISE |

## .claude/plugin/skills/to-spec/SKILL.md (2441 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Do not interview Brian | JUDGMENT | CONCISE |
| Queue block | RESTATES | `scripts/queue.py:783` |
| Check global skill `to-spec` present | ENFORCEABLE | preflight script |
| Read MAP.md and decisions/ | JUDGMENT | CONCISE |
| Stop if a non-spec decision ticket is open | ENFORCEABLE | `scripts/next_decision.py <slug> --gate spec` exits 1 |
| Do global to-spec steps 1-3 with changes | JUDGMENT | CONCISE |
| Do not stop for test seams | JUDGMENT | CONCISE |
| Use GLOSSARY words; respect ADRs | JUDGMENT | CONCISE |
| Record spec decisions under Implementation Decisions | JUDGMENT | CONCISE |
| Write to .scratch/<slug>/PRD.md; no triage label | ENFORCEABLE | tracker rule: a PRD has no `needs-triage` label line |
| Header template (Status, Date, Apps, Spec branch, Source, Tickets) | ENFORCEABLE | tracker rule: each new PRD.md starts with the six labelled lines |
| "Copy this shape from `.scratch/one/PRD.md`" | STALE | `.scratch/one/PRD.md` has `Repos:`, no `Apps:`, no `Spec branch:` line. `.scratch/trusted-green/PRD.md` has the shape |
| Ticket branch `<slug>-<NN>` (ADR 0019) | RESTATES | root `AGENTS.md` "The flow" step 3 |
| End: `queue.py wait <slug> approve-prd` | RESTATES | `scripts/queue.py` `WAIT_TITLES` (line 398) |

## .claude/plugin/skills/to-acceptance/SKILL.md (2864 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Definition of an acceptance test; Judge; Brian FAIL overrides | RESTATES | `GLOSSARY.md` Workflow, ADR 0026, `scripts/verdict.py` |
| Queue block + `wait approve-prd --done` | RESTATES | `scripts/queue.py` wait `--done` (line 907) |
| Stop if PRD.md is missing | ENFORCEABLE | preflight: `requires_files: [PRD.md]` |
| Read spec and conversation for values | JUDGMENT | CONCISE |
| Draft in format.md shape | ENFORCEABLE | `scripts/acceptance_lint.py` (or in `verdict.py`): each AT block has App, Stories, Given, When, Then, Evidence |
| Every story has a test or a reason | ENFORCEABLE | same lint: each PRD user story number appears in `## Trace` |
| Show Brian a short list; change until approved | JUDGMENT | CONCISE |
| One When and one Then per test | ENFORCEABLE | same lint: exactly one `When:` and one `Then:` per AT |
| Real data: name a real week; no mock | JUDGMENT | CONCISE (partly ENFORCEABLE: Given names `20\d\d` week N) |
| Concrete values | JUDGMENT | CONCISE |
| Site evidence 375, 768, 1280, light and dark | RESTATES | `apps/site/e2e/evidence.ts:16-17` (`WIDTHS`, `THEMES`) |
| "(ADR 0006)" as the source of the widths rule | STALE | ADR 0006 is superseded by ADR 0024 and names no screenshot widths or themes |
| Pipeline evidence: command output or page.json fields | JUDGMENT | CONCISE |
| Both apps name both evidences | ENFORCEABLE | lint: `App: both` has site and pipeline evidence words |
| Add a test for risky Out of Scope items | JUDGMENT | CONCISE |
| Ids permanent; Retired keeps id | ENFORCED (partly) | `scripts/verdict.py:93-98` skips `Retired` tests. ENFORCEABLE: lint compares ids with `git show main:` and fails on a removed id |
| Only Brian changes approved test; dated Revisions line | ENFORCEABLE | lint: a changed AT line after approval needs a new dated line under `## Revisions` |
| End: `queue.py wait approve-acceptance` | RESTATES | `scripts/queue.py` `WAIT_TITLES` |

## .claude/plugin/skills/to-acceptance/format.md (1297 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| ACCEPTANCE.md template: Spec line, verdict note, Tests, Trace, Revisions | ENFORCEABLE | `acceptance_lint.py`: three headings in order (`.scratch/ui-sdk-everywhere` adds `## Notes`, so the lint must allow it) |
| AT block labelled lines | ENFORCEABLE | same lint |
| Number from AT-1, no leading zero | ENFORCEABLE | same lint: ids are 1..n, regex `AT-[1-9]\d*`; `verdict.py` TEST_LINE now accepts `AT-01` |
| Out of scope test has `Stories: none` | ENFORCEABLE | same lint: each `Out of scope` Trace line maps to an AT with `Stories: none` |
| Verdict paragraph (Judge, PASS, FAIL) | RESTATES | ADR 0026; `scripts/verdict.py` docstring |

## .claude/plugin/skills/to-tickets/SKILL.md (3417 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Ticket branch merges into Spec branch | RESTATES | root `AGENTS.md` "The flow" step 4 |
| Queue block + `wait approve-acceptance --done` | RESTATES | `scripts/queue.py` |
| Check global skill `to-tickets` | ENFORCEABLE | preflight script |
| Stop if PRD or ACCEPTANCE missing | ENFORCEABLE | preflight `requires_files` |
| Breakdown shows app and ATs per ticket | JUDGMENT | CONCISE |
| Number from 01, blockers first | ENFORCEABLE | tracker rule: `Blocked by` numbers are lower than the ticket number |
| Each AT has at least one ticket | ENFORCEABLE | tracker rule: every live AT id of ACCEPTANCE.md appears in some ticket `Spec:` line |
| Add one state.md row | ENFORCED | `apps/pipeline/tests/test_rule_tracker.py` `test_each_open_feature_has_a_row`; `apps/site/src/tracker-rule.test.ts` |
| Change PRD Tickets line to the numbers | ENFORCEABLE | tracker rule: PRD `Tickets:` range matches `issues/` files |
| Stage files; tracker rules read tracked files | RESTATES | `test_rule_tracker.py` reads `git ls-files` (docstring line 3) |
| `make check-fast` must pass before commit | ENFORCED | prek hook |
| `wait approve-tickets`; push each ticket; `--done` | RESTATES | `scripts/queue.py` push and wait |
| Ticket template (Spec, App, What to build, Blocked by, Status, boxes) | ENFORCEABLE | tracker rule: each new ticket has the five labelled lines; Status ENFORCED by `tracker/status` |
| "Copy the shape of `.scratch/one/issues/*.md`" | STALE | 0 of 11 tickets in `.scratch/one/issues/` have `**App:**`; 339 of 515 tickets repo-wide have it |
| Name no source path or code in a ticket | ENFORCEABLE | tracker rule: no `apps/.../*.ts`, `*.py` path in a ticket body, except published file names |
| State row shape; App both; Next = lowest open | ENFORCED (partly) | tracker rule checks row presence and app per subfolder; Next-ticket number is ENFORCEABLE in the same rule |
| End: name Spec branch and ticket 01 | JUDGMENT | CONCISE |

## .claude/skills/verify/SKILL.md (5603 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Sizes 390x660 WebKit, 1280x800 Chromium, light | RESTATES | `apps/site/e2e/smoke.ts:59-101`; ENFORCED by `smoke-rules.spec.ts` "a green flow passes with one light shot at 390 ... 1280" |
| Layout flow adds 810x980, 1080x740 | ENFORCED | `smoke.ts:75-97`; `smoke-rules.spec.ts` "a layout flow adds the two iPad sizes" |
| Claude flow runs once at 390 WebKit | ENFORCED | `smoke-rules.spec.ts` "a flow that calls Claude runs once" |
| Red run: one fix round, then stop | JUDGMENT | CONCISE |
| flows.json field list and route tokens | RESTATES | `smoke.ts` `readFlows` (177-203) validates fields; tokens at 133-156; ENFORCED by "the flow list of the verify skill reads clean" |
| Eight flows by name | RESTATES | `flows.json`; `flow-pick.test.mjs` "picks all eight flows" |
| Pick flows with `pnpm --dir apps/site pick --base` | RESTATES | `apps/site/scripts/flow-pick.mjs:2-3,105-116` |
| Shared parts list | RESTATES | `SHARED_GLOBS` in `flow-pick.mjs:17-36` (the text says so itself) |
| Pipeline-only diff picks no flow | ENFORCED | `flow-pick.test.mjs` "picks no flow for a diff of the pipeline only" |
| Node 24 first on PATH | ENFORCEABLE | `smoke.mjs` exits with a message when `process.versions.node` < 24 |
| Smoke command and green last line | RESTATES | `smoke.mjs:2,9`; `smoke.ts:489` |
| Smoke run starts its own API and server | RESTATES | `apps/site/e2e/local-api.ts:2-35`; `apps/api/Makefile:50-59` |
| `--client`, `--no-api` | RESTATES | `smoke.mjs` usage line 9 and line 14 |
| Foreign local call fails flow | ENFORCED | `smoke.ts:389`; `smoke-rules.spec.ts` "two runs at the same time each call only their own API" |
| One checkout runs one smoke run at a time | ENFORCEABLE | `smoke.mjs` takes a lock file in `apps/site/.next/` and exits if held |
| API env in `.venv-api-evidence` | RESTATES | `apps/api/Makefile:59` |
| Smoke folder contents, shot names, `fail-<w>-light.png` | RESTATES | `smoke.ts:120,409,491` |
| Claude step waits 120 s | RESTATES | `smoke.ts:107` `CLAUDE_STEP_MS` |
| Needs ANTHROPIC and TYPESAFE keys; source ~/.secrets | ENFORCEABLE | `smoke.mjs` fails fast when a picked `claude` flow runs and a key is absent |
| Never print a key | JUDGMENT | CONCISE |
| Fail causes: 10 s step, 5 s expect, errors, 4xx, overlap | ENFORCED | `smoke.ts:104`, `evidence.ts:287`; `smoke-rules.spec.ts` tests at lines 126-279 |
| Do not drop a picked flow | JUDGMENT | CONCISE |
| `--steps` file shape; verbs list | RESTATES | `apps/site/e2e/evidence.ts:13,58-60`; ENFORCED by "added steps go after the steps of their flow" |
| API section: flows cover API routes | RESTATES | `smoke.ts:381` |
| Pipeline section: no smoke run | RESTATES | duplicate of the pick section; `flow-pick.mjs:88` |

## .claude/skills/verify/flows.json (6842 B)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| The flow data (names, globs, routes, steps) | RESTATES (it is code) | data read by `smoke.spec.ts:15` and `flow-pick.mjs:11`; schema ENFORCED by `smoke-rules.spec.ts` "the flow list ... reads clean" |
| `expected` prose per flow | JUDGMENT | VERBOSE; no code reads it except the human; the `steps` already assert it. About 1.3 KB |
| Front door flows skip the Tour | ENFORCED | `smoke-rules.spec.ts` "each flow of the front door skips the first-visit Tour" |
| Analyzer closedSteps | ENFORCED | `smoke-rules.spec.ts` "the Analyzer flow has closedSteps" |

## Totals

| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | rough share a delete could remove |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| review/SKILL.md | 5750 | 4 | 4 | 12 | 7 | 0 | 45% |
| review/github.md | 3096 | 3 | 0 | 6 | 1 | 0 | 85% |
| retro/SKILL.md | 10448 | 3 | 2 | 14 | 13 | 0 | 45% (tests pin text) |
| plan/SKILL.md | 5062 | 2 | 1 | 11 | 12 | 0 | 35% |
| plan/formats.md | 1821 | 0 | 0 | 4 | 2 | 0 | 50% |
| plan/build-out.md | 1203 | 1 | 1 | 1 | 2 | 0 | 30% |
| to-spec/SKILL.md | 2441 | 3 | 0 | 4 | 6 | 1 | 35% |
| to-acceptance/SKILL.md | 2864 | 4 | 1 | 6 | 6 | 1 | 40% |
| to-acceptance/format.md | 1297 | 1 | 0 | 4 | 0 | 0 | 70% |
| to-tickets/SKILL.md | 3417 | 4 | 2 | 8 | 2 | 1 | 55% |
| verify/SKILL.md | 5603 | 15 | 6 | 3 | 3 | 0 | 70% |
| verify/flows.json | 6842 | 1 | 2 | 0 | 1 | 0 | 20% (only `expected` prose) |
| **total** | **49844** | **41** | **19** | **73** | **55** | **3** | **about 48%, about 24 KB** |

`.agents/skills/*`: 9 symlinks, 0 bytes of extra text.

## Top 10 ENFORCEABLE claims by value

1. **The GitHub round mechanics** (select threads and comments, round number, marker, reply commands, evidence link). Check: `scripts/review_round.py` with `threads`, `reply`, `round`, tested in `scripts/test_review_round.py`. Shrinks `review/github.md` (about 2.6 KB) and steps 1, 6, 7 of `review/SKILL.md`.
2. **The Retro run lookup, logs, and stage times**. Check: `scripts/retro_run.py` resolves branch, PR, log files, time window, and prints `<stage>: <minutes> min`. Shrinks steps 1-4 of `retro/SKILL.md` (about 4 KB). `scripts/test_retro_skill.py` must change with it.
3. **The ACCEPTANCE.md format**. Check: `scripts/acceptance_lint.py` in `make check-fast`: labelled lines per AT, one When and one Then, ids `AT-[1-9]\d*` in order, Trace covers each story, Out-of-scope maps to `Stories: none`. Shrinks `to-acceptance/format.md` and the rules list in `to-acceptance/SKILL.md`.
4. **The MAP.md and decision ticket format and sync**. Check: extend `apps/pipeline/tests/test_rule_tracker.py`: four MAP headings, decision path regex and kind, done ticket has a Decision and sits in DECISIONS SO FAR. Shrinks `plan/formats.md` and plan steps 6-7, stage 2 steps 5-6.
5. **The manager-name check before a queue task**. Check: `scripts/queue.py add` refuses text that names a manager from `clients/*/data/**/users.json`. Shrinks the inline Python of `retro/SKILL.md` step 7 (about 0.9 KB). It also guards every other caller of `queue.py add` (ADR 0021).
6. **Each AT has a ticket, and the PRD Tickets line matches**. Check: tracker rule cross-reads `ACCEPTANCE.md` AT ids and `issues/*.md` `Spec:` lines. Shrinks `to-tickets/SKILL.md` steps 4 and 6.
7. **The skill preflight** (global skills present, `gh auth status`, required files). Check: `scripts/skill_preflight.py` reads a `requires:` list in SKILL.md frontmatter. Shrinks "Before you start" in all seven skills (about 1.5 KB in total).
8. **The shared "The queue" block**. Check: one test in `scripts/test_skill_text.py` asserts each 4ag SKILL.md calls `queue.py sweep`. Then the five-line block shrinks to one line per skill (about 1.2 KB). The exit-0 rule already lives in `scripts/queue.py:783`.
9. **The next decision ticket and the spec gate**. Check: `scripts/next_decision.py <slug> [--gate spec]` picks the lowest open unblocked ticket, spec last, and exits 1 when a non-spec ticket is open. Shrinks plan stage 2 steps 1-3 and to-spec "Before you start" step 3.
10. **The ticket and PRD header format, no source path in a ticket**. Check: tracker rule asserts the five labelled ticket lines, the six PRD header lines, and no `apps/**/*.{ts,tsx,py}` path in a ticket body. Shrinks the templates in `to-tickets/SKILL.md` and `to-spec/SKILL.md`, and removes the two STALE "copy the shape of `.scratch/one`" lines.

## STALE claims found

1. `to-spec/SKILL.md`: "Copy this shape from `.scratch/one/PRD.md`". That PRD has `Repos:`, no `Apps:`, no `Spec branch:`.
2. `to-tickets/SKILL.md`: "Copy the shape of `.scratch/one/issues/*.md`". None of its 11 tickets has an `**App:**` line.
3. `to-acceptance/SKILL.md`: "(ADR 0006)" for the 375/768/1280 light and dark rule. ADR 0006 is superseded by ADR 0024 and names no widths or themes. The real source is `apps/site/e2e/evidence.ts:16-17`.

Gap: `.agents/skills/verify` is a symlink with no rule; `test_rule_harness.py` checks only `.claude/plugin/skills`.
