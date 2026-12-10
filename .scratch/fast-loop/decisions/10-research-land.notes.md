# 10: Can the free part of Land be the select rule: notes

Date 2026-11-29, commit `5979591d` on `fast-loop`. Sources: the Land docs and site, fetched with `curl` on 2026-11-29. The public repo `Ataraxy-Labs/land-action`, cloned at `c91180e` (2026-11-22). The public runs of `Ataraxy-Labs/land-action-example`, read with `gh api`. GitHub docs. No account, no sign-up, no install, no Land script ran. No repo name, user name, or email went to Land.

Two Land products have the same name. Keep them apart:

- **The free Action**, `Ataraxy-Labs/land-action@v1`. It runs on GitHub's own `ubuntu-*` runners. It has "no account, no token and no land server in the loop" (https://docs.useland.dev/github-action).
- **Land itself**: the `land` CLI, `api.useland.dev`, the hosted runners, and `land merge`. This part bills after 500 free minutes (https://docs.useland.dev/pricing). The map already rules out its merge flow (ADR 0019).

## 1. Cost and limits of the free Action

**Cost at our volume: zero, with two conditions.**

- The repo is public: `gh repo view --json visibility` gives `"visibility":"PUBLIC"`. GitHub: "Standard GitHub-hosted runners in public repositories" stay free (https://docs.github.com/en/billing/concepts/product-billing/github-actions).
- The Action uses no Land minutes. Its jobs run on `ubuntu-latest`, not on `runs-on: land` (`action.yml`, `README.md`). The 500 free minutes apply only to Land's own machines (https://docs.useland.dev/runners: "These runners are land's machines, billed per minute").
- The record lives in the Actions cache (`action.yml` steps "restore the record" and "save the record"). GitHub gives 10 GB per repo. Usage past 10 GB bills **only if** an admin raises the limit; at the default, GitHub evicts old caches instead (https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching, "Usage limits and eviction policy").
- Our cache now: `gh api repos/{owner}/{repo}/actions/cache/usage` gives `1526229548` bytes in 14 caches. So about 8.5 GB is free for the record.

**Paths that can bill. Flag each one.**

1. `runs-on: land` in any job. It moves the job to Land's machines at $0.0016 a minute on 4 vCPU (https://docs.useland.dev/runners). A Land prompt pastes this change for you ("Let your agent move the jobs"). Never use it.
2. A card on the Land dashboard. Past the free minutes "with no card, land does not take new jobs: they wait in GitHub's queue" (same page). So no card means no bill, but jobs on `runs-on: land` hang.
3. A raise of the repo cache limit above 10 GB in GitHub settings. That bills at GitHub, not at Land.
4. The install script `https://useland.dev/install` signs you in by default (step 4 of its header). Sign-in is free, but it is the start of the paid product. The Action does not need it.

**Limits of the Action** (https://docs.useland.dev/github-action, `README.md`, `land.py`):

- It skips per command, never per test. "A command is carried whole" (https://docs.useland.dev/limits, "Skipping works per command").
- `split: files` makes one command per test file only for pytest, vitest, jest, and `go test ./...` (`land.py` lines with `TESTS = {`). **`bun test` is not in the list**, so a `bun test` line runs whole.
- A line that already names a test file is not split (`split_files`: "it already names its files: it runs them, whole").
- Linux only. The recorder needs `sudo` (`land.py` `check()`: "the recorder needs root (sudo)"). It uses `--sensor bpf`.
- Each command gets a fresh HOME and temp folder, and the commands run in parallel (`README.md`, "Every core").
- A command runs anyway if: main has no green record, a file it read changed, it failed on main or flipped, or the recorder "could not see everything it did" (https://docs.useland.dev/github-action, "When a command runs anyway").

## 2. Data that Land receives, and access

**The free Action sends nothing to Land, on the evidence available.**

- The docs: "There is no account, no token and no land server in the loop" (https://docs.useland.dev/github-action).
- `land.py` makes no HTTP call. Its only network step is `git fetch --depth=1 origin <base>` to GitHub (`prepare()`).
- The recorder `bin/inspect` is a closed, stripped, 13 MB static ELF (`file bin/inspect`). `strings -a bin/inspect | grep -E 'https?://'` finds no URL. This is evidence, not proof.
- The record stays in our own Actions cache, keyed `land-state-<main or pr-N>-<sha>` (`action.yml`).
- It needs no GitHub app and no token. It reads the checkout that `actions/checkout` makes.

**What it does need:** root on the runner. `land.py` runs `sudo env ... bin/inspect check ...`. So a closed binary runs as root inside each wrapped job.

- Our `Check` workflow sets `permissions: contents: read` and reads no secret (`.github/workflows/check.yml` line 21 and 22; `grep 'secrets\.'` finds none). So the binary can reach only a read-only `GITHUB_TOKEN`.
- `@v1` is a moving tag. The example ran `land-action@v1` at `cd6bd435` (example job log), but `main` is at `c91180e`. Pin a full SHA to stop an unseen change.

**Land itself (not the Action)** keeps a copy of each repo you add, the test memory, and the GitHub login (https://useland.dev/security, "What land keeps"). It runs in Google Cloud, Mumbai. It is not SOC 2 audited. None of this applies to the Action.

## 3. bun test, pytest under uv run, Playwright, in our Check jobs

No real run on our repo was done. These are findings from the source and docs; each needs a trial.

| Runner | Fit | Evidence |
|---|---|---|
| `bun test` | Works as a plain command, but **no `split: files`**. One line per shard runs whole. To split, a step before must write one `name: bun test <file>` line per file into the `run` input. | `land.py` `TESTS` has only `pytest` and `vitest`/`jest` |
| pytest | Best fit. `split: files` is built for it. The example repo carries 3 of 3 files on an unchanged push. | example job log: "land: Green. ran 0, carried 3" |
| `uv run --exact --package` | **Risk.** Each command gets a fresh HOME, and `land.py` passes only PATH, HOME, PYTHONPATH, VIRTUAL_ENV and some others. `UV_CACHE_DIR` from `setup-uv` is not passed. So `uv run` may sync into an empty cache, use the network, and then never carry. Two `uv run --exact` lines of different members in one checkout also break each other (`check.yml` line 25), and the Action runs lines in parallel. A trial must test `uv run --no-sync` or `.venv/bin/python -m pytest`. | `land.py` `prepare()` env list; `README.md` "Every core" |
| Playwright | **Little or no saving.** The specs test `out/`, a build made in an earlier step (ticket 03 notes, section 3). A fresh `next build` output likely differs each run, so the reads change and the line always runs. The recorder also flags network use; the local server traffic may count. Not checked. | `land.py` docstring: "a command that touched the network) means the command runs" |

**A conflict with decision 01, item 6.** The Action also carries on a push to `main`. The example's main push shows "ran 0, carried 3" (`Ataraxy-Labs/land-action-example` job `137829479180`, 2026-11-23). `land.py` uses `github.event.before` as the base on a push. So a Land-wrapped job on main is **not a Full run**. To keep the Full run, the main job must run outside Land. But then main never writes a record, and a PR has nothing to carry from. The Action has no input to force every command to run and still save. This needs a decision.

**The 30 s ceiling for a `.scratch`-only PR.** The Action skips test commands, not setup. Checkout, `pnpm install`, `uv sync`, and the Playwright browser install still run in each job before the Land step. Only a path rule that skips whole jobs, as in ticket 03, can reach 30 s.

## 4. The local hook and the agent runs

**No. The free Action cannot skip tests on the Mac.**

- The Action is "Linux runners only (`ubuntu-*`)" (https://docs.useland.dev/github-action). The recorder uses eBPF (`crates/inspect-sensor/src/bpf.rs` in `strings` of the binary), which macOS does not have.
- `land merge --local` runs on macOS, but it "runs the lines of .land/tests from your working tree" and "records nothing" (https://docs.useland.dev/local, https://docs.useland.dev/cli). The docs show no skip in a local run.
- `--local` needs the closed `land` CLI from `https://useland.dev/install`. That is an install of Land, which needs Brian. A Mac "can't be a runner, since checks run on Linux" (https://docs.useland.dev/local).
- So the hook and the agent runs still need the ticket 03 rule.

## 5. License, maturity, and an outage

**License.**

- `land-action` has **no license**. The GitHub API gives `license: null`, and the tree has no LICENSE file. With no license, the default is all rights reserved. A fork or a vendored copy has no clear right.
- The recorder `bin/inspect` is closed source. Only `land.py` and `action.yml` are readable.
- The `land` CLI has no public repo in the org (GitHub API, `/orgs/Ataraxy-Labs/repos`). Other Ataraxy repos (`sem`, `weave`) are Apache-2.0.
- The terms say Land "is provided 'as is', without warranties" (https://useland.dev/terms).

**Maturity.**

- `land-action` was created 2026-11-20. It has 0 stars, 0 issues, and about 25 commits, all from 2026-11-20 to 2026-11-22 (`git log`; GitHub API).
- The example repo has 3 test files and runs of about 15 to 25 s.
- The CLI is at 0.4.3 (`VERSION="${LAND_VERSION:-0.4.3}"` in the install script). The runners are "Beta" (https://docs.useland.dev/runners).
- Ataraxy Labs, Inc. is a Delaware corporation (https://useland.dev/about).

**If Land is down.**

- The Action calls no Land server, so a Land outage does not touch CI.
- The real risks are GitHub-side. If the `land-action` repo or its tag goes away, `uses:` fails and each wrapped job goes red. A SHA pin does not help if the repo is deleted.
- If the recorder cannot check a run, `land.py` exits with a code other than 0 or 1 and prints "land could not check this run" (`check()`, `summary()`). The job fails. It fails closed: no test is skipped by mistake, but the PR is blocked.
- A cache eviction only loses the record. Then every command runs. That is slower, not wrong.

## 6. Compared with the ticket 03 rule

**Saving.**

- Land skips per command, from kernel-level file reads. For pytest with `split: files`, it is per test file. That is finer than the member map, which picks whole members (ticket 03 notes, section 1).
- For `bun test`, Land has no split, so the saving needs a generated line per file. Bun `--changed` already picks per file now.
- For Playwright, both give little saving.
- Land does not skip setup steps, so it cannot meet the 30 s ceiling for a `.scratch`-only PR.

**Risk of a missed test.**

- Land sees every file read, folder listing, and installed package (`README.md`, "Skip by recorded reads"). It closes the misses of ticket 03: the `fs` reads of 36 site test files, `apps/pipeline/tests/fakes.py`, the fixtures, the client TOML files, and `bunfig.toml`.
- Land cannot see an input that is not a file: the clock, an env var outside its list, a remote service. A test that depends on the date and is carried can stay green when it would now fail.
- A carry on main turns the Full run into a diff run. That is the largest risk to the deploy gate.

**Work.**

- Land: wrap each test command of each job in the Action, pin a SHA, fix the uv HOME issue, generate Bun lines, and decide the main-push conflict. The recorder is closed, so a fault in it cannot be fixed by us.
- Ticket 03: extend `changed_apps.py` and `FULL_SUITE_FILES`, add the `fakes.py` edge, add a gate job that accepts `skipped`. All code is ours.

## Table

| | Land free Action | Ticket 03 rule (member map plus Bun `--changed`) |
|---|---|---|
| Saving | Per command, per test file for pytest. No split for `bun test`. Little for Playwright. Setup steps still run, so no 30 s `.scratch` PR. | Per member for Python, per file for Bun. Can skip whole jobs, so it can reach 30 s. |
| Missed-test risk | Low for file reads, from kernel records. Misses non-file inputs such as the clock. **Carries on main pushes**, so the Full run is not full. | Known misses: `fs` reads in 36 site test files, `fakes.py` edge, fixtures, client TOML. Each needs a path in the full-set list. |
| Work | Wrap each job, pin a SHA, fix `uv run` under a fresh HOME, generate Bun lines, resolve the main-push conflict. A trial PR is needed first. | Edit two scripts we own, add a rule test and a gate job. |
| Cost risk | Zero if no job says `runs-on: land`, no card is added, and the cache limit stays at 10 GB. | Zero. |
| Risk if Land is down | None from a Land server outage. A deleted repo or tag turns wrapped jobs red. A recorder fault fails the job closed. No license, so no safe fork. | None. |
| Local hook and agent runs | Not possible: Linux and eBPF only. | Yes: the same rule runs in the hook. |

## Steps for Brian

A trial of the free Action needs no account and no install. It needs a PR, which goes through the normal flow. These steps are for a trial PR from a branch, never a commit on `main`.

1. Add `.github/workflows/land-trial.yml` on a branch. Use `on: pull_request` only, so it writes no main record and cannot touch the deploy gate.
2. Set `uses: Ataraxy-Labs/land-action@c91180e84b35cb9009d62e2cf515623b8e8e8dd4`, the full SHA, not `@v1`.
3. Set `runs-on: ubuntu-latest`. Check: no line in the repo says `runs-on: land`. Run `rg -n 'runs-on: *land' .github`; it must print nothing.
4. Keep `permissions: contents: read` at the top of the file. Pass no secret.
5. Try one pytest member first, for example `split: files` with `run: pkg: .venv/bin/python -m pytest -q packages/sim/python/tests` after `uv sync --locked --package <member>`.
6. Push twice with no change to the tests. Check: the second job summary says "ran 0, carried N".
7. Change one source file. Check: only the test files that read it show "ran".
8. Check the cost: the GitHub billing page shows no Actions charge, and https://useland.dev is never signed in to.
