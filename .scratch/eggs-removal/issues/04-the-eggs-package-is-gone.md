# 04: The eggs package and the eggs client package are gone

Spec: `.scratch/eggs-removal/PRD.md`. Acceptance tests AT-13 to AT-17, and AT-23.

**App:** both

**What to build:** The repo has no eggs package. A fresh `uv sync --all-packages` and `pnpm install --frozen-lockfile` pass, and neither lock file names an eggs member. The client schema no longer accepts the `eggs` package or the `eggs` values table, so a client config with `eggs` fails the client check. The client `cpc` keeps each other package and passes the client check. The API image copies no eggs path. A last search of the tracked code finds the word "egg" only in plain prose, such as "goose egg". The full check passes in CI.

**Blocked by:** 01, 02, 03

**Status:** ready-for-agent

- [x] `packages/eggs/` does not exist, and no workspace config names it.
- [x] A fresh install passes, and `git grep -n -e cpc-eggs -e @cpc/eggs -- uv.lock pnpm-lock.yaml` prints nothing.
- [x] The client check of `cpc` passes with the packages `week`, `rankings`, `managers`, `analyzer`, `midseason`, and `sim`.
- [x] The client check on a temp copy of the `cpc` config with `"eggs"` added fails, and its message names `eggs`.
- [ ] The search of AT-17 lists only files whose hits are plain prose.
- [x] No file under `clients/*/published` or `clients/*/data` changes.
- [ ] The check `Check` passes in CI, with no `eggs` Playwright project.
