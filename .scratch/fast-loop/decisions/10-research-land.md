# 10: Can the free part of Land be the select rule

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** open

## Question

Land (https://useland.dev) records which files each test command reads. It runs a command again only when one of those files changes. Its free GitHub Action "runs on GitHub's own runners and only skips tests" (https://docs.useland.dev/runners).

Brian chose on 2026-11-29 to use Land where it fits, as long as it is free. Land's merge flow does not fit, because it merges onto `main` itself and breaks ADR 0019. Its own runners cost money after 500 free minutes a month.

Find out:

1. whether the free Action costs nothing at our volume, and what its limits are;
2. what data Land receives from a run, and whether it needs access to the repo;
3. whether it works with `bun test`, pytest under `uv run`, and Playwright, in our `Check` jobs;
4. whether it can also skip tests in the local hook and the agent runs;
5. its license, its maturity, and what happens to CI if Land is down;
6. how it compares with the select rule of ticket 03, on the saving and on the risk of a missed test.

## Decision

None yet.
