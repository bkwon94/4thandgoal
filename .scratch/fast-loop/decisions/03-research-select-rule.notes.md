# 03: How the select rule maps paths to tests: notes

Date 2026-11-28, commit `7d79576f` on `fast-loop`. Tools: Bun 1.4.5 (`.bun-version`), Playwright 1.64.1 (`apps/site/node_modules/.bin/playwright --version`), pytest 9.1 or later (`apps/pipeline/pyproject.toml` line 47). No heavy suite ran. The Bun probe ran in a scratch repo of 6 test files, under 1 s per run.

## 1. What exists now

### Two scripts with two jobs

- `scripts/changed_apps.py` picks the **members** for the hook and for `make check-fast BASE=<ref>`. It reads the uv members of `pyproject.toml` and the pnpm members of `pnpm-workspace.yaml`, then adds each member that lists a selected member (lines 32 to 98).
- `scripts/scope.py` picks the **heavy checks** for a PR: smoke, rebuild, rerun (lines 9 to 41). It knows "records only", that is `.scratch/`, `docs/`, and a root `*.md` (line 17). It picks no tests today.
- `scripts/parallel.py` only runs the lanes at the same time. It selects nothing.
- So the repo has two rules for "what does this path touch". They disagree on `GLOSSARY.md`: `scope.py` says "records only", and `changed_apps.py` selects every member. Command: `python3 -B -c 'import changed_apps, scope; ...'` in `scripts/`, output below.

### The Makefile lanes

- `STAGED=1` reads the index; `BASE=<ref>` reads the merge base plus the work tree and untracked files (`Makefile` lines 40 to 48, `changed_apps.py` lines 114 to 127).
- `APPS` and `PACKAGES` come from that output (lines 49 and 64). With no STAGED and no BASE, every member runs.
- The `scripts` lane always runs all 267 root tests (line 52, line 82).
- The `site` lane runs `pnpm --dir apps/site check:fast` (line 16). It never sets `BUN_TEST_BASE`, so `bun test` takes all 217 files (`Makefile` line 9: "The site fast check runs every site test on `bun test`, with or without a selection").
- The `python` lane runs each selected member, one after another (line 54). A package `check-fast` runs its full suite (`packages/sim/python/Makefile` line 35). The pipeline `check-fast` runs only lint, typecheck, and rule tests (`apps/pipeline/Makefile` line 70).

### `BUN_TEST_BASE` in site-unit

- CI sets `BUN_TEST_BASE=HEAD^1` on a PR only, with `fetch-depth: 2` (`.github/workflows/check.yml` lines 64 and 71).
- `apps/site/scripts/test-scope.mjs` adds `--changed=<base>` (line 80). It runs the full suite if the diff names a file of `FULL_SUITE_FILES` (lines 10 to 29), or if `git diff` fails (lines 77 to 81).
- `FULL_SUITE_FILES` holds: the pnpm lock and workspace, each site `package.json`, `.bun-version`, `bunfig.toml`, `apps/site/test/`, `tsconfig.json`, `.oxlintrc.json`, `packages/design/lint/`, the two runner scripts, and `check.yml`.
- The other CI jobs ignore the diff. Each member job runs on each PR (`check.yml` lines 29 to 304). Only site-unit is a diff run now.

### Why a `.scratch`-only change runs all 2060 site tests

1. `ROOT_READERS` maps `.scratch/` to `apps/site` and `apps/pipeline` (`changed_apps.py` line 19), because the tracker rule tests read it.
2. The site lane then runs `check:fast` with no base, so `bun test` takes all files (`Makefile` line 16, `bun-test.mjs` lines 37 and 38).
3. The one site test that reads `.scratch/` is `apps/site/src/tracker-rule.test.ts` (`git ls-files .scratch` at line 63, `readFileSync` at lines 70 and 183). So 1 file of 217 needs the run.

### Why `GLOSSARY.md` selects every member

- `_readers` returns `None` for a root path with no start in `ROOT_READERS` (`changed_apps.py` lines 68 to 73). `None` means every member (lines 87 to 89).
- No test reads the file `GLOSSARY.md`. `rg -l GLOSSARY apps packages scripts -g '!*.md'` finds only comments in source and test data in `scripts/test_scope.py` and `scripts/test_changed_apps.py`. So the full selection is safe, but it buys nothing.

### What `changed_apps.py` gives for sample paths

Output of `select_apps`, `select_packages`, and `scope.select`:

| Path | Apps | Packages | `scope.py` |
|---|---|---|---|
| `apps/pipeline/tests/fakes.py` | pipeline api | none | rebuild rerun |
| `packages/design/site/tokens.css` | site | 9 packages | smoke rerun |
| `packages/managers/python/.../tunables.py` | site pipeline api | managers | rebuild rerun |
| `clients/cpc/brand.toml` | all | all | all |
| `GLOSSARY.md` | all | all | records only |
| `.scratch/x/PRD.md` | site pipeline | none | records only |
| `docs/adr/0001-a.md` | none | none | records only |
| `.claude/plugin/skills/quick/SKILL.md` | all | all | all |

**A miss today:** a change to `apps/pipeline/tests/fakes.py` or `cpc.py` selects no package. Yet each package `conftest.py` puts `apps/pipeline/tests` on `sys.path` (for example `packages/sim/python/tests/conftest.py` lines 9 and 10). 19 package test files import those helpers (`rg -l '^(from|import) (cpc|fakes|golden|rule_report)' packages/*/python/tests | wc -l`). No uv source lists that edge, so the member graph cannot see it. CI does not miss it now, because each CI job runs every member.

## 2. Bun: `bun test --changed`

### How it works

- The help text: "--changed=<val>  Only run test files affected by changed files according to git. Optionally pass a commit or branch to compare against." (`bun test --help`, Bun 1.4.5.) The pages https://bun.com/docs/cli/test and https://bun.com/docs/test/discovery do not name the flag. The Bun source was not read; the facts below come from a probe.
- The probe: a scratch git repo with 6 test files, in `/private/tmp/claude-503/-Users-brian-kwon-repos-4thandgoal/044b94f3-bdc6-4c8f-976e-c4dc2837ac0d/scratchpad/bun-changed-probe/`. Each row appends one line to one file, runs `bun test --changed`, and restores the file.

| Changed file | How a test reaches it | Result |
|---|---|---|
| `src/b.ts` | static import | 1 file runs |
| `src/helper.ts` | import through `mid.ts` | runs, so it follows the graph |
| `src/data.json` | `import d from "./data.json"` | runs |
| `src/c.ts` | `await import("./c")`, a literal | runs |
| `src/helper.ts` | `await import(n)`, a computed path | **missed**: "no test files are affected" for `var.test.ts` |
| `src/plain.txt` | `readFileSync` | **missed**: "2 changed files, but no test files are affected" |
| `test/preload.ts` | the preload of `bunfig.toml` | **missed** |
| `bunfig.toml` | config | **missed** |

- With no ref, it reads uncommitted and untracked changes only. A committed change ran 0 files with no ref, and 1 file with `--changed=HEAD~1`.
- A clean tree prints "--changed: no changed files, nothing to run" and exits 0.
- A bad ref prints "error: --changed: fatal: bad revision 'nope'" and exits 1. A clone with `--depth 1` and `--changed=HEAD~1` exits 1 the same way. So a shallow checkout fails loud, not silent. `test-scope.mjs` also checks first with `git diff` and falls back to the full suite (lines 86 to 93).

### What it misses in this repo

36 of 217 site test files read files with `fs` or run a child process (`rg -l 'readFileSync|readdirSync|spawnSync|execFileSync|existsSync'` on the site test folders). The import graph cannot see those reads.

| Miss | Example | In `FULL_SUITE_FILES` now? | Fallback |
|---|---|---|---|
| The tracker files | `tracker-rule.test.ts` reads `.scratch/` and `docs/agents/state.md` | no | map `.scratch/**` and `docs/agents/state.md` to that one file |
| A rule test that walks the tree | `suppression-rule.test.ts` reads each file of `src` and `scripts` (line 12); also `readme-rule`, `no-plate`, `component-rule`, `test/no-push.test.ts` | no | always run the rule tests, or map any site source path to them |
| A `.sse` or JSON fixture read with `fs` | `page-free.test.tsx` line 39 reads `src/fixtures/free-answer/*.sse` | no; `apps/site/test/` is listed, but the fixtures live in `apps/site/src/fixtures/` | add `apps/site/src/fixtures/` and `packages/*/site/fixtures/` |
| A client file | `brand-tokens.test.ts` and `client-build.test.mjs` read `clients/*/brand.toml`, `client.toml`, `copy.toml` | no | add `clients/*/*.toml` |
| CSS and fonts | `callout.test.ts` line 9 reads `src/app/globals.css`; `fonts.test.ts` reads `src/app/fonts/` | no | add both paths |
| A Python file | `grade-weights.test.ts` line 11 reads `packages/managers/python/src/managers/tunables.py` | no | add the path |
| The timings | `test-scope.test.mjs` line 46 reads `bun-test-timings.json` | no | add it |
| The preload and the config | `bunfig.toml`, `test/preload.ts` | yes | full suite |
| The lock file | `pnpm-lock.yaml` | yes | full suite |
| `packages/design` | `lint/` is listed. A `site/` CSS or token file read with `fs` is not | partly | add `packages/design/site/**/*.css` |
| A workflow file | only `check.yml` is listed | partly | add `.github/` |
| A computed `import()` | the probe row `var.test.ts` | no | none by path; a rule test can forbid it in test files |

**A live hole:** on a PR with only `.scratch` files, site-unit runs `bun test --changed=HEAD^1`. No file of the diff is imported, so 0 tests run and the job passes. `tracker-rule.test.ts` does not run. The probe row "clean" shows the exit 0. This needs a check on a real PR log before the spec relies on it.

## 3. Playwright `--only-changed`

- The help: "--only-changed [ref]  Only run test files that have been changed between 'HEAD' and 'ref'. Defaults to running all uncommitted changes. Only supports Git." (https://playwright.dev/docs/test-cli, and `playwright test --help` 1.64.1.)
- The source: `detectChangedTestFiles` runs `git ls-files --others --exclude-standard -z` and `git diff <base> --name-only -z`, then calls `cc.affectedTestFiles` (https://raw.githubusercontent.com/microsoft/playwright/main/packages/playwright/src/runner/vcs.ts).
- `affectedTestFiles` takes a test file that changed, plus each test file whose dependency set holds the changed file. The set is the transitive closure of the imports that the loader resolves. It drops `node_modules` and tracks no `fs` read (https://raw.githubusercontent.com/microsoft/playwright/main/packages/playwright/src/transform/compilationCache.ts, `stopCollectingFileDeps`).
- A shallow checkout: if the base is missing, it throws "The repository is a shallow clone and does not have '<base>' available locally." (`vcs.ts`). With `fetch-depth: 2` and the base `HEAD^1`, the base is present, as for site-unit now.

### What it misses in this repo

- The e2e specs test the static export in `out/`, through `e2e/serve.ts` (lines 1 to 3). 30 specs import `./serve`. Only a few import app code: 2 import `../src/app/use-announcement`, 2 import `tour-store`, about 20 import `@cpc/*` helpers (`rg -o 'from "[^"]+"' apps/site/e2e/*.ts`).
- So a change to a page component, a CSS file, a client file, or a published JSON file changes `out/` but no spec import. `--only-changed` would skip the floor test of that page. That is most site changes.
- It also misses `playwright.config.ts`, the shard reporter, `build-each-client.mjs`, and the lock file.
- Fallback: none by import. Only a path map can pick the browser run, for example "any `apps/site/src/**`, `packages/*/site/**`, or `clients/**` path runs the whole browser half".
- Where it helps: a change to an e2e helper or spec alone. That is rare.

## 4. pytest

### `pytest-testmon`

- Version 2.4.1, needs Python 3.11 or later, `pytest<10,>=5`, `coverage<8,>=6` (https://pypi.org/pypi/pytest-testmon/json). Not in `uv.lock` now (`grep 'name = "pytest' uv.lock` shows only `pytest` and `pytest-xdist`).
- It records "dependencies between tests and all executed code" with Coverage.py, in `.testmondata`. It does not track "static files (txt, xml, other project assets)" (https://testmon.org/).
- First run: the docs say to run all tests with `--testmon` first to build the data (https://testmon.org/). The source prints "new DB" on that run (`testmon/pytest_testmon.py`, `changed_message`).
- A change of installed packages: "All tests have to be re-executed." (same file).
- xdist: supported; the controller decides what to run (same file, `TestmonXdistSync`).
- **A blocker for this repo:** `--testmon-noselect` is "Forced if you use -m, -k, -l, -lf, test_file.py::test_name" (same file, `addoption`). Each pipeline run uses `-m`: `addopts = "-m 'not live'"` (`apps/pipeline/pyproject.toml` line 62) and `-m 'not live and not serial'` (`apps/pipeline/Makefile` lines 31, 59, 62). So plain `--testmon` deselects nothing here. `--testmon-forceselect` exists for that case.
- In CI with no local cache: each job starts with no `.testmondata`. A job must restore it with `actions/cache` from a run on `main`. A PR "can also restore caches created in the base branch", and a cache not read for 7 days goes away (https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching). A miss means a full run, which is safe but slow. The 2 pipeline shards and each package need their own data file, or one merged file.
- What it misses: a fixture data file such as `apps/pipeline/tests/fixtures/**`, a `clients/*/client.toml`, the `.scratch/` files of `test_rule_tracker.py`, the `.claude/plugin/skills` files of `test_rule_harness.py` (line 11), a Makefile, `pyproject.toml` markers. Fallback: a path map to the full member run for each.
- It adds coverage tracing to each test run. The cost on this suite is not measured.

### Other pytest options

- `pytest-picked` 0.5.1, last release 2024-11-06. It runs "tests from modified test files" from `git status` or the branch. It does not follow imports (https://pypi.org/pypi/pytest-picked/json). It misses each source change, so it is no select rule.
- `--lf`, `--ff`, `--nf`, `--sw` need the `.pytest_cache` of an earlier run (https://docs.pytest.org/en/stable/how-to/cache.html). They order or repeat tests; they do not map a diff to tests.

### Is a per-member map enough?

- Mostly yes, and it exists in `changed_apps.py`. A package change selects the package, each member that needs it, and the site (lines 92 to 98).
- Two gaps:
  1. The test helpers: `apps/pipeline/tests/*.py` must select each package that imports them (section 1, "A miss today").
  2. A member is coarse for the pipeline: the pipeline CI suite took 387 to 414 s in 1 job (`check.yml` line 200). A one-line change in one package still runs the whole pipeline, because `cornerstone` lists each package (`apps/pipeline/pyproject.toml` lines 21 to 31).
- A finer split needs a test-to-module map. That is testmon, or a map of our own per test folder.

## 5. A map of our own in `scripts/scope.py`

### The shape

1. Keep the member graph of `changed_apps.py` as the base. Move it into one module that both the hook and CI call, so the two rules of section 1 become one.
2. Add an ordered list of path globs. Each glob names a test group: a member, a CI job, a site test file, or "full run".
3. A path with no glob and no owner selects the full run, as `changed_apps.py` does now (line 79 docstring).
4. Inside the site member, pass the base to `bun test --changed` for the import graph. The map adds the fs readers of section 2.
5. A rule test checks the map: each `fs` read in a test names a path that some glob covers. `test-scope.test.mjs` is the place for the site side.

### Example globs from the misses above

| Glob | Test group |
|---|---|
| `.scratch/**`, `docs/agents/state.md` | `tracker-rule.test.ts`, `test_rule_tracker.py`, the scripts tests that read `.scratch` |
| `**/AGENTS.md`, `**/CLAUDE.md`, `.claude/plugin/**` | the rule tests of both apps, `test_rule_harness.py`, `scripts/test_skill_smoke.py` |
| `GLOSSARY.md`, `docs/adr/**` | none |
| `apps/site/src/fixtures/**`, `packages/*/site/fixtures/**` | site unit, full site suite |
| `clients/*/*.toml` | site unit full, site browser, pipeline |
| `clients/*/published/**` | site browser, site tests that read published files |
| `apps/pipeline/tests/*.py` | pipeline, api, each package |
| `apps/site/src/**`, `packages/*/site/**` | `bun test --changed` plus the tree-walk rule tests, and the site browser half |
| `uv.lock`, `pnpm-lock.yaml`, `.bun-version`, `.python-version`, `.github/**`, `Makefile`, `scripts/*.py` | full run |

### How CI would use it

- One small first job checks out with `fetch-depth: 2`, runs the map, and writes the groups as job outputs. Each member job then has an `if:` on its group. This uses no third-party action.
- The gate job must then accept `skipped`. Now it fails on each result that is not `success` (`check.yml` lines 319 to 322).
- On `push` to `main`, the map is not used, so the full run catches each miss before the deploy (decision 01, item 6).

### What it misses

- A new fs read that no glob covers. The rule test of step 5 is the fallback.
- A glob that is too narrow. The full run on `main` is the fallback, but it catches the miss after the merge.
- The map is code that agents must keep current. Each new test that reads a file outside its member needs a glob.

## Ranked table

The saving is for one PR with code changes or one hook run. "Risk" is the risk that a diff run misses a test that the full run would fail.

| Rank | Method | Saving | Risk of a missed test | Work |
|---|---|---|---|---|
| 1 | Member map (`changed_apps.py`) plus Bun `--changed` in the site lane, with a longer `FULL_SUITE_FILES` and the tree-walk rule tests always on | High. The hook on a site change drops from about 68 s of `bun test` toward the time of the reached files (decision 02). CI skips each member job that no path selects. | Medium. The 36 fs-reading test files and the helper miss need globs. The `.scratch` hole exists now. | Low. Both parts exist; the hook only needs a base. |
| 2 | Path-glob map in `scripts/scope.py` on top of rank 1, with a rule test for the map | Medium on top of rank 1. A `.scratch` or `GLOSSARY.md` commit runs 1 or 2 rule files, not 2060 tests. Selects the browser half by path. | Low if the rule test holds; it falls to Medium if it does not. | Medium. New globs, one shared module, a CI first job, a gate change. |
| 3 | `pytest-testmon` with `--testmon-forceselect` and a cache from `main` | Medium in CI for the pipeline (387 to 414 s of tests in 1 job). Small on the hook, where the pipeline lane is 6 to 9 s. | Medium. Misses data files, clients, and the rule inputs. A cache miss gives a full run. | High. A new dependency, a cache per shard, coverage overhead not measured. |
| 4 | Playwright `--only-changed` | Low. Few changes touch only an e2e file. | High. The specs test `out/` and import little app code, so most page changes skip their floor test. | Low to add, but it needs a path map anyway. |
| 5 | `pytest-picked`, `--lf`, `--ff` | Low | High. They do not follow imports, or they need a local cache. | Low |

## Open points for the spec

1. Check one real CI log of a `.scratch`-only PR. Confirm that site-unit ran 0 tests and skipped `tracker-rule.test.ts`.
2. The Bun facts come from a probe, not from the Bun source. Read the source of `--changed` if the spec relies on a detail, such as how it treats a `require` or a `.css` import.
3. The cost of testmon tracing on this suite is not measured.
