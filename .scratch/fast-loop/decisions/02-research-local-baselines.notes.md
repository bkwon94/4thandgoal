# 02: The local baselines of time and load: notes

Date 2026-11-28, commit `98adb640` on `fast-loop`. Mac M2 Pro, 10 cores, 16 GB. The 1-minute load at the start of each run is in each cell, from 2.71 to 4.09.

## Method

- `measure.py` runs one command with `/bin/bash`. It samples the process tree of the command with `ps -A -o pid,ppid,pcpu,rss,comm` each 1 s. Peak CPU is the highest sum of `%cpu` over the tree in one sample, where 100 % is one core. Peak RSS is the highest sum of RSS over the tree in one sample. Each number of this file uses this method, not `/usr/bin/time -l`.
- A sample each 1 s can miss a peak shorter than 1 s. The RSS sum counts shared pages more than once, so it is an upper bound.
- Swap growth is `sysctl vm.swapusage` "used" after minus before. Swap used was about 5.1 GB before each run.
- Each run waited for a 1-minute load below 4, with a poll each 60 s. Load from other sessions kept the Mac near 4, so the waits took up to 26 min.
- The hook path is `make check-fast STAGED=1`, run by hand with the change staged. The real hook adds the start of `prek` (`.pre-commit-config.yaml` line 10).
- The script: `/private/tmp/claude-503/-Users-brian-kwon-repos-4thandgoal/044b94f3-bdc6-4c8f-976e-c4dc2837ac0d/scratchpad/tools/measure.py`. Each run has a `.log` and a `.json` beside it. Copy it into a ticket to run it again: `python3 -I measure.py <label> <worktree> '<command>'`.
- The env of each command: `unset -f node npm npx pnpm 2>/dev/null; export PATH=$HOME/.nvm/versions/node/v24.15.0/bin:$PATH;`.

The three test changes. Each is one comment line at the end of the file, staged with `git add`, then put back with `git restore --staged` and `git checkout --`.

- Site: `apps/site/src/lib/config.ts`, plus `// fast-loop baseline probe`.
- Pipeline: `apps/pipeline/src/cornerstone/cli.py`, plus `# fast-loop baseline probe`.
- `.scratch` only: `.scratch/faster-evidence/PRD.md`, plus one line. Another session edited `.scratch/fast-loop/` at the same time, so the probe used an old feature file. Both paths start with `.scratch/`, so the select rule treats them the same (`scripts/changed_apps.py` line 19).

## Question 1: the commit hook path, `make check-fast STAGED=1`

| Change | Members selected | Run 1 | Run 2 | Peak CPU / peak RSS / swap growth, run 1 | Run 2 |
|---|---|---|---|---|---|
| Site, one line | `site` | 67.5 s (load 3.76) | 68.4 s (load 3.2) | 425 % / 2027 MB / 0 MB | 420 % / 2242 MB / 0 MB |
| Pipeline, one line | `pipeline api` | 11.4 s (load 2.98) | 11.4 s (load 3.16) | 227 % / 701 MB / 0 MB | 250 % / 617 MB / 0 MB |
| `.scratch` only | `site pipeline` | 67.9 s (load 3.93) | 68.5 s (load 3.28) | 539 % / 2105 MB / 0 MB | 592 % / 2582 MB / 0 MB |

Command, at the worktree root, with the change staged: `make check-fast STAGED=1`. The "Members selected" column is the output of `python3 -B scripts/changed_apps.py --staged`.

The known point: a commit of `.scratch` plus `GLOSSARY.md` took 93 s on 2026-11-28. `GLOSSARY.md` is a root file outside `ROOT_READERS`, so it selects every member (`scripts/changed_apps.py` lines 86 to 89). Question 2 measures that full selection: about 68 s at a load near 4.

## Question 2: `make check-fast` with BASE

`BASE=main` gives no per-change number on this branch. The branch already holds `GLOSSARY.md` and `.scratch/fast-loop/` files (`git diff --name-only main...HEAD`). So `python3 -B scripts/changed_apps.py main` prints every member: `site pipeline api analyzer design eggs facts league managers midseason rankings sim waiver week`. To isolate each change, the table also uses `BASE=HEAD`. That diff holds the staged change, each unstaged change, and each untracked file (`scripts/changed_apps.py` line 120).

| Run | Members selected | Run 1 | Run 2 | Peak CPU / peak RSS / swap growth, run 1 | Run 2 |
|---|---|---|---|---|---|
| `BASE=HEAD`, site change | `site` | 68.4 s (load 3.34) | 68.5 s (load 3.85) | 564 % / 2292 MB / 0 MB | 541 % / 2513 MB / 0 MB |
| `BASE=HEAD`, pipeline change | `site pipeline api` | 70.1 s (load 3.06) | 75.2 s (load 3.84) | 536 % / 2158 MB / 0 MB | 434 % / 2099 MB / 0 MB |
| `BASE=HEAD`, `.scratch` change | `site pipeline` | 68.4 s (load 2.71) | 68.4 s (load 3.76) | 512 % / 2535 MB / -8 MB | 545 % / 2513 MB / -8 MB |
| `BASE=main`, no extra change | every member | 68.9 s (load 3.62) | 68.1 s (load 3.97) | 541 % / 2866 MB / 0 MB | 557 % / 2537 MB / 0 MB |

Commands: `make check-fast BASE=HEAD` with the change in the tree, and `make check-fast BASE=main`.

The site row of `BASE=HEAD` was `site` at the first probe. The log of run 1 also shows a pipeline lane, because the other session had dirty `.scratch/fast-loop/` files by then. The pipeline row selects `site` for the same cause. With a clean tree, a pipeline change selects `pipeline api`, as in Question 1.

How STAGED and BASE differ, from the `Makefile`:

- The selection: STAGED reads the commit index (`--staged`, `Makefile` lines 40 to 47). BASE reads the diff since the merge base plus the work tree and untracked files.
- The lint and the format check: with STAGED, `LINT_FILES` and `FMT_FILES` hold only the staged site files. With BASE they are empty, and the site lints all site code (`Makefile` lines 57 to 63). Both took under 1 s in each run, so this gives no time difference.
- The workers of `bun test`: STAGED sets `BUN_TEST_WORKERS=3` (`Makefile` lines 15 and 16). A local run with no STAGED also uses 3 (`apps/site/scripts/bun-test.mjs` line 32). So the count is the same.

So for one selection, STAGED and BASE take the same time. Only the selection differs.

What each lane runs, by change:

- Each change: the `scripts` lane, 267 `unittest` tests, 11 s to 14 s (`Makefile` line 32, log line "Ran 267 tests in 12.976s").
- A site change or a `.scratch` change: the `site` lane. It runs the client build of `cpc`, then lint, the format check, typecheck, and `bun test` in parallel (`apps/site/package.json` line 33). `bun test` runs every site test: "Ran 2060 tests across 217 files. [66.04s]".
- A pipeline change: the `python` lane with `pipeline` and `api`. Each runs `ruff`, `pyright`, and the rule tests (`apps/pipeline/Makefile` line 70). The lane took 6 s to 9 s: "63 passed in 1.90s" and "5 passed in 0.15s".
- A `.scratch` change: `site` and `pipeline`, because the tracker rule tests of both apps read `.scratch/` (`scripts/changed_apps.py` lines 18 and 19).
- `BASE=main` or a root file: the `python` lane runs each package, one after another (`Makefile` line 54). It took 67.8 s. `packages/sim` took 31 s of it: "113 passed in 31.10s". A package `check-fast` runs its full test suite (`packages/sim/python/Makefile` line 35).

## Question 3: one site evidence run and one smoke run

| Run | Run 1 | Run 2 |
|---|---|---|
| Evidence run, wall time | 30.6 s (load 3.9) | 25.4 s (load 4.09) |
| Evidence run, peak CPU / peak RSS / swap growth | 637 % / 3267 MB / -32 MB | 381 % / 2405 MB / 0 MB |
| Smoke run, wall time | 27.3 s (load 3.96) | 25.3 s (load 3.21) |
| Smoke run, peak CPU / peak RSS / swap growth | 533 % / 2276 MB / 0 MB | 274 % / 2090 MB / 0 MB |

Where the runs come from. `4ag:implement` stage 3 runs one smoke run and one evidence round (`.claude/plugin/skills/implement/evidence.md`, "The smoke run" and "A site test"). `4ag:quick` step 7 runs one smoke run (`.claude/plugin/skills/quick/SKILL.md` lines 157 to 163). The `verify` skill names the flow list `.claude/skills/verify/flows.json`, with seven flows.

The smallest real example of each:

- Evidence: `pnpm --dir apps/site evidence faster-evidence AT-2`. Its `steps.json` is `{"route": "/"}`, so it takes 6 shots: 3 widths and 2 themes, for `cpc`. The run wrote 4 shots that `git` does not track, at 375 and 768. I deleted them after the run. Copies are in the scratchpad, `evidence-AT-2-run1` and `evidence-AT-2-run2`.
- Smoke: `pnpm --dir apps/site smoke --out <dir> 'Week report'`. It is one flow with no Claude call, at 4 sizes. The run gave "Smoke run: 1 flow, 1 passed, 0 failed".

Each run picks free ports for its own site server and API. Examples: `site http://127.0.0.1:56563, API http://127.0.0.1:56564`. No run used 8080 or 4173.

Run 1 of the evidence ran `tsc` inside `next build`: `tsc` 428 % and 1323 MB, `next-build` 581 % and 1108 MB. Run 2 and both smoke runs had a warm `.next` cache and no `tsc` process. So run 1 is closer to the first round of a fresh worktree. A cold worktree with no `.next` was not measured.

## Question 4 and where the time goes

| Run | Top cost | Source |
|---|---|---|
| Hook, site change | `bun test` of all 2060 site tests, 66 s of 67 s | log: "Ran 2060 tests across 217 files. [66.04s]", "==> test: ok (66.3 s)" |
| Hook, pipeline change | the `scripts` lane, 11.2 s, longer than the `python` lane at 8.9 s. In the `python` lane, `pyright` is the top CPU (`node` 205 %, 577 MB) | log: "==> scripts: ok (11.2 s)", "==> python: ok (8.9 s)" |
| Hook, `.scratch` only | `bun test` of all site tests, 66 s, for a change that no site code reads but the tracker rule test | `scripts/changed_apps.py` line 19 |
| `BASE=main` or a root file | `bun test` 66 s and the `python` lane 68 s, in parallel. In the `python` lane, `packages/sim` tests take 31 s | log: "113 passed in 31.10s", "==> python: ok (67.8 s)" |
| Evidence run | Run 1: `next build` with `tsc`, 8.0 s, at the CPU peak at 6 s. Then the 6 shots, 17.6 s | log: "build cpc: 8.0 s", "AT-2 / cpc: 6 shots in 17.6 s" |
| Smoke run | The 4 sizes of the flow, 18.7 s. The first WebKit size is 7.6 s, the start of the browser. The build is 4.0 s | log: "PASS Week report 390x660 webkit in 7.6 s", "build cpc: 4.0 s" |

The local API, `uvicorn` under `uv run`, holds 1 core (`python` 98 % to 100 %) for each evidence and smoke run.

## Surprises

1. The hook runs all 2060 site tests on any site change and on any `.scratch` change, so each such commit costs about 68 s and 4 to 6 cores. The `Makefile` comment says so (line 9). `BUN_TEST_BASE` exists but the hook does not set it (`apps/site/AGENTS.md`, "Run only the tests that a diff can reach").
2. A `.scratch`-only commit selects `site` and `pipeline` and takes about 68 s, the same as a site change. Only the tracker rule tests read `.scratch/` (`scripts/changed_apps.py` lines 15 to 17).
3. `GLOSSARY.md`, and each other root file outside `ROOT_READERS`, selects every member. That is the 93 s commit of 2026-11-28.
4. The `Makefile` comment at line 30 says the root script tests "take under a second". They take 11 s to 14 s on each commit. On a pipeline-only change they are the slowest lane.
5. A `BASE` run counts unstaged and untracked files of the whole worktree. In a worktree that two sessions share, the dirty files of one session add members to the run of the other.
6. Swap used was about 5.1 GB before each run, and no run grew it. A run with a peak RSS under 3.3 GB does not push this Mac into swap at this load. The swap ceiling of decision 01 has a baseline growth of 0 MB.
7. A pipeline-only commit already meets the 30 s ceiling at about 11 s. A site commit is at about 68 s.
