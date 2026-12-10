# 04: Where does each Rule test run?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

A Rule test can run in the prek hook, in `make check-fast`, or in CI only. ADR 0016 limits the hook to 30 seconds. Some candidates need the PR, such as the check for a manager name in the PR body, so they can run only in CI. Which rule puts a Rule test in each place, and what is the time limit of the hook after this spec?

## Decision

Brian decided on 2026-12-08: the input of a Rule test sets its place.

1. A Rule test that reads only tracked files runs in `make check-fast`. The hook and CI both run it.
2. A Rule test that needs the PR, such as its title, its body, or its head, runs in CI only. It is an offense of `scripts/verdict.py` in `verdict.yml`.
3. A Rule test that needs the commit, such as the branch or the staged paths, runs as a hook step only. The guard of `main` is the one case. It is a second entry in `.pre-commit-config.yaml`.
4. The hook stays equal to `make check-fast STAGED=1`, plus the guard of `main`. No Rule test runs in `check-fast` and not in the hook.
5. The limit of the hook stays at 30 seconds. Each new test file of the scripts lane runs in 1 second or less. A new Rule test fails a test file of that lane that takes more than 1 second.
6. A test of a Step script that takes more than 1 second runs in CI only. It moves to a folder that `make check-scripts` runs and the hook lane does not, such as `scripts/slow/`. The fast tests of the same script stay in the hook. This exception covers tests of a script, not Rule tests.
7. `scripts/names.py` has two callers. The Step script that opens a PR runs it before the PR opens. `verdict.yml` runs it again on the PR.
8. The ruleset `main` does not change. It keeps `verdict` as its one required status.

The reasons. The input decides the place, so no ticket needs a judgment call on it. A Rule test that runs in `check-fast` and not in the hook gives a green commit and a red PR. An offense of `scripts/verdict.py` joins the one required status, so the ruleset needs no change. A name in a PR body is public when the PR opens, and GitHub keeps the edit history, so the local run is the one that keeps a name private. The CI run catches a PR that someone opens by hand.

The facts behind it. On 2026-12-08 the scripts lane took 22 seconds for 276 tests on the Mac of Brian, so it has 8 seconds of room. The scripts lane always runs in full, and the three lanes run at the same time, so the slowest lane sets the hook time. `verdict.yml` reads `scripts/verdict.py` from `main`, so a new offense starts to count after this spec merges. The two Rule tests that need the PR are the manager name in the title or the body, and `Status: in-review` on the PR head.

Notes for the spec. The spec records the time of the scripts lane before and after, with the byte count of decision ticket 09. Decision ticket 07 covers the lines of ADR 0016 that change: the 1 second limit per test file and the CI-only folder. `check` is not a required status of the ruleset, so a red `check` does not block a merge. This spec leaves that gap, and a task in the queue section `Ideas` records it.
