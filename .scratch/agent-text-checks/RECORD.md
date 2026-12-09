# Agent text checks: the record

Spec: `.scratch/agent-text-checks/PRD.md`. Ticket 14. Acceptance tests AT-20, AT-50 to AT-55, and AT-57 to AT-60.

This file records facts and gives no Test verdict. The Judge gives the Test verdicts in `VERDICTS.md`.
The runs below are at the head `d34bb8be` of the Spec branch `agent-text-checks`, on 2026-12-09, unless a section says otherwise.
Ticket 14 also changes `scripts/judge_diff.py` so that `--help` exits 0. See AT-50.

## AT-20: the verdict script of the Spec branch on the Spec branch

The Judge has not run yet, so this run is before the Judge commit. The orchestrator runs it again after the Judge commit.
The PR does not exist yet, so `pr.json` holds a stand-in title and body: `agent-text-checks: the rules of the workflow text become Rule tests and Step scripts` and `Spec: .scratch/agent-text-checks/PRD.md`.

Command, at the root of the worktree:

```sh
python3 scripts/verdict.py .scratch/agent-text-checks/ACCEPTANCE.md --verdicts .scratch/agent-text-checks/VERDICTS.md --evidence .scratch/agent-text-checks/EVIDENCE.md --pr <scratch>/pr.json --feature .scratch/agent-text-checks --commits main..agent-text-checks --summary <scratch>/summary.txt
```

Output, summed up: `14 offenses.` Exit code 1.

- 1 `verdict/no-verdicts`: no `VERDICTS.md` exists yet.
- 13 `tickets/in-review`: tickets 01 to 13 have `Status: in-review`. This is the offense of AT-13.
- No offense of AT-9 (`names/...`), AT-14 and AT-15 (evidence shape), AT-16 (open flag), AT-17 (VERDICTS commit), AT-18 (third round), or AT-19 (`acceptance/no-revision`).

## AT-50: each Step script runs with the standard library only

Command for each script: `python3 -S scripts/<name>.py --help`.

| Script | Kind | Exit code |
| --- | --- | ---: |
| `scripts/codex_doctor.py` | Step script | 0 |
| `scripts/frontier.py` | Step script | 0 |
| `scripts/judge_diff.py` | Step script | 0 |
| `scripts/merge_ticket.py` | Step script | 0 |
| `scripts/names.py` | Step script and verdict caller | 0 |
| `scripts/preflight.py` | Step script | 0 |
| `scripts/retro_run.py` | Step script | 0 |
| `scripts/review_round.py` | Step script | 0 |
| `scripts/worktree.py` | Step script | 0 |

Before ticket 14, `judge_diff.py --help` exited 1: it read `--help` as the path of the quick file. Ticket 14 adds a test of `--help` under `python3 -S` and a fix of 3 lines.

The Rule tests are not Step scripts, so AT-50 does not name them. For the record, `--help` exits 1 with a traceback for `acceptance_rule.py`, `lockfile_rule.py`, `map_rule.py`, `quick_file_rule.py`, `tracker_formats_rule.py`, and `tracker_refs_rule.py`: each reads `--help` as the root folder. `main_guard.py`, `scripts_lane.py`, `pr_record.py`, `tracker_files.py`, and `tracker_fixture.py` exit 0.

## AT-51: each skill calls a Step script with one line

Command: `grep -rn 'scripts/' .claude/plugin/skills .claude/skills/verify`. Each hit that names a script of this spec:

```text
.claude/plugin/skills/to-acceptance/SKILL.md:19:Run `python3 scripts/preflight.py to-acceptance <slug>`.
.claude/plugin/skills/to-acceptance/format.md:5:Run `python3 scripts/acceptance_rule.py` after you write the file. It names each bad id, each missing line, and each second Then line.
.claude/plugin/skills/plan/formats.md:8:Run `python3 scripts/map_rule.py` after you write the map. It names each missing heading.
.claude/plugin/skills/plan/formats.md:23:Run `python3 scripts/map_rule.py` after you write a decision ticket. It names each missing line.
.claude/plugin/skills/quick/judge.md:83:1. Run `python3 scripts/judge_diff.py <path of the quick file> <n>...`, with the item numbers of the brief.
.claude/plugin/skills/plan/SKILL.md:23:Run `python3 scripts/preflight.py plan`.
.claude/plugin/skills/plan/SKILL.md:58:2. Choose the decision ticket that Brian names. Otherwise run `python3 scripts/frontier.py <slug> --decisions`.
.claude/plugin/skills/to-spec/SKILL.md:17:Run `python3 scripts/preflight.py to-spec`.
.claude/plugin/skills/to-spec/SKILL.md:35:Run `python3 scripts/tracker_formats_rule.py` after you write the spec. It names each missing header line.
.claude/plugin/skills/review/github.md:7:Run `python3 scripts/review_round.py threads <PR number> --comments-out <scratch>/comments.json`.
.claude/plugin/skills/review/github.md:14:python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --evidence .scratch/<slug>/EVIDENCE.md --comments <scratch>/comments.json --owner "$(gh repo view --json owner --jq .owner.login)"
.claude/plugin/skills/review/github.md:30:- A reply in a review thread: Run `python3 scripts/review_round.py reply <PR number> --thread <databaseId> --body-file <file>`.
.claude/plugin/skills/review/github.md:31:- A reply to a PR comment or a review body: Run `python3 scripts/review_round.py reply <PR number> --body-file <file>`. Quote the first line of the comment, so Brian sees which one it answers.
.claude/plugin/skills/review/github.md:32:- The round comment: Run `python3 scripts/review_round.py round <PR number> --body-file <file>`.
.claude/plugin/skills/quick/SKILL.md:23:Run `python3 scripts/preflight.py quick`.
.claude/plugin/skills/quick/SKILL.md:72:2. Run `python3 scripts/worktree.py <branch> main`.
.claude/plugin/skills/quick/SKILL.md:171:4. Run `python3 scripts/names.py <file> "<prefix> <title>"`.
.claude/plugin/skills/to-tickets/SKILL.md:19:Run `python3 scripts/preflight.py to-tickets <slug>`.
.claude/plugin/skills/to-tickets/SKILL.md:39:Run `python3 scripts/tracker_formats_rule.py` after you write the tickets. It names each missing header line.
.claude/plugin/skills/implement/pr.md:20:   Run `python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --feature .scratch/<slug> --commits main..HEAD`.
.claude/plugin/skills/implement/pr.md:29:   Run `python3 scripts/names.py <file> "<the PRD title>"`.
.claude/plugin/skills/review/SKILL.md:19:Run `python3 scripts/preflight.py review`.
.claude/plugin/skills/review/SKILL.md:23:3. The head branch is the Spec branch `<slug>`. Find its worktree with `git worktree list`. If it has none, run `python3 scripts/worktree.py <slug> main`.
.claude/plugin/skills/implement/build.md:11:1. Run `python3 scripts/worktree.py <slug> main`.
.claude/plugin/skills/implement/build.md:17:Run `python3 scripts/frontier.py <slug>` in the Spec worktree.
.claude/plugin/skills/implement/build.md:25:1. Run `python3 scripts/worktree.py <slug>-<NN> <slug>`.
.claude/plugin/skills/implement/build.md:58:1. Run `python3 scripts/merge_ticket.py <slug>-<NN>`.
.claude/plugin/skills/implement/build.md:80:6. For each group, run `python3 scripts/worktree.py <slug>-fix-<letter> <slug>`.
.claude/plugin/skills/quick/format.md:9:Run `python3 scripts/quick_file_rule.py` after you write the quick file. It names a Kind that is not one kind, more than five items, and a bad Test verdict value.
.claude/plugin/skills/retro/SKILL.md:25:Run `python3 scripts/preflight.py retro`.
.claude/plugin/skills/retro/SKILL.md:42:Run `python3 scripts/retro_run.py <argument>`.
.claude/plugin/skills/implement/judge.md:68:   python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --evidence .scratch/<slug>/EVIDENCE.md
.claude/plugin/skills/implement/judge.md:114:1. Run `python3 scripts/judge_diff.py .scratch/<slug>/VERDICTS.md AT-<n> AT-<m>`.
.claude/plugin/skills/implement/SKILL.md:21:Run `python3 scripts/preflight.py implement <slug>`.
```

`docs/agents/codex.md:94` holds `Run \`python3 scripts/codex_doctor.py\`.` That file is not a skill.

## AT-52: the lines of code of each new script

Method: `ast` and `tokenize` of the Python standard library. A line counts when it holds a code token. A docstring of the module, a class, or a function does not count. A comment line and a blank line do not count. For a `.mjs` file, a line counts when it is not blank, not a `//` comment, and not in a `/* */` block. The total column is `wc -l`.

| Script | Kind | Ticket | Lines of code | Total lines |
| --- | --- | --- | ---: | ---: |
| `scripts/acceptance_rule.py` | Rule test | 05 | 41 | 53 |
| `scripts/codex_doctor.py` | Step script | 13 | 66 | 90 |
| `scripts/frontier.py` | Step script | 09 | 46 | 70 |
| `scripts/judge_diff.py` | Step script | 10 | 80 | 107 |
| `scripts/lockfile_rule.py` | Rule test | 01 | 33 | 45 |
| `scripts/main_guard.py` | Rule test (hook) | 01 | 28 | 41 |
| `scripts/map_rule.py` | Rule test | 04 | 45 | 60 |
| `scripts/merge_ticket.py` | Step script | 08 | 72 | 107 |
| `scripts/names.py` | Step script and verdict caller | 02 | 52 | 80 |
| `scripts/pr_record.py` | verdict module | 03 | 119 | 156 |
| `scripts/preflight.py` | Step script | 07 | 88 | 126 |
| `scripts/quick_file_rule.py` | Rule test | 05 | 33 | 45 |
| `scripts/retro_run.py` | Step script | 12 | 116 | 164 |
| `scripts/review_round.py` | Step script | 11 | 105 | 147 |
| `scripts/scripts_lane.py` | Rule test (lane runner) | 01 | 57 | 72 |
| `scripts/tracker_files.py` | shared reader of the tracker Rule tests | 04 | 48 | 78 |
| `scripts/tracker_fixture.py` | test helper | 04 | 110 | 132 |
| `scripts/tracker_formats_rule.py` | Rule test | 04 | 31 | 44 |
| `scripts/tracker_refs_rule.py` | Rule test | 04 | 47 | 64 |
| `scripts/worktree.py` | Step script | 08 | 51 | 76 |
| `packages/design/lint/rules/test-calls.mjs` | lint rule | 06 | 9 | 15 |
| `packages/design/lint/rules/test-no-fake-timers-with-motion.mjs` | lint rule | 06 | 23 | 29 |
| `packages/design/lint/rules/test-no-global-write.mjs` | lint rule | 06 | 39 | 49 |
| `packages/design/lint/rules/test-no-hand-restore.mjs` | lint rule | 06 | 25 | 33 |
| `packages/design/lint/rules/test-no-module-spy.mjs` | lint rule | 06 | 26 | 36 |
| `packages/design/lint/rules/test-no-storage-spy.mjs` | lint rule | 06 | 19 | 27 |

Each count is 120 or less, so no ticket needs an approval comment of Brian.
`scripts/tracker_fixture.py` is a test helper: only the tests of the tracker Rule tests import it. The cap counts a script without its tests, so the cap does not apply to it. It is in the table so that nothing hides it.
`scripts/tracker_files.py` is the shared reader of the tracker Rule tests. Brian said on 2026-12-09 that the table counts it.
This spec also changes two old scripts: `scripts/verdict.py` (+37 lines, 232 lines of code now) and `scripts/queue.py` (+12 lines). The cap names new scripts only.

## AT-53: the size of the text at the end

Command: `wc -c` on the 29 in-scope files at the head of the Spec branch. The start column is `git ls-tree -r -l f850659e`. The spec adds no file to the scope list.

| File | Start | End | Change |
| --- | ---: | ---: | ---: |
| `AGENTS.md` | 7189 | 6754 | -435 |
| `apps/site/AGENTS.md` | 10179 | 9408 | -771 |
| `apps/pipeline/AGENTS.md` | 2720 | 2720 | 0 |
| `.codex/config.toml` | 1945 | 1924 | -21 |
| `docs/agents/codex.md` | 5331 | 4506 | -825 |
| `docs/agents/domain.md` | 1531 | 1531 | 0 |
| `docs/agents/issue-tracker.md` | 7946 | 7664 | -282 |
| `docs/agents/state.md` | 1265 | 1125 | -140 |
| `docs/agents/triage-labels.md` | 2582 | 2498 | -84 |
| `implement/SKILL.md` | 4660 | 3916 | -744 |
| `implement/build.md` | 7963 | 6364 | -1599 |
| `implement/evidence.md` | 14000 | 13934 | -66 |
| `implement/judge.md` | 7678 | 7460 | -218 |
| `implement/pr.md` | 5071 | 5284 | 213 |
| `plan/SKILL.md` | 5062 | 4893 | -169 |
| `plan/build-out.md` | 1203 | 1203 | 0 |
| `plan/formats.md` | 1821 | 1260 | -561 |
| `quick/SKILL.md` | 14508 | 13845 | -663 |
| `quick/format.md` | 8202 | 6663 | -1539 |
| `quick/judge.md` | 5696 | 5817 | 121 |
| `retro/SKILL.md` | 10448 | 6575 | -3873 |
| `review/SKILL.md` | 5750 | 5157 | -593 |
| `review/github.md` | 3096 | 1914 | -1182 |
| `to-acceptance/SKILL.md` | 2898 | 2733 | -165 |
| `to-acceptance/format.md` | 1297 | 239 | -1058 |
| `to-spec/SKILL.md` | 2451 | 2156 | -295 |
| `to-tickets/SKILL.md` | 3427 | 2858 | -569 |
| `verify/SKILL.md` | 5603 | 5603 | 0 |
| `verify/flows.json` | 6842 | 6842 | 0 |
| **Total** | **158364** | **142846** | **-15518** |

The end total is 142846 bytes. That is 15518 bytes, or 9.8 percent, less than the start.

## AT-54: the time of the scripts lane

Command: `/usr/bin/time -p python3 -B scripts/scripts_lane.py scripts`. This is the scripts lane of `make check-fast`. `pgrep -fl 'make check-fast'` found no other check before each run. The load is the 1-minute load average of `uptime` before each run.

| Run | Load | Tests | Real time |
| --- | ---: | ---: | ---: |
| 1 | 6.14 | 381 | 24.25 s |
| 2 | 9.30 | 381 | 22.94 s |
| 3 | 8.81 | 381 | 21.57 s |

The median is 22.94 s for 381 tests. The start was 22 s for 276 tests.

## AT-55: no test asserts a deleted prose line

`make check-scripts` passes: `Ran 396 tests in 23.754s`, `OK`.

The diff of `scripts/test_skill_smoke.py` and `scripts/test_retro_skill.py` against `main` removes these text asserts. A test of a script replaces each one.

| Removed test | Test of the script |
| --- | --- |
| `test_retro_starts_with_the_merge_sweep` | `scripts/test_preflight.py`: `test_the_merge_sweep_runs_first_and_a_failed_td_call_stops_nothing` |
| `test_retro_reads_the_claude_log_and_the_codex_log` | `scripts/test_retro_run.py`: `test_with_no_log_folder_it_reads_the_claude_log_and_the_codex_log_of_home` |
| `test_retro_prints_the_stage_times` | `scripts/test_retro_run.py`: `test_pr_109_prints_its_branch_its_pr_and_one_line_per_stage` |
| `test_retro_checks_each_task_for_a_manager_name` | `scripts/test_queue.py`: `test_an_add_with_a_manager_name_prints_no_td_command_and_exits_1` |
| `test_retro_says_no_log_matched_when_no_log_is_left_in_the_time_window` | `scripts/test_retro_run.py`: `test_a_log_out_of_the_window_or_with_no_branch_gives_no_log_and_no_stage_times` |
| `test_retro_keeps_each_stage_line_to_its_shape` | `scripts/test_retro_run.py`: `test_pr_109_prints_its_branch_its_pr_and_one_line_per_stage` |
| `ImplementJudgeHardStopTest` (Then line before the Revision line) | `scripts/slow/test_pr_record_commits.py`: `test_at_19_a_changed_then_line_with_no_revision_is_an_offense` |

`test_retro_names_each_record_file_and_each_ci_run_that_it_read` stays. It now reads the section `Step 1: find the run`, because the old sections Step 2 and Step 3 went. `scripts/test_retro_run.py` also has `test_each_record_file_and_each_ci_run_is_named`.

## AT-57: each added line of the text diff

Command: `git diff -U0 main...agent-text-checks` of the 29 in-scope files. The ticket of each line comes from `git blame` at the head. This list gives no verdict.

The kinds:

- **Run**: one sentence "Run `python3 scripts/<name>.py <arguments>`."
- **Run, with more words**: a Run of a script of this spec, with more words in the same line.
- **renumber**: a kept line with only its list number changed.
- **step reference**: a kept line with a changed step number in its text.
- **cut**: a kept line with words removed and no word added. A comma or a colon can become a period.
- **new words**: a line with words that the old text did not hold.
- **blank**: an empty line after a Run line.
- **tracker data**: a row of `docs/agents/state.md`.

No added line is a join of two kept lines.

| Kind | Lines |
| --- | ---: |
| Run | 19 |
| Run, with more words | 16 |
| renumber | 21 |
| step reference | 2 |
| cut | 21 |
| new words | 8 |
| blank | 9 |
| tracker data | 1 |
| **Total** | **97** |

The two step references and the one line of "step reference and new words" count apart: the second is under new words. The merge line `review/SKILL.md:23` counts under Run, with more words.

| Line | Ticket | Kind | Text |
| --- | --- | --- | --- |
| `AGENTS.md:9` | 01 | cut (tail of the line; the comma becomes a period) | The root holds one uv workspace and one pnpm workspace. |
| `AGENTS.md:25` | 01 | cut (tail of the line) | 1. `main` is the record branch. |
| `apps/site/AGENTS.md:43` | 06 | cut (tail of the line) | The preload gives each test a `fetch` that rejects each call to a host other than `localhost` or `127.0.0.1`, as when the API is down. So no ... |
| `apps/site/AGENTS.md:49` | 06 | cut (tail of the line) | - `requestAnimationFrame` runs about 60 frames each second. Each callback of one frame gets the same time. The frame timer keeps the real `s ... |
| `apps/site/AGENTS.md:51` | 06 | cut (tail of the line) | - A `spyOn(Storage.prototype, "getItem")` acts on `localStorage` and `sessionStorage`, also after the first call. |
| `.codex/config.toml:8` | 01 | cut (tail of the line) | # The GitHub ruleset on main and the skill text keep agents off main, not this sandbox (ADR 0019). |
| `docs/agents/codex.md:94` | 13 | Run | Run `python3 scripts/codex_doctor.py`. |
| `docs/agents/issue-tracker.md:121` | 04 | Run, with more words | Run `python3 scripts/tracker_refs_rule.py` to check each row of the file. |
| `docs/agents/state.md:3` | 04 | Run, with more words | Run `python3 scripts/tracker_refs_rule.py` to check each row of this file. |
| `docs/agents/state.md:12` | to-tickets (pre-build) | tracker data (the state row of this spec, from the to-tickets commit) | \| `agent-text-checks` \| both \| 01 The root guards and ADR 0040 \| none \| \| |
| `docs/agents/triage-labels.md:12` | 03 | cut (tail of the cell) | \| none                       \| `in-review`          \| Merged into its spec branch \| |
| `implement/SKILL.md:17` | 08 | step reference (step 5 becomes step 3) | Then pull the triage of Brian into the Spec worktree. See step 3 of [The Spec branch](build.md#the-spec-branch). |
| `implement/SKILL.md:21` | 07 | Run | Run `python3 scripts/preflight.py implement <slug>`. |
| `implement/SKILL.md:22` | 07 | blank | (blank) |
| `implement/SKILL.md:25` | 07 | renumber | 3. Read the PRD, `ACCEPTANCE.md`, each ticket, `docs/agents/issue-tracker.md`, and the Workflow section of `GLOSSARY.md`. |
| `implement/build.md:11` | 08 | Run | 1. Run `python3 scripts/worktree.py <slug> main`. |
| `implement/build.md:12` | 08 | renumber | 2. If `main` has commits that the Spec branch does not have, run `git merge --no-edit main` in the Spec worktree. A conflict stops the build ... |
| `implement/build.md:13` | 08 | renumber | 3. Run `python3 scripts/queue.py pull <slug>` in the Spec worktree. Commit each changed `Status:` line. |
| `implement/build.md:17` | 09 | Run, with more words | Run `python3 scripts/frontier.py <slug>` in the Spec worktree. |
| `implement/build.md:25` | 08 | Run | 1. Run `python3 scripts/worktree.py <slug>-<NN> <slug>`. |
| `implement/build.md:26` | 08 | renumber | 2. Start a fresh subagent. Give it the brief below. Start the subagents of one frontier at the same time, within the limit of the harness. |
| `implement/build.md:58` | 08 | Run | 1. Run `python3 scripts/merge_ticket.py <slug>-<NN>`. |
| `implement/build.md:59` | 08 | step reference (step 5 becomes step 3); renumber | 2. If the merge has a conflict, resolve it yourself in the Spec worktree. Load the skill `resolving-merge-conflicts`. Start no subagent for  ... |
| `implement/build.md:60` | 08 | cut inside the line | 3. If the check fails, send the failure to the subagent of the ticket, with the conflicted files and the red output. |
| `implement/build.md:61` | 08 | renumber | 4. Find the frontier again, and build each new ticket. |
| `implement/build.md:80` | 08 | Run, with more words | 6. For each group, run `python3 scripts/worktree.py <slug>-fix-<letter> <slug>`. |
| `implement/build.md:82` | 08 | step reference and new words ("Skip steps 6 and 9, the Status and the frontier" becomes "Skip step 4, the frontier") | 8. Merge each fix branch into the Spec branch under the merge rule of stage 1, one at a time. Read `<slug>-fix-<letter>` for `<slug>-<NN>`.  ... |
| `implement/evidence.md:5` | 03 | cut inside the line | The evidence states what the instrument showed. Only the Judge gives a Test verdict, in stage 4 (ADR 0026). |
| `implement/evidence.md:137` | 03 | cut (tail of the line) | Set the `Action` of each entry to one of three values. Set the action of each entry before the evidence commit. |
| `implement/judge.md:84` | 03 | cut (tail of the line) | A FAIL gets one fix round. |
| `implement/judge.md:114` | 10 | Run | 1. Run `python3 scripts/judge_diff.py .scratch/<slug>/VERDICTS.md AT-<n> AT-<m>`. |
| `implement/judge.md:115` | 10 | new words ("If another line changed," becomes "On an Offense,") | 2. On an Offense, run `git checkout -- .scratch/<slug>/VERDICTS.md`. Then start a fresh Judge on the named tests. |
| `implement/judge.md:134` | 03 | cut (tail of the line) | Never change `ACCEPTANCE.md` to make a test pass. An acceptance test changes only with `4ag:to-acceptance` and Brian. After Brian approves a ... |
| `implement/pr.md:20` | 03 | Run |    Run `python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --feature .scratch/<slug> --commits  ... |
| `implement/pr.md:29` | 02 | Run |    Run `python3 scripts/names.py <file> "<the PRD title>"`. |
| `plan/SKILL.md:23` | 07 | Run | Run `python3 scripts/preflight.py plan`. |
| `plan/SKILL.md:24` | 07 | blank | (blank) |
| `plan/SKILL.md:57` | 09 | cut (tail of the line: the grep of the decision tickets goes) | 1. Work in the worktree of the Spec branch `<slug>`. Run `python3 scripts/queue.py pull <slug>` there, and commit each changed `Status:` lin ... |
| `plan/SKILL.md:58` | 09 | Run, with more words | 2. Choose the decision ticket that Brian names. Otherwise run `python3 scripts/frontier.py <slug> --decisions`. |
| `plan/formats.md:8` | 04 | Run, with more words | Run `python3 scripts/map_rule.py` after you write the map. It names each missing heading. |
| `plan/formats.md:23` | 04 | Run, with more words | Run `python3 scripts/map_rule.py` after you write a decision ticket. It names each missing line. |
| `quick/SKILL.md:23` | 07 | Run | Run `python3 scripts/preflight.py quick`. |
| `quick/SKILL.md:24` | 07 | blank | (blank) |
| `quick/SKILL.md:27` | 07 | renumber | 3. Read `docs/agents/issue-tracker.md`, ADR 0033 in `docs/adr/`, and the Workflow section of `GLOSSARY.md`. |
| `quick/SKILL.md:72` | 08 | Run | 2. Run `python3 scripts/worktree.py <branch> main`. |
| `quick/SKILL.md:73` | 08 | renumber | 3. In the worktree, write the quick file in the shape of [`format.md`](format.md). The path is `.scratch/bugs/<slug>.md` for Bugs, or `.scra ... |
| `quick/SKILL.md:74` | 08 | renumber | 4. Commit the quick file with the message `Quick run: <title>`. The hook must pass. |
| `quick/SKILL.md:75` | 08 | renumber | 5. For each item from the queue, run `python3 scripts/queue.py take "<task name>" <path of the quick file>`. This puts the key line first in ... |
| `quick/SKILL.md:76` | 08 | renumber | 6. Run `python3 scripts/queue.py push <path of the quick file>`. The task gets the label `in-progress`. |
| `quick/SKILL.md:171` | 02 | Run | 4. Run `python3 scripts/names.py <file> "<prefix> <title>"`. |
| `quick/SKILL.md:193` | 10 | cut inside the line | - Never write a Test verdict. See [`judge.md`](judge.md). |
| `quick/format.md:9` | 05 | Run, with more words | Run `python3 scripts/quick_file_rule.py` after you write the quick file. It names a Kind that is not one kind, more than five items, and a b ... |
| `quick/format.md:117` | 10 | cut inside the line | Only the quick Judge gives a Test verdict. See [`judge.md`](judge.md). |
| `quick/format.md:166` | 02 | cut inside the line | Write each item in terms of code and behavior, never a person. The quick file may hold a name. The PR may not. |
| `quick/judge.md:33` | 10 | new words (", the path of the quick file," and "other"; AT-45 asks for them) | Give it the brief below, word for word. Fill in question 1 for the kind of the run, the path of the quick file, and the items. Add nothing e ... |
| `quick/judge.md:52` | 10 | new words ("except the quick file", "more"; AT-45 asks for them) | Run no command. Read no code, no diff, and no git history. Read no file except the quick file, with one more exception: open an image file t ... |
| `quick/judge.md:74` | 10 | new words (a new instruction to the quick Judge; AT-45 asks for it) | Write each line into <path of the quick file>, from `Test verdict:` to its end, in place of the `Test verdict:` line of its item. Change no  ... |
| `quick/judge.md:75` | 10 | blank | (blank) |
| `quick/judge.md:81` | 10 | new words (heading "Copy and commit the reply" becomes "Check and commit the round") | ## Check and commit the round |
| `quick/judge.md:83` | 10 | Run, with more words | 1. Run `python3 scripts/judge_diff.py <path of the quick file> <n>...`, with the item numbers of the brief. |
| `quick/judge.md:84` | 10 | new words (the Offense step of the judge_diff Run line) | 2. On an Offense, run `git checkout -- <path of the quick file>`. Then start a fresh quick Judge with the same brief. |
| `quick/judge.md:85` | 10 | renumber | 3. Commit the file alone, with the message `Record the Test verdicts of the quick Judge`. The hook must pass. |
| `quick/judge.md:102` | 10 | new words (the new heading name) | 5. Check and commit the round, as above. |
| `retro/SKILL.md:25` | 07 | Run | Run `python3 scripts/preflight.py retro`. |
| `retro/SKILL.md:26` | 07 | blank | (blank) |
| `retro/SKILL.md:29` | 07 | renumber | 3. Read ADR 0033 in `docs/adr/` and the Workflow section of `GLOSSARY.md`. |
| `retro/SKILL.md:42` | 12 | Run | Run `python3 scripts/retro_run.py <argument>`. |
| `retro/SKILL.md:44` | 12 | renumber | 1. For both, read the PR comments: `gh pr view <PR number> --comments`. Note each FAIL from Brian and each review comment. |
| `retro/SKILL.md:45` | 12 | renumber | 2. For a spec build, read the logs of the subagents too. The struggle of a ticket shows in the log of its subagent. |
| `retro/SKILL.md:46` | 12 | renumber | 3. Name each record file that you read in the reply, such as `EVIDENCE.md` and `VERDICTS.md`, and the id of each CI run. |
| `retro/SKILL.md:47` | 12 | renumber | 4. Name each log file that you read in the reply, with its full path. |
| `retro/SKILL.md:97` | 02 | renumber | 2. Run `python3 scripts/queue.py add <section> "<title>" --description "<text>"`. The section is `Bugs`, `Quick Wins`, or `Ideas`. Make each ... |
| `review/SKILL.md:19` | 07 | Run | Run `python3 scripts/preflight.py review`. |
| `review/SKILL.md:20` | 07 | blank | (blank) |
| `review/SKILL.md:22` | 07 | renumber | 2. Read the PR: `gh pr view <PR number> --json number,state,baseRefName,headRefName,headRefOid,url`. If it is not open, or its base is not ` ... |
| `review/SKILL.md:23` | 07 merge (08 text) | renumber, and the git worktree command becomes a Run of worktree.py inside the line (merge of 07 and 08) | 3. The head branch is the Spec branch `<slug>`. Find its worktree with `git worktree list`. If it has none, run `python3 scripts/worktree.py ... |
| `review/SKILL.md:24` | 07 | renumber | 4. Run `git pull --ff-only` in the worktree. Read `.scratch/<slug>/PRD.md` and `.scratch/<slug>/ACCEPTANCE.md`. |
| `review/SKILL.md:28` | 11 | cut (the colon and the two bullets go; the colon becomes a period) | 1. Read the comments with the commands of [`github.md`](github.md). Find each comment that needs an action. |
| `review/SKILL.md:33` | 11 | cut (tail of the line) | 6. Reply to each comment, as [`github.md`](github.md#replies) shows. |
| `review/SKILL.md:34` | 11 | cut inside the line | 7. Post one round comment: one line for each action. Give Brian the same list in the session. |
| `review/github.md:3` | 11 | cut inside the line | Run each command in the worktree of the Spec branch. Write each file in a scratch folder outside the repo, `<scratch>`, not in the worktree. |
| `review/github.md:7` | 11 | Run | Run `python3 scripts/review_round.py threads <PR number> --comments-out <scratch>/comments.json`. |
| `review/github.md:28` | 11 | cut (tail of the line) | Write each reply to a file. |
| `review/github.md:30` | 11 | Run, with more words | - A reply in a review thread: Run `python3 scripts/review_round.py reply <PR number> --thread <databaseId> --body-file <file>`. |
| `review/github.md:31` | 11 | Run, with more words | - A reply to a PR comment or a review body: Run `python3 scripts/review_round.py reply <PR number> --body-file <file>`. Quote the first line ... |
| `review/github.md:32` | 11 | Run, with more words | - The round comment: Run `python3 scripts/review_round.py round <PR number> --body-file <file>`. |
| `to-acceptance/SKILL.md:19` | 07 | Run | Run `python3 scripts/preflight.py to-acceptance <slug>`. |
| `to-acceptance/SKILL.md:20` | 07 | blank | (blank) |
| `to-acceptance/SKILL.md:21` | 07 | renumber | 1. Read the spec. Read this conversation for the example values, the limits, and the failure cases that Brian named. |
| `to-acceptance/format.md:5` | 05 | Run, with more words | Run `python3 scripts/acceptance_rule.py` after you write the file. It names each bad id, each missing line, and each second Then line. |
| `to-spec/SKILL.md:17` | 07 | Run | Run `python3 scripts/preflight.py to-spec`. |
| `to-spec/SKILL.md:18` | 07 | blank | (blank) |
| `to-spec/SKILL.md:35` | 04 | Run, with more words | Run `python3 scripts/tracker_formats_rule.py` after you write the spec. It names each missing header line. |
| `to-tickets/SKILL.md:19` | 07 | Run | Run `python3 scripts/preflight.py to-tickets <slug>`. |
| `to-tickets/SKILL.md:20` | 07 | blank | (blank) |
| `to-tickets/SKILL.md:22` | 07 | renumber | 2. Read both files, `docs/agents/issue-tracker.md`, and `docs/agents/state.md`. |
| `to-tickets/SKILL.md:39` | 04 | Run, with more words | Run `python3 scripts/tracker_formats_rule.py` after you write the tickets. It names each missing header line. |

Paths of skill files start at `.claude/plugin/skills/`.

Other facts of the scope:

- `apps/pipeline/AGENTS.md` and `docs/agents/domain.md` have no change.
- `GLOSSARY.md` is outside the 29 files. It gets three new terms, `Rule test`, `Offense`, and `Step script`, from the planning commit `da0d2332` and not from a ticket.
- `.claude/plugin/skills/quick/format.md` keeps a list numbered 2, 3, 4, 6, 7, 8, 9 at lines 15 to 21, because ticket 05 cut items 1 and 5 and changed no number.

## AT-58: no script builds the fix groups

`git ls-files scripts`, without fixtures and tests:

```text
scripts/acceptance_rule.py
scripts/apt_cache_rule.py
scripts/changed_apps.py
scripts/codex_doctor.py
scripts/frontier.py
scripts/judge_diff.py
scripts/lockfile_rule.py
scripts/main_guard.py
scripts/map_rule.py
scripts/merge_ticket.py
scripts/names.py
scripts/parallel.py
scripts/pr_record.py
scripts/preflight.py
scripts/queue.py
scripts/quick_file_rule.py
scripts/rebuild.py
scripts/rerun.py
scripts/retro_run.py
scripts/retry_rule.py
scripts/review_round.py
scripts/scope.py
scripts/scripts_lane.py
scripts/slow/__init__.py
scripts/slow/test_merge_ticket.py
scripts/slow/test_pr_record_commits.py
scripts/slow/test_preflight_git.py
scripts/tracker_files.py
scripts/tracker_fixture.py
scripts/tracker_formats_rule.py
scripts/tracker_refs_rule.py
scripts/verdict.py
scripts/worktree.py
```

No script name or docstring names a fix group. The build text still holds the fix groups, in `.claude/plugin/skills/implement/build.md`:

```text
78:4. Sort the findings into groups that share no file. Two findings that share a file go in the same group. Give each group a letter: `a`, `b`, and so on.
79:5. Check that no two groups share a file. Write the table of the groups, with the findings and the files of each.
80:6. For each group, run `python3 scripts/worktree.py <slug>-fix-<letter> <slug>`.
81:7. Start a fresh subagent per group. Start the subagents of all groups at the same time, within the limit of the harness. Give each one the brief below.
```

## AT-59: the ruleset main

The orchestrator records it after the PR opens.

## AT-60: the work of fast-loop

`git worktree list` lists nine worktrees of `fast-loop`:

```text
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop              e3d46541 [fast-loop]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-01           e3d46541 [fast-loop-01]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-04           115cb6b2 [fast-loop-04]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-06           e3d46541 [fast-loop-06]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-07           e3d46541 [fast-loop-07]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-08           e3d46541 [fast-loop-08]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-10           e3d46541 [fast-loop-10]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-11           e3d46541 [fast-loop-11]
/Users/brian.kwon/repos/4thandgoal/.claude/worktrees/fast-loop-13           e3d46541 [fast-loop-13]
```

`git log -1 --oneline fast-loop-04`: `115cb6b2 fast-loop: each CI job checks out no evidence file`.
`fast-loop` is at `e3d46541`, and `fast-loop-04` is at `115cb6b2`.
