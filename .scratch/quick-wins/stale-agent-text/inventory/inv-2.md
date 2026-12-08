# Inventory 2: the skills implement and quick

Scope: `.claude/plugin/skills/implement/*.md` and `.claude/plugin/skills/quick/*.md`. Read at `8d3145c3`.
Classes: RESTATES, ENFORCED, ENFORCEABLE, JUDGMENT (CONCISE or VERBOSE), STALE.

## implement/SKILL.md (4660 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| One PR from Spec branch to main; Brian merges on verdict | RESTATES | AGENTS.md "The flow" items 2-5; `.github/workflows/verdict.yml` |
| Agent never gives a Test verdict; Judge does | RESTATES | AGENTS.md flow item 6-7; ADR 0026 |
| Queue call fails soft: warning, exit 0 | RESTATES | `scripts/queue.py` `report_failure` (line 782) |
| Start with `queue.py sweep` | ENFORCEABLE | `scripts/4ag.py start implement` runs sweep and preflight in one call |
| Check four global skills exist | ENFORCEABLE | preflight script reads skill list or `~/.agents/skills/*`; exits 1 with name |
| Probe `.git` write and `gh api` | ENFORCEABLE | same preflight script runs both probes, quotes error |
| Run `gh auth status` | ENFORCEABLE | same preflight script |
| PRD, ACCEPTANCE, issues/ must exist | ENFORCEABLE | preflight checks three paths, names writer skill |
| Read PRD, ACCEPTANCE, tickets, tracker doc, glossary | JUDGMENT | CONCISE |
| Five stages in order with stop rules | JUDGMENT | CONCISE (index of sub-files) |
| git worktree in main checkout; never commit on main | ENFORCEABLE | prek hook step: fail when branch is `main` (no such guard now) |
| Never `--no-verify`, never force-push, never merge main | RESTATES | AGENTS.md Commits and flow item 1; branch protection is outside repo |
| in-review after merge; done before push; state row removed | ENFORCED (part) | `apps/pipeline/tests/test_rule_tracker.py`, `apps/site/src/tracker-rule.test.ts` check the state row; order is not checked |
| Smoke run after last ticket, red stops Judge | ENFORCED (text) | `scripts/test_skill_smoke.py` `test_skill_names_the_smoke_run...` checks the prose only |
| Never change VERDICTS.md | ENFORCEABLE | CI: VERDICTS.md commit author message must be "Record the Test verdicts..." and diff only that file |
| Never write `Test verdicts` in a PR comment | ENFORCED (part) | `scripts/verdict.py` ignores comments with `AGENT_MARKER` (line 233) |
| A second start: read pr.md | JUDGMENT | CONCISE |
| End: give PR address and verdicts; retro optional | ENFORCED (text) | `scripts/test_retro_skill.py` `test_implement_end_names_retro_as_an_option` |
| BLOCKED test: no PR, report reason | RESTATES | judge.md "The hard stop" (duplicate) |

## implement/build.md (7963 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| New worktree: `pnpm install --frozen-lockfile`, `uv sync --all-packages` | ENFORCEABLE | `scripts/worktree.py add <branch> <base>` does add plus both installs |
| Node 24 first on PATH | RESTATES | AGENTS.md "Commits"; ENFORCEABLE: Makefile `need-node` guard on `check-fast` |
| Reuse or create Spec worktree | ENFORCEABLE | `worktree.py spec <slug>` idempotent |
| Merge main into Spec; conflict stops | ENFORCEABLE | `worktree.py spec` runs `git merge --no-edit main`, exit 1 on conflict |
| `queue.py pull`, commit Status lines | RESTATES | `scripts/queue.py` `plan_pull`/`write_statuses` |
| Frontier definition (status and blockers) | ENFORCEABLE | `scripts/frontier.py <slug>` prints ticket ids; unit test in `scripts/test_frontier.py` |
| `grep -H '^\*\*'` to read lines | RESTATES | superseded by a frontier script; `queue.py` `STATUS_LINE` already parses |
| Ticket worktree per frontier ticket | ENFORCEABLE | `worktree.py ticket <slug> <NN>` |
| Parallel subagents, within limit | JUDGMENT | CONCISE |
| Ticket subagent brief (~1.4 KB) | JUDGMENT | VERBOSE: STE footer and Node line repeat AGENTS.md |
| Brief: tdd, real data, no mock | ENFORCED (part) | `apps/pipeline/tests/test_rule_ports.py` `ports/monkeypatch` covers provider patches only |
| Brief: `make check-fast BASE=<slug>` must pass | ENFORCED | `.pre-commit-config.yaml` hook runs `make check-fast STAGED=1` |
| Merge rule: record head, merge, check-fast, reset on red | ENFORCEABLE | `scripts/merge_ticket.py <slug> <branch>`: merge, check, `reset --hard` on red, exit 1 |
| Conflict: resolve yourself, no subagent | JUDGMENT | CONCISE |
| On green: set in-review, commit, queue push | ENFORCEABLE | `merge_ticket.py` sets Status, commits with fixed message, calls `queue.py push` |
| Remove worktree, `branch -d` | ENFORCEABLE | `merge_ticket.py` final step |
| Blocked ticket: status, comment, push, keep branch | ENFORCEABLE | `scripts/block_ticket.py <path> <reason>` |
| Stop rule of stage 1 | JUDGMENT | CONCISE |
| Review: load `code-review` against main | JUDGMENT | CONCISE |
| Group findings with no shared file | ENFORCEABLE | `scripts/fix_groups.py` reads finding->files JSON, prints disjoint groups |
| Fix worktree per group, merge under merge rule | ENFORCEABLE | reuse `worktree.py` and `merge_ticket.py --no-status` |
| Fix subagent brief (~1.3 KB) | JUDGMENT | VERBOSE: near copy of ticket brief |
| Stop rule of stage 2 | JUDGMENT | CONCISE |

## implement/evidence.md (13898 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Evidence holds no PASS, FAIL, BLOCKED | ENFORCEABLE | `verdict.py` rule `evidence/has-verdict`: EVIDENCE.md has no `AT-n: PASS` word |
| Note `git rev-parse --short HEAD` | RESTATES | EVIDENCE.md template `Built from:` line |
| Skip blocked or Retired tests | ENFORCED (part) | `scripts/verdict.py` line 97 skips Retired; blocked skip not checked |
| Background `make check`, log outside repo | ENFORCEABLE | `scripts/bg_check.py <slug>` writes log to `$TMPDIR`, prints path and start time |
| One `uv run` per checkout while check live | ENFORCEABLE | `bg_check.py` writes a lock file; `cornerstone evidence-flags` refuses while lock exists |
| Red background run: rerun only failed member | JUDGMENT | CONCISE |
| Smoke run: `pick` then `smoke --out` | RESTATES | `apps/site/package.json` scripts `pick`, `smoke`; `apps/site/scripts/flow-pick.mjs`, `smoke.mjs` |
| Smoke skip when no site or api change | RESTATES | `scripts/scope.py` selects the smoke run |
| Smoke folder holds smoke.log, api.log, shots | RESTATES | `apps/site/e2e/smoke-rules.spec.ts` |
| Red smoke: one fix, then stop | ENFORCED (text) | `scripts/test_skill_smoke.py` `test_a_red_run_stops_before_the_judge` |
| REBUILD.md line shape | ENFORCED | `scripts/rebuild.py` `APPROVED_LINE`; `scripts/test_rebuild.py` |
| Evidence runner starts own API, 600/min | RESTATES | `apps/api/Makefile` `api-evidence`; `apps/site/scripts/run-with-api.mjs` |
| Runner serves 404.html, theme, scroll pass | RESTATES | `apps/site/e2e/evidence.ts`; `evidence-rules.spec.ts` tests at lines 154, 163, 215 |
| steps.json keys and defaults | RESTATES | `apps/site/e2e/evidence.ts` `KEYS`, `WIDTHS`, `THEMES`, `CLIENT` |
| Unknown key or verb stops run | ENFORCED | `evidence-rules.spec.ts` "a bad verb, a bad key, and a bad value each stop the run..." |
| Verb table: click, fill, scroll, wait, shot, url | STALE | `evidence.ts` line 13 `VERBS` also has `expect`; table omits it |
| Narrow clients only per Evidence line | JUDGMENT | CONCISE |
| Analyzer test fills passphrase first | ENFORCEABLE | `evidence.ts` auto-fills `localtest` when the route is the analyzer |
| Output file names | RESTATES | `evidence-rules.spec.ts` lines 114, 387, 472 |
| agent-browser manual path (6 steps) | ENFORCEABLE | add a `scripts: false` key to `steps.json`; the runner covers it, the prose goes |
| `--full` after path quirk | JUDGMENT | CONCISE (tool quirk) |
| Pipeline test: output.txt with `$ ` line | ENFORCEABLE | `scripts/evidence_pipeline.py AT-n -- <cmd>` writes file and restores week output |
| `git restore` week output | ENFORCEABLE | same script; ADR 0019 already says only publish commits |
| evidence-flags command and FLAGS.md shape | RESTATES | `apps/pipeline/src/cornerstone/evidence_flags.py` line 64; `cli.py` line 152 |
| Run flags in detached worktree | ENFORCEABLE | `evidence-flags` makes its own detached worktree when `--root` is given |
| Each flag Action set, none `open` | ENFORCEABLE | prek or `verdict.py` rule: FLAGS.md has no `Action: open` at commit |
| Three Action values | ENFORCEABLE | same rule checks value in {recorded again, fix group, disagree: ...} |
| One loop per flag | JUDGMENT | CONCISE |
| No flag text in EVIDENCE.md or evidence/ | ENFORCEABLE | rule: no `Probability:` or `Action:` in EVIDENCE.md |
| EVIDENCE.md template | ENFORCEABLE | `verdict.py --evidence` checks each live AT has `App:`, `Then:`, `Files:`, `Observation:`, and each file exists |
| Then line copied | ENFORCEABLE | same rule compares Then to ACCEPTANCE.md |
| Round time line | RESTATES | runner prints total |
| Stop rule of stage 3: commit message | ENFORCEABLE | script commits with fixed message |

## implement/judge.md (7678 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Only the Judge writes VERDICTS.md | RESTATES | ADR 0026; AGENTS.md flow item 7 |
| `git status` clean, then `hash-object` both files | ENFORCEABLE | `scripts/judge_brief.py <slug>` checks clean, prints brief with SHAs filled |
| SHAs compared at PR head | ENFORCED | `scripts/verdict.py` `blob_sha`; `test_verdict.py` `test_at_11_*_stale` |
| Fresh subagent, strong model, brief word for word | JUDGMENT | CONCISE |
| Judge brief (~1.9 KB) | JUDGMENT | VERBOSE but load-bearing; move to `judge_brief.py` template |
| VERDICTS.md exact shape | ENFORCED | `scripts/verdict.py` rules `missing`, `unknown`, `duplicate`, `no-verdicts` |
| REBUILD reason must fit a test | JUDGMENT | CONCISE (Judge text) |
| Run `verdict.py` with three paths | RESTATES | `scripts/verdict.py` argparse |
| Commit VERDICTS.md alone, fixed message | ENFORCEABLE | CI: a commit that touches VERDICTS.md touches no other file |
| Never amend a round | ENFORCEABLE | same CI rule counts one commit per round |
| Offense id to action table | RESTATES | `scripts/verdict.py` fix text per offense |
| One fix round, never two | ENFORCEABLE | CI: at most two commits titled "Record the Test verdicts..." |
| Fix round steps 1-9 | JUDGMENT | VERBOSE; steps 3, 5, 6 are scriptable |
| "Some tests only" brief lines | JUDGMENT | CONCISE |
| Partial diff only SHA and named lines | ENFORCEABLE | `judge_brief.py check-diff AT-n ...` runs `git diff -U0` and exits 1 |
| Partial Judge writes its own lines | ENFORCED (text) | `scripts/test_skill_smoke.py` `PartialJudgeTest` |
| After a fix: BLOCKED line | JUDGMENT | CONCISE |
| Hard stop, Then line before Revision | ENFORCED (text) | `test_skill_smoke.py` `test_hard_stop_changes_the_then_line_before_the_revision_line` |
| Never change ACCEPTANCE.md to pass | ENFORCEABLE | CI: ACCEPTANCE.md diff after first VERDICTS commit needs a dated Revision line |
| Stop rule of stage 4 | RESTATES | repeats "The hard stop" |

## implement/pr.md (5071 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Squash merge on green verdict | RESTATES | AGENTS.md flow item 5; `verdict.yml` |
| Agent marker `<!-- cpc:agent -->` | ENFORCED | `scripts/verdict.py` `AGENT_MARKER` line 28, used line 233 |
| No `AT-n: PASS` in a comment | ENFORCED (part) | marker makes verdict.py ignore it |
| Close tickets: done, close comment, state row | ENFORCED (part) | `test_rule_tracker.py` `test_each_row_names_an_open_feature`; close comment not checked |
| Close comment text | ENFORCEABLE | tracker rule: a done ticket has the close line under `## Comments` |
| Run the two tracker tests | RESTATES | hook runs them via `make check-fast` |
| Push, link base, `gh pr create` | ENFORCEABLE | `scripts/open_pr.py <slug>` fills the body template and adds `--draft` when a ticket is blocked |
| `queue.py wait` | RESTATES | `scripts/queue.py` `plan_wait` |
| PR body template (~1.6 KB) | ENFORCEABLE | template file under `scripts/templates/`, filled by `open_pr.py` |
| Watch `Check`, fix, two fails stop | JUDGMENT | CONCISE |
| Second start steps 1-9 | JUDGMENT | VERBOSE |

## quick/SKILL.md (14508 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Up to five items of one kind; ADR 0033 | ENFORCEABLE | `scripts/quick_check.py <file>`: count `### n.` headings <= 5, one `Kind:` |
| Agent never gives a Test verdict | RESTATES | AGENTS.md; ADR 0033 |
| Queue fails soft; sweep first | RESTATES | `scripts/queue.py` `report_failure` |
| Preflight: two skills, `.git`, `gh` | ENFORCEABLE | shared preflight script with implement |
| Read tracker doc, ADR 0033, glossary | JUDGMENT | CONCISE |
| Invocation table | JUDGMENT | CONCISE (argument-hint restates it) |
| `queue.py take --dry-run`, warning means not a task | RESTATES | `scripts/queue.py` `take` line 823 |
| Kind: Bug vs Quick win | JUDGMENT | CONCISE; RESTATES `GLOSSARY.md` terms |
| Method per kind | ENFORCEABLE | `quick_check.py`: bug implies `diagnosing-bugs` |
| One sentence done condition | ENFORCEABLE | `quick_check.py`: one sentence-end per `Done condition:` |
| Mixed kinds: two runs | JUDGMENT | CONCISE |
| Boundary rules 2 and 3 (no term, ADR, seam) | JUDGMENT | CONCISE; part ENFORCEABLE: CI fails a quick PR that adds to `GLOSSARY.md` or `docs/adr/` |
| Slug, branch `bug-`/`win-` prefix | ENFORCEABLE | `quick_check.py`: `Branch:` matches `Kind:` and folder |
| Worktree add plus setup | ENFORCEABLE | shared `worktree.py` |
| Quick file path by kind | ENFORCED (part) | `scripts/rerun.py` `QUICK_FOLDERS`; `test_rule_tracker.py` `test_an_open_quick_file_needs_no_row` |
| take, then push queue calls | RESTATES | `scripts/queue.py` `plan_take`, `plan_push` |
| Stop once for "go" | JUDGMENT | CONCISE |
| "stop": remove worktree, delete branch | ENFORCEABLE | `worktree.py drop <branch>` |
| Items in sequence, model per kind | JUDGMENT | CONCISE |
| After subagent: Red, Green, Cause present, clean status | ENFORCEABLE | `quick_check.py --item n` |
| Four reply kinds | JUDGMENT | CONCISE |
| Phone screenshot per PR #40 | JUDGMENT | CONCISE |
| Bug brief (~2.2 KB) | JUDGMENT | VERBOSE: STE and Node lines repeat AGENTS.md |
| Brief: no `mock`, `MagicMock`, `patch(` | ENFORCED (part) | `test_rule_ports.py` `ports/monkeypatch`; ENFORCEABLE: extend to `MagicMock`, `unittest.mock`, `vi.mock` |
| Red must show the bug, not import error | ENFORCED | `scripts/rerun.py` `FAILURE_MARK`; `test_rerun.py` `test_a_quoted_failure_line_that_the_command_does_not_print_fails...` |
| Green command equals Red, passes | ENFORCED | `scripts/rerun.py` `check_item`; `.github/workflows/rerun.yml` |
| Quick win brief as diff list | JUDGMENT | CONCISE |
| Smoke run steps; skip line | RESTATES | `scope.py`; `package.json` `pick`, `smoke` |
| Smoke before Judge | ENFORCED (text) | `test_skill_smoke.py` `test_skill_runs_the_smoke_run_before_the_quick_judge` |
| Close, push, PR title prefix | ENFORCEABLE | `open_pr.py --quick` sets `Bug:`/`Quick win:` from `Kind:` |
| No manager name check | ENFORCEABLE | move format.md inline script to `scripts/names.py`; run in CI on PR title and body |
| `queue.py wait <folder>` | RESTATES | `queue.py` `plan_wait` |
| Boundary stop steps | JUDGMENT | CONCISE |
| Rules list | RESTATES | AGENTS.md flow and Commits; duplicates sections above |
| Second start | JUDGMENT | CONCISE |
| End: bare URL, retro optional | ENFORCED (text) | `test_retro_skill.py` `test_quick_end_names_retro_as_an_option` |

## quick/format.md (8202 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Same shape as issue-tracker.md quick file | RESTATES | `docs/agents/issue-tracker.md` "The quick file" |
| Path by kind; no state row | ENFORCED | `test_rule_tracker.py` `test_an_open_quick_file_needs_no_row` |
| Shape: Kind, Status, Branch, Source, Boundary | ENFORCEABLE | `quick_check.py` header keys |
| First write values | ENFORCEABLE | same |
| Boundary line form | ENFORCEABLE | regex `^Boundary: (holds\|fails rule [1-4])` |
| Cause line form | JUDGMENT | CONCISE |
| Red/Green line forms | ENFORCED | `scripts/rerun.py` `RUN_LINE` |
| Red commit has loop only; fix separate | ENFORCED | `rerun.py`: Red must fail at red commit; `test_a_red_command_that_passes_at_the_red_commit_fails...` |
| Green command equal to Red | ENFORCED | `rerun.py` `check_item` |
| No mock (ADR 0015) | ENFORCED (part) | `test_rule_ports.py` |
| When the hook runs the loop | ENFORCED | `test_rerun.py` `test_a_red_at_the_parent_with_the_loop_file_of_the_fix_commit_passes` |
| Phone-only screenshot | JUDGMENT | CONCISE |
| Text-only item lines | ENFORCED (part) | `rerun.py` skips text only (line 235) |
| Smoke block form | ENFORCEABLE | `quick_check.py` regex |
| Rebuild block form | ENFORCED | `scripts/rebuild.py` `APPROVED_LINE`; `test_rebuild.py` `test_a_rebuild_block_of_a_quick_file_reads_the_same_way` |
| Test verdict line values | ENFORCEABLE | `quick_check.py`: value in PASS, FAIL r, BLOCKED r, none |
| Close: done, Cause, verdict line, close comment | ENFORCEABLE | `quick_check.py --closed` in rerun.yml |
| PR title and body template | ENFORCEABLE | template file filled by `open_pr.py --quick` |
| No manager name rule | RESTATES | ADR 0021 |
| Inline name-check script (~0.7 KB) | ENFORCEABLE | `scripts/names.py` plus CI step on PR body |

## quick/judge.md (5696 bytes)

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Why a Judge: loop may not match bug | JUDGMENT | CONCISE |
| Text-only gets `none`, no Judge | ENFORCEABLE | `quick_check.py` |
| Copy item lines word for word into brief | ENFORCEABLE | `scripts/quick_brief.py <file>` builds brief, drops Method, Cause, verdict lines |
| Smoke and Rebuild lines in brief | ENFORCED (text) | `test_skill_smoke.py` `test_quick_judge_gets_the_rebuild_block_and_output`, `..._paths_of_the_smoke_files` |
| Question 1 per kind | ENFORCEABLE | `quick_brief.py` picks it from `Kind:` |
| Judge brief (~1.4 KB) | JUDGMENT | VERBOSE but load-bearing; move into `quick_brief.py` |
| Third smoke question | ENFORCED (text) | `test_skill_smoke.py` `test_judge_brief_asks_the_third_question` |
| Copy reply; only verdict lines change | ENFORCEABLE | `quick_brief.py apply <reply>` writes lines and checks `git diff -U0` |
| Commit alone, fixed message, no amend | ENFORCEABLE | CI rule as for VERDICTS.md |
| One fix round; BLOCKED line | JUDGMENT | CONCISE |
| Hard stop: blocked, push queue, no PR | ENFORCEABLE | `block_ticket.py` shared |
| Never change a done condition | ENFORCEABLE | CI: `Done condition:` lines equal at first and last commit of the quick file |

## Totals

| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | share a delete could remove |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| implement/SKILL.md | 4660 | 4 | 4 | 6 | 4 | 0 | ~45% |
| implement/build.md | 7963 | 3 | 2 | 11 | 7 | 0 | ~55% |
| implement/evidence.md | 13898 | 9 | 4 | 14 | 4 | 1 | ~65% |
| implement/judge.md | 7678 | 4 | 4 | 7 | 6 | 0 | ~40% |
| implement/pr.md | 5071 | 3 | 3 | 3 | 2 | 0 | ~55% |
| quick/SKILL.md | 14508 | 8 | 6 | 12 | 13 | 0 | ~45% |
| quick/format.md | 8202 | 3 | 8 | 8 | 2 | 0 | ~60% |
| quick/judge.md | 5696 | 0 | 2 | 7 | 4 | 0 | ~40% |
| total | 67676 | 34 | 33 | 68 | 42 | 1 | ~52% (~35 KB) |

Note: 8 ENFORCED claims are "text" checks. `scripts/test_skill_smoke.py` and `scripts/test_retro_skill.py` assert that the prose exists, not that the agent obeys it. They pin the prose in place. A delete of that prose needs a change to those tests.

## Top 10 ENFORCEABLE claims

1. Merge rule (merge, check-fast, reset on red, in-review, queue push, remove worktree). Check: `scripts/merge_ticket.py <slug> <branch>` with `test_merge_ticket.py` on a temp repo. Shrinks implement/build.md.
2. Worktree setup and Spec branch reuse. Check: `scripts/worktree.py add|spec|ticket|drop` runs add plus `pnpm install` and `uv sync`. Shrinks build.md, quick/SKILL.md.
3. Preflight (skills, `.git` write, `gh api`, `gh auth`, spec files). Check: `scripts/preflight.py implement|quick`, exit 1 names the gap. Shrinks both SKILL.md files.
4. EVIDENCE.md shape (App, Then copied, Files exist, Observation, no verdict word). Check: new offenses in `scripts/verdict.py --evidence`. Shrinks evidence.md.
5. Quick file shape (<=5 items, one Kind, Branch prefix, one-sentence done condition, verdict values, close fields). Check: `scripts/quick_check.py` in `rerun.yml`. Shrinks quick/format.md, quick/SKILL.md.
6. Judge brief build plus SHAs plus partial diff check. Check: `scripts/judge_brief.py <slug> [AT-n ...]` and `check-diff`. Shrinks implement/judge.md.
7. Quick Judge brief build and reply apply. Check: `scripts/quick_brief.py build|apply`, diff limited to verdict lines. Shrinks quick/judge.md.
8. FLAGS.md has no `Action: open` and only three values; no flag text in EVIDENCE.md. Check: `verdict.py` offense `flags/open`. Shrinks evidence.md.
9. No manager name in the PR title or body. Check: move the inline script to `scripts/names.py` plus a CI step on the PR event. Shrinks quick/format.md and quick/SKILL.md.
10. Frontier and fix groups. Check: `scripts/frontier.py <slug>` and `scripts/fix_groups.py` with unit tests. Shrinks build.md.

Other: VERDICTS.md commit alone, at most two rounds, no ACCEPTANCE.md edit without Revision line. One CI script covers all three. It shrinks implement/judge.md and quick/judge.md.

## STALE

- evidence.md step table lists six verbs. `apps/site/e2e/evidence.ts` line 13 `VERBS` has seven: it adds `expect`. `evidence-rules.spec.ts` line 513 tests `expect`.
