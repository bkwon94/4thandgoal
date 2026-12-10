# 03: How the select rule maps paths to tests

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** done

## Question

The diff run, the hook, and the agent runs all use one select rule. The spec needs the method and its risk. Compare:

- Bun related tests from the import graph, as site-unit does now with `BUN_TEST_BASE`;
- Playwright `--only-changed`;
- pytest options for changed files, such as `pytest-testmon`, and how each one acts in CI with no local cache;
- a map of our own in `scripts/scope.py`, from paths to test groups.

For each method, find what it misses, such as a change to a fixture, a config, a lock file, or `packages/design`. Name the fallback to the full run for each miss.

## Decision

A research agent did this research on 2026-11-28. The notes are in `.scratch/fast-loop/decisions/03-research-select-rule.notes.md`.

The ranked methods:

1. The member map that exists now, plus Bun `--changed` for the site, plus a longer list of paths that force the full set.
2. A map of path globs to test groups in `scripts/scope.py`, with a rule test that guards it.
3. `pytest-testmon`. It needs `--testmon-forceselect` under `-m`, a cache from `main`, and it does not track data files.
4. Playwright `--only-changed`. Its specs test the build in `out/`, so it misses most page changes. It fails on a shallow clone.

What the spec needs from these findings:

- A `.scratch` change runs all 2060 site tests, because `ROOT_READERS` selects the site and the site lane never sets `BUN_TEST_BASE`. Only `tracker-rule.test.ts` reads `.scratch/`.
- `GLOSSARY.md` selects every member, but no test reads it. `scope.py` calls it records only, and `changed_apps.py` selects every member. The two rules disagree.
- The member graph has a miss. A change to `apps/pipeline/tests/fakes.py` or `cpc.py` selects no package, but 19 package test files import them through `sys.path`.
- Bun `--changed` follows static imports, JSON imports, and literal `import()`. It misses `fs` reads, a computed `import()`, the preload, and `bunfig.toml`. 36 of 217 site test files read files with `fs`.
- A `.scratch`-only PR may run 0 site tests in CI now, so the tracker rule test may not run. A real CI log must confirm this before the spec relies on it.
- A diff run in CI needs a first job that writes the groups, and the gate job must accept `skipped`.
