Source: .scratch/agent-text-checks/RECORD.md at 49398ffb, the section "AT-52". Copied as it is. The runs of that section are at aaca3664 or 57ddb376, as the file says.

## AT-52: the lines of code of each new script

Method: `ast` and `tokenize` of the Python standard library. A line counts when it holds a code token. A docstring of the module, a class, or a function does not count. A comment line and a blank line do not count. For a `.mjs` file, a line counts when it is not blank, not a `//` comment, and not in a `/* */` block. The total column is `wc -l`.

| Script | Kind | Ticket and fix | Lines of code | Total lines |
| --- | --- | --- | ---: | ---: |
| `scripts/acceptance_rule.py` | Rule test | 05 | 41 | 53 |
| `scripts/codex_doctor.py` | Step script | 13, S4 | 66 | 90 |
| `scripts/frontier.py` | Step script | 09 | 46 | 70 |
| `scripts/judge_diff.py` | Step script | 10, S8 | 83 | 110 |
| `scripts/lockfile_rule.py` | Rule test | 01 | 33 | 45 |
| `scripts/main_guard.py` | Rule test (hook) | 01 | 28 | 41 |
| `scripts/map_rule.py` | Rule test | 04 | 45 | 60 |
| `scripts/merge_ticket.py` | Step script | 08, S5 | 76 | 112 |
| `scripts/names.py` | Step script and verdict caller | 02 | 52 | 80 |
| `scripts/pr_record.py` | verdict module | 03, S6 | 119 | 157 |
| `scripts/preflight.py` | Step script | 07 | 88 | 126 |
| `scripts/quick_file_rule.py` | Rule test | 05 | 33 | 45 |
| `scripts/retro_run.py` | Step script | 12, S7 | 116 | 164 |
| `scripts/review_round.py` | Step script | 11 | 105 | 147 |
| `scripts/scripts_lane.py` | Rule test (lane runner) | 01 | 57 | 72 |
| `scripts/tracker_files.py` | shared reader of the tracker Rule tests | 04, S2 | 48 | 78 |
| `scripts/tracker_fixture.py` | test helper | 04, S2 | 110 | 132 |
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
This spec also changes two old scripts: `scripts/verdict.py` goes from 203 to 232 lines of code, and `scripts/queue.py` from 589 to 598. The cap names new scripts only.
