# 05: A PR gets a diff run and main gets a full run

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-9, AT-11, AT-14, AT-15, AT-16, AT-18 and AT-22.

**App:** both

**What to build:** A first job of `Check` writes the selected groups. Each job runs only when selected. The gate passes on a skip and fails on a failure. A push to `main` runs every group, except a weekly publish.

**Blocked by:** 02, 04.

**Status:** done

- [x] A first job writes the selected groups, and each later job runs only when selected.
- [x] The gate job passes on a skipped job and fails on a failed or cancelled selected job, as AT-15 and AT-16 ask.
- [x] A push to `main` selects every group. A push that changes only weekly publish paths gets the select rule.
- [x] A records-only PR runs the tracker rule test.
- [x] The real CI log of a `.scratch`-only PR before this ticket is in the close comment, with the count of site tests that ran.

## Comments

The real CI log of the last `.scratch`-only PR before this ticket: PR #26 "Manager brain: tickets 01 to 11 are done", run 42860913764 of `Check` on 2026-11-10, a `pull_request` run of 7 min 53 s. Its `site` job, job 129986468272, ran 1137 site unit tests in 113 files, with `src/tracker-rule.test.ts` (7 tests), and 329 browser tests (23, 139, 135, and 32 in 4 Playwright runs). No `.scratch`-only PR ran after `BUN_TEST_BASE` came in on 2026-11-21 (f49d5eaa), so no real log shows the count under `--changed`. Now the select job gives such a PR the job `rule-tests`, which runs the tracker rule tests and the README rule tests of both apps.

The jobs, the gate, and the select rule of CI have tests over the real workflow and the real gate script: `scripts/test_ci_select.py` and `scripts/test_ci_diff_run.py`. A local run of the commands of `rule-tests` for a `.scratch` path passed 22 pytest tests and 18 Bun tests. The real CI runs of AT-14, AT-15, AT-16, and AT-18 wait for the evidence stage.

2026-12-10: Closes with the squash merge of the spec PR.
