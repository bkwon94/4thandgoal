# A PR gets a diff run, and the full run on main gates the deploy

This ADR amends ADRs 0019 and 0037. Each PR ran every test, so a one-line fix waited 7 to 10 min for a green `Check`,
and a PR of records only waited as long. The commit hook ran every site test on a one-app change, and parallel agents
stacked heavy runs until tests failed their 5 s timeouts. Brian decided the rules below in the spec `fast-loop` on
2026-11-29 (`.scratch/fast-loop/PRD.md`, decision tickets 01 to 10).

## The rules

- **The select rule.** One rule maps a set of changed paths to the tests that must run. The commit hook,
  `make check-fast`, the agent runs, and `Check` call the same rule, so a green local run predicts a green diff run.
  A path that the rule does not know forces the full set, so the rule fails safe.
- **The diff run.** `Check` on a PR runs only the jobs that the select rule picks from the changed paths. The gate job
  `check` passes a skipped job and fails a failed or cancelled one. `Rerun` and `Rebuild` read the scope of the diff
  in a first job of their own, so a PR of records only pays no full checkout there either.
- **The browser tests.** In a diff run, only a path that the browser tests own selects `site-browser`: `apps/site/e2e/`,
  the Playwright config, `playwright-timings.json`, `apps/site/package.json`, and the scripts of the browser runs. A path
  of site source selects `site-unit` only. So a green diff run of a site source change proves the unit tests, the lint,
  the format, and the types, and not the browser tests. The full run on `main` runs each browser shard and gates the
  deploy on them. A weekly publish still selects `site-browser`, and each path that forces the full set still forces it.
  Brian decided this on 2026-12-10.
- **The full run.** Each push to `main` runs every test, except a weekly publish, which gets the select rule. A red full
  run blocks the deploy, so the live site stays on the last good version. The deploy build runs beside the full run,
  and only the upload waits for green.
- **A soft block.** A PR can merge while `main` is red. Each `4ag` skill reads the last full run at its start, and on red
  it stops and offers a `4ag:quick` Bug run with the job log. No workflow reverts a commit.
- **The lock.** At most 2 heavy runs share the Mac: the hook, `make check-fast`, an evidence run, and a smoke run. A third
  run waits for a free slot and logs its wait time. The lock caps heavy runs, not agents.
- **The cleanup.** Each run stops each server, browser, and background process that it started, and only those. Each
  run removes each worktree that it made, with its `node_modules` and `.next`.
- **The sparse checkout.** Each CI job and each agent worktree drops the evidence files of other features. The files
  stay on `main`, and no history rewrite happens.

The scripts hold each rule and its detail: `scripts/select_rule.py`, `scripts/ci_select.py`, `scripts/main_run.py`,
`scripts/heavy_run.py`, `scripts/worktree.py`, and `apps/site/scripts/run-with-api.mjs` (ADR 0040).

## Why

- **A green PR proves less, and the full run covers the gap.** A diff run can miss a break that the select rule does
  not see. The full run on `main` catches it before the deploy, so the managers never see it.
- **The browser shards set the floor of a site PR.** In 3 real runs, a PR of a one-line site fix took 375, 378, and 375 s,
  against the ceiling of 180 s of AT-12. The last job before the gate was a shard of the 7 browser shards in each run
  (`.scratch/fast-loop/evidence/AT-12/`). The full run on `main` still catches a break in the browser tests before
  the deploy.
- **A soft block keeps the work going.** A flaky full run must not stop each PR. The deploy waits instead, and one deploy
  then ships each merge since the last green run.
- **The free limits set the floor.** Brian chose free runners only. Fewer jobs per run keep two runs under the limit of
  20 jobs, and a smaller checkout saves about 45 s per job.
- **The Mac has room for 2 heavy runs.** A third run made tests fail their timeouts. A wait is slower than a run, but it
  does not fail.

## Alternatives we rejected

- **Paid larger runners or a self-hosted runner.** They cost money, or they add load to the Mac.
- **A nightly full run.** A break would deploy before the night. The full run on each push gates the deploy instead.
- **A hard block of each PR on a red `main`, or an automatic revert.** One flaky test would stop all work.
- **Evidence runs in a GitHub job.** Each round would be slower, and its jobs would slow `Check`.
- **Land.** Its merge flow breaks ADR 0019, and its runners cost money.
