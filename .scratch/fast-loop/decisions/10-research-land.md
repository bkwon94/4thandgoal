# 10: Can the free part of Land be the select rule

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** research

**Blocked by:** none

**Status:** done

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

A research agent did this research on 2026-11-29. The notes are in `.scratch/fast-loop/decisions/10-research-land.notes.md`. The notes end with a table that compares Land with the ticket 03 rule, and with a trial for Brian that needs no account.

The findings:

1. **Cost.** The free Action costs nothing at our volume if no job says `runs-on: land`, no card is added, and the Actions cache stays under 10 GB. The repo is public, so `ubuntu-latest` minutes are free. The cache now holds 1.53 GB.
2. **Data.** The docs say "no account, no token and no land server". The Action is a closed 13 MB binary that runs as root with `sudo`. `Check` gives it only a read-only token and no secrets.
3. **Fit.** pytest fits best, with `split: files`. `bun test` gets no split. Playwright likely always runs, because each build changes `out/`. `uv run --exact` is a risk, because the lines run in parallel with a fresh HOME.
4. **Main.** The Action also skips tests on a push to `main`. A job on `main` that Land wraps is not a Full run.
5. **Records-only PR.** The setup steps still run, so Land cannot meet the 30 s ceiling for a PR with only `.scratch` files.
6. **Local.** Land cannot skip tests in the hook or in the agent runs. Its recorder needs Linux and eBPF.
7. **Maturity.** `land-action` has no license, is 9 days old, and has 0 stars. `@v1` is a moving tag, so a full SHA pin is needed.
8. **Down.** If Land's servers are down, CI is not affected. If the Action repo or its tag goes away, each wrapped job goes red.
9. **Against ticket 03.** Land sees every file read, so it closes the gaps of ticket 03: the `fs` reads, the `fakes.py` edge, the fixtures, and the client TOML files. It cannot see inputs that are not files, such as the clock. The ticket 03 rule can skip whole jobs, and it also runs in the hook.

So Land cannot replace the ticket 03 rule. It can add to that rule, only in the diff run in CI.

**Brian chose on 2026-11-29 not to use Land for now.** The spec builds only the select rule of ticket 03. The Action is a closed binary, 9 days old, with no license, and it runs as root in CI. A later spec can try Land when it is more mature, as a trial in the diff run only, pinned to a full SHA.
