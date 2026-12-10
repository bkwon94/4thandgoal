Source: .scratch/agent-text-checks/RECORD.md at 49398ffb, the section "AT-55". Copied as it is. The runs of that section are at aaca3664 or 57ddb376, as the file says.

## AT-55: no test asserts a deleted prose line

`make check-scripts` passes: `Ran 402 tests in 21.899s`, `OK`.

The diff of `scripts/test_skill_smoke.py` and `scripts/test_retro_skill.py` against `main` removes these text asserts. A test of a script replaces each one.

| Removed test | Test of the script |
| --- | --- |
| `test_retro_starts_with_the_merge_sweep` | `scripts/test_preflight.py`: `test_the_merge_sweep_runs_first_and_a_failed_td_call_stops_nothing` |
| `test_retro_reads_the_claude_log_and_the_codex_log` | `scripts/test_retro_run.py`: `test_with_no_log_folder_it_reads_the_claude_log_and_the_codex_log_of_home` |
| `test_retro_prints_the_stage_times` | `scripts/test_retro_run.py`: `test_pr_109_prints_its_branch_its_pr_and_one_line_per_stage` |
| `test_retro_checks_each_task_for_a_manager_name` | `scripts/test_queue.py`: `test_an_add_with_a_manager_name_prints_no_td_command_and_exits_1` |
| `test_retro_names_each_record_file_and_each_ci_run_that_it_read` | `scripts/test_retro_run.py`: `test_each_record_file_and_each_ci_run_is_named` |
| `test_retro_says_no_log_matched_when_no_log_is_left_in_the_time_window` | `scripts/test_retro_run.py`: `test_a_log_out_of_the_window_or_with_no_branch_gives_no_log_and_no_stage_times` |
| `test_retro_keeps_each_stage_line_to_its_shape` | `scripts/test_retro_run.py`: `test_pr_109_prints_its_branch_its_pr_and_one_line_per_stage` |
| `ImplementJudgeHardStopTest` (Then line before the Revision line) | `scripts/slow/test_pr_record_commits.py`: `test_at_19_a_changed_then_line_with_no_revision_is_an_offense` |
