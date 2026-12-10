Source: .scratch/agent-text-checks/RECORD.md at 49398ffb, the section "AT-58". Copied as it is. The runs of that section are at aaca3664 or 57ddb376, as the file says.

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
80:6. For each group:
82:7. Start a fresh subagent per group. Start the subagents of all groups at the same time, within the limit of the harness. Give each one the brief below.
```
