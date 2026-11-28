# 03: How the select rule maps paths to tests

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** open

## Question

The diff run, the hook, and the agent runs all use one select rule. The spec needs the method and its risk. Compare:

- Bun related tests from the import graph, as site-unit does now with `BUN_TEST_BASE`;
- Playwright `--only-changed`;
- pytest options for changed files, such as `pytest-testmon`, and how each one acts in CI with no local cache;
- a map of our own in `scripts/scope.py`, from paths to test groups.

For each method, find what it misses, such as a change to a fixture, a config, a lock file, or `packages/design`. Name the fallback to the full run for each miss.

## Decision

None yet.
