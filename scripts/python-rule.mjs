/**
 * The rule on new Python: a script under scripts/ or bin/ is a .mjs file with a bun:test test, and Node runs it.
 * The Python files of KEPT stay until a change moves them. A test test_<name>.py of a kept <name>.py passes.
 * A kept name with no file is an offense, so the list gets shorter with each delete.
 * Run `node scripts/python-rule.mjs`. The exit code is 1 on an offense.
 */
import { readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const FOLDERS = ["scripts", "bin"];
export const KEPT = [
  "scripts/acceptance_rule.py",
  "scripts/api_change.py",
  "scripts/apt_cache_rule.py",
  "scripts/changed_apps.py",
  "scripts/chart_cache_move.py",
  "scripts/ci_select.py",
  "scripts/git_env.py",
  "scripts/git_env_rule.py",
  "scripts/heavy_run.py",
  "scripts/judge_diff.py",
  "scripts/live_data_rule.py",
  "scripts/lockfile_rule.py",
  "scripts/main_guard.py",
  "scripts/main_run.py",
  "scripts/map_rule.py",
  "scripts/names.py",
  "scripts/parallel.py",
  "scripts/path_readers.py",
  "scripts/plan_file_rule.py",
  "scripts/pr_record.py",
  "scripts/preflight.py",
  "scripts/queue.py",
  "scripts/rebuild.py",
  "scripts/retry_rule.py",
  "scripts/scope.py",
  "scripts/scripts_lane.py",
  "scripts/season_year_rule.py",
  "scripts/select_rule.py",
  "scripts/slow/__init__.py",
  "scripts/slow/test_changed_apps_make.py",
  "scripts/slow/test_heavy_run.py",
  "scripts/slow/test_pipeline_durations.py",
  "scripts/slow/test_pr_record_commits.py",
  "scripts/slow/test_preflight_git.py",
  "scripts/slow/test_queue_git.py",
  "scripts/slow/test_worktree_sparse.py",
  "scripts/test_acceptance_rule.py",
  "scripts/test_adr_index.py",
  "scripts/test_apt_cache_rule.py",
  "scripts/test_babysit_skill.py",
  "scripts/test_changed_apps.py",
  "scripts/test_ci_api_jobs.py",
  "scripts/test_ci_diff_run.py",
  "scripts/test_ci_job_count.py",
  "scripts/test_ci_pipeline_jobs.py",
  "scripts/test_ci_select.py",
  "scripts/test_ci_side_select.py",
  "scripts/test_ci_sparse_checkout.py",
  "scripts/test_ci_unit_shards.py",
  "scripts/test_deploy_api_gate.py",
  "scripts/test_deploy_beside.py",
  "scripts/test_git_env_rule.py",
  "scripts/test_heavy_run.py",
  "scripts/test_judge_diff.py",
  "scripts/test_live_data_rule.py",
  "scripts/test_lockfile_rule.py",
  "scripts/test_main_guard.py",
  "scripts/test_main_run.py",
  "scripts/test_map_rule.py",
  "scripts/test_names.py",
  "scripts/test_parallel.py",
  "scripts/test_path_readers.py",
  "scripts/test_plan_file_rule.py",
  "scripts/test_pr_record.py",
  "scripts/test_preflight.py",
  "scripts/test_preflight_skills.py",
  "scripts/test_queue.py",
  "scripts/test_queue_fix.py",
  "scripts/test_readme_paths.py",
  "scripts/test_rebuild.py",
  "scripts/test_retry_rule.py",
  "scripts/test_scope.py",
  "scripts/test_scripts_lane.py",
  "scripts/test_select_rule.py",
  "scripts/test_skill_smoke.py",
  "scripts/test_tracker_formats_rule.py",
  "scripts/test_tracker_refs_rule.py",
  "scripts/test_verdict.py",
  "scripts/test_verdict_plan.py",
  "scripts/test_verdict_section.py",
  "scripts/test_worktree.py",
  "scripts/tracker_files.py",
  "scripts/tracker_fixture.py",
  "scripts/tracker_formats_rule.py",
  "scripts/tracker_refs_rule.py",
  "scripts/verdict.py",
  "scripts/worktree.py",
];

function pythonFiles(root, folder) {
  let entries;
  try {
    entries = readdirSync(join(root, folder), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return pythonFiles(root, path);
    return entry.name.endsWith(".py") ? [path] : [];
  });
}

function isTestOfKept(path, keptNames) {
  const name = basename(path);
  return name.startsWith("test_") && keptNames.has(name.slice("test_".length));
}

export function check(root, kept = KEPT) {
  const keptSet = new Set(kept);
  const keptNames = new Set(kept.map((path) => basename(path)));
  const found = FOLDERS.flatMap((folder) => pythonFiles(root, folder));
  const present = new Set(found);
  const added = found
    .filter((path) => !keptSet.has(path) && !isTestOfKept(path, keptNames))
    .map(
      (path) =>
        `${path}: a new Python script. Brian wants no new Python in scripts/ or bin/: write it as a .mjs file with a bun:test test.`,
    );
  const gone = kept
    .filter((path) => !present.has(path))
    .map(
      (path) =>
        `${path}: a kept name with no file. Fix: remove its line from KEPT in scripts/python-rule.mjs.`,
    );
  return { kept: kept.length, offenses: [...added, ...gone].sort() };
}

if (import.meta.main) {
  const { kept, offenses } = check(ROOT);
  for (const offense of offenses) console.log(offense);
  const word = offenses.length === 1 ? "offense" : "offenses";
  console.log(`${offenses.length ? "fail" : "ok"}: ${kept} kept files, ${offenses.length} ${word}`);
  process.exitCode = offenses.length ? 1 : 0;
}
