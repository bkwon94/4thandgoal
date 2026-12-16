# Root Makefile of the repo. One command checks the three apps and each package: "make check".
# Run "make help" to list the targets.

.DEFAULT_GOAL := help
.PHONY: help check check-fast dead-code check-scripts check-scripts-lane check-site check-site-unit check-site-browser check-pipeline check-pipeline-parallel check-pipeline-parallel-1 check-pipeline-parallel-2 check-pipeline-parallel-3 check-pipeline-parallel-4 check-pipeline-serial check-api check-api-1 check-api-2 check-api-3 check-packages

# The command of each app, per target. Each app owns its rules, so the root only calls them.
site-check = pnpm --dir apps/site check
# With a selection, the site fast check runs the site tests that SITE_ENV names: the tests that Bun --changed reaches
# from the base, the test files that read a changed path, or both. Without one, it runs every site test.
# A git hook sets GIT_DIR and GIT_INDEX_FILE and no GIT_WORK_TREE, so git takes the folder of the command as the top of the
# work tree. A site test that runs git from apps/site, such as the tracker rule test, would read apps/site as the top. The
# env -u calls make git find the work tree from the folder, as it does outside a hook.
# The hook caps the worker processes of `bun test` at HOOK_TEST_WORKERS. Two commits at the same time then leave each site
# test enough CPU for its 5 s timeout. A run with no STAGED uses 3 workers, or one per CPU core when CI is set.
HOOK_TEST_WORKERS = 3
site-check-fast = $(if $(filter 1,$(STAGED)),BUN_TEST_WORKERS=$(HOOK_TEST_WORKERS) )$(SITE_ENV) LINT_FILES="$(LINT_FILES)" FMT_FILES="$(FMT_FILES)" env -u GIT_DIR -u GIT_INDEX_FILE -u GIT_PREFIX -u GIT_WORK_TREE pnpm --dir apps/site check:fast
pipeline-check = make -C apps/pipeline check
pipeline-check-fast = make -C apps/pipeline check-fast
pipeline-check-parallel = make -C apps/pipeline check-parallel
pipeline-check-parallel-1 = make -C apps/pipeline check-parallel-1
pipeline-check-parallel-2 = make -C apps/pipeline check-parallel-2
pipeline-check-parallel-3 = make -C apps/pipeline check-parallel-3
pipeline-check-parallel-4 = make -C apps/pipeline check-parallel-4
pipeline-check-serial = make -C apps/pipeline check-serial
api-check = make -C apps/api check
api-check-1 = make -C apps/api check-1
api-check-2 = make -C apps/api check-2
api-check-3 = make -C apps/api check-3
api-check-fast = make -C apps/api check-fast
# The check of a package runs its Python side. The check of the site app typechecks and tests the site side of each
# package, and a change in a package always selects the site, because the site depends on each package.
package-check = $(if $(wildcard packages/$(1)/python),make -C packages/$(1)/python $(2); ,echo "The site check covers it."; )

# The root scripts have their own tests, such as the Test verdict rule of scripts/verdict.py. A Python test uses only the
# Python standard library, and each Python test file uses 1 second of CPU time or less, so both targets run them first.
# A .mjs script has a bun:test test. The path ./scripts needs its "./": without it, Bun reads a name filter.
# The -B flag writes no __pycache__, so a run leaves the tree clean. unittest discover enters only a folder with an
# __init__.py, so scripts/slow/__init__.py lets the full check run the slow tests, which the scripts lane leaves out.
scripts-bun = bun test ./scripts
# vulture gives a plain unused variable 60% confidence, and a model field often looks like one, so the check reads 80% and up.
# The --isolated run keeps vulture out of the shared .venv, so it runs beside the Python lane.
PYTHON_SRC = packages/*/python/src apps/api/src apps/pipeline/src
dead-code = make --no-print-directory dead-code
scripts-check = $(dead-code) && $(scripts-bun) && python3 -B -m unittest discover -s scripts -p 'test_*.py'

# With BASE set, only the apps and the packages that a change since the merge base selects run: each changed member,
# and each member that needs it. A change outside apps/ and packages/, such as a root file, selects every one,
# except a record, such as a file under .scratch/ or GLOSSARY.md, or a path of scripts/path_readers.py, such as a
# published file under clients/, which select only the test files that read them.
# The hook sets STAGED=1 to use the commit index. Without either option, run every member. The site runs first.
# See scripts/select_rule.py for the rule.
ALL_APPS = site pipeline api
SELECTION = $(if $(filter 1,$(STAGED)),--staged,$(BASE))
# A test file that the rule names alone, such as the tracker rule test of a .scratch change, runs without a full check
# of its member: SITE_ENV names the site files, and PIPELINE_TESTS names the pipeline files.
# Each one runs on its first use only, so a target such as check-api-1 runs no selection.
select = $(call checked,$(shell python3 -B scripts/changed_apps.py $(1) $(SELECTION) || echo selection-failed))
checked = $(if $(findstring selection-failed,$(1)),$(error Cannot select the checks of $(SELECTION)),$(1))
CHANGED = $(if $(SELECTION),$(eval CHANGED := $(call select,))$(CHANGED))
SITE_ENV = $(if $(SELECTION),$(eval SITE_ENV := $(call select,--site-env))$(SITE_ENV))
PIPELINE_TESTS = $(if $(SELECTION),$(eval PIPELINE_TESTS := $(call select,--pipeline-tests))$(PIPELINE_TESTS))
APPS = $(if $(SELECTION),$(filter $(ALL_APPS),$(CHANGED)),$(ALL_APPS))
PY_APPS = $(filter-out site,$(APPS))
# The lanes of check-fast. Each lane is one shell command. The scripts lane fails a test file that uses over 1 second of CPU time.
scripts-lane = echo "==> scripts: check-fast"; $(dead-code) && $(scripts-bun) && python3 -B scripts/scripts_lane.py scripts
site-lane = echo "==> site: check-fast"; $(site-check-fast)
# A heavy run takes one of the 2 slots of the Mac, and a third run waits. See scripts/heavy_run.py.
heavy-run = python3 -B scripts/heavy_run.py
# The check-fast of the pipeline runs each rule test, so the lane runs PIPELINE_TESTS only without it.
PIPELINE_TESTS_RUN = $(if $(filter pipeline,$(PY_APPS)),,$(PIPELINE_TESTS))
python-lane = set -e; $(foreach app,$(PY_APPS),echo "==> $(app): check-fast"; $($(app)-check-fast); )$(foreach pkg,$(PACKAGES),echo "==> packages/$(pkg): check-fast"; $(call package-check,$(pkg),check-fast))$(if $(PIPELINE_TESTS_RUN),echo "==> pipeline: the test files that read a changed path"; make -C apps/pipeline tests FILES="$(PIPELINE_TESTS_RUN)")
# Quote one command as one shell word: wrap it in single quotes, and write each single quote in it as '\''.
quote = '$(subst ','\'',$(1))'
# Node 22.17 cannot read the .ts files of packages/design, so check-fast stops before a lane starts on a Node older than 24.
node-check = node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 24 ? 1 : 0)' 2>/dev/null || { echo "Node 24 or later must be first on PATH. Fix: put Node 24 first on PATH, such as with nvm use 24."; exit 1; }
# The hook lints only the staged site files and root scripts, as paths from the repo root. LINT_FILES is empty without STAGED=1, and the
# lint script of the site then lints all site code. The paths leave out packages/design/lint/fixtures/, which break the
# rules on purpose for the rule test. A git pathspec * crosses a slash, so 'packages/*/site/*.tsx' matches a fixture
# under a site/ui/ folder, and the exclude drops it.
LINT_FILES = $(if $(filter 1,$(STAGED)),$(shell git diff --cached --name-only --diff-filter=d -- 'apps/site/*.ts' 'apps/site/*.tsx' 'apps/site/*.mjs' 'packages/*/site/*.ts' 'packages/*/site/*.tsx' packages/design/lint/plugin.mjs 'packages/design/lint/rules/*.mjs' 'scripts/*.mjs' ':(exclude)packages/design/lint/fixtures/*'))
# The hook checks the format of the same staged files, plus the CSS files. FMT_FILES is empty without STAGED=1, and the
# fmt scripts of the site then take all site code and package code.
FMT_FILES = $(if $(filter 1,$(STAGED)),$(shell git diff --cached --name-only --diff-filter=d -- 'apps/site/*.ts' 'apps/site/*.tsx' 'apps/site/*.mjs' 'apps/site/*.mts' 'apps/site/*.css' 'packages/*/site/*.ts' 'packages/*/site/*.tsx' 'packages/*/site/*.css' packages/design/lint/plugin.mjs 'packages/design/lint/rules/*.mjs'))
PACKAGES = $(if $(SELECTION),$(filter-out $(ALL_APPS),$(CHANGED)),$(notdir $(wildcard packages/*)))

help: ## List the targets
	@grep -E '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

# The local full run and the prek hook run these targets. set -e stops the run at the first failure.
# Usage: make check [BASE=origin/main]
check: ## Run the full check of every app and package (BASE=<ref> runs only the changed ones)
	@set -e; \
	echo "==> scripts: check"; $(scripts-check); \
	$(if $(strip $(APPS) $(PACKAGES)),$(foreach app,$(APPS),echo "==> $(app): check"; $($(app)-check); )$(foreach pkg,$(PACKAGES),echo "==> packages/$(pkg): check"; $(call package-check,$(pkg),check)),echo "No app or package changed since $(BASE). Nothing to run.")

# The hook calls this target with STAGED=1. Install the hook one time per clone with "prek install".
# Three lanes run at the same time through scripts/parallel.py: the root scripts, the site, and the Python members. The
# Python members stay in one lane, one after another, because two "uv run --exact --package" runs in one checkout break
# each other. Each lane prints its output as one block when it ends. The lanes sit on one line, so "make -n" shows the
# whole plan and runs nothing.
# The select line names the groups and the test files, so the hook, a BASE run, and the first job of Check compare.
check-fast: ## Run fast checks (BASE=<ref> selects changes since the merge base, STAGED=1 selects the commit index)
	@$(node-check); $(if $(SELECTION),python3 -B scripts/changed_apps.py --groups $(SELECTION); )$(if $(strip $(APPS) $(PACKAGES) $(SITE_ENV) $(PIPELINE_TESTS_RUN)),,echo "$(if $(filter 1,$(STAGED)),No staged change selects a test.,No change since $(BASE) selects a test.) Only the scripts lane runs."; )$(heavy-run) check-fast -- python3 -B scripts/parallel.py scripts $(call quote,$(scripts-lane))$(if $(filter site,$(APPS))$(SITE_ENV), site $(call quote,$(site-lane)))$(if $(strip $(PY_APPS) $(PACKAGES) $(PIPELINE_TESTS_RUN)), python $(call quote,$(python-lane)))

dead-code: ## Find dead Python code with vulture: an unused import or argument, or code after a return
	@uv run --locked --isolated --only-group dead-code vulture $(PYTHON_SRC) --min-confidence 80

# One target per member, for the CI job of that member. Each one runs the full check of its member and ignores BASE,
# because CI always runs every member. "make check" runs the same commands in sequence.
# The -v flag lists each case, so the CI log names each test of the root scripts.
check-scripts: ## Run the full check of the root scripts
	@echo "==> scripts: check"; $(scripts-check) -v

# A PR in CI calls this target, so a PR with only records leaves out the slow tests of scripts/slow/. The -v flag lists
# each case, so the CI log names each test, such as the tracker rule tests of scripts/.
check-scripts-lane: ## Run the scripts lane: the root script tests without scripts/slow/
	@$(scripts-lane) -v

check-site: ## Run the full check of the site
	@echo "==> site: check"; $(site-check)

# CI splits the full check of the site into two jobs that run at the same time. "make check-site" runs both halves in
# sequence: the unit half first, then the browser half.
check-site-unit: ## Run the unit half of the site check: the lint, the format check, the client build, typecheck, and bun test
	@echo "==> site: check:fast"; pnpm --dir apps/site check:fast

check-site-browser: ## Run the browser half of the site check: Playwright and the export of each client
	@echo "==> site: check:browser"; pnpm --dir apps/site check:browser

check-pipeline: ## Run the full check of the pipeline
	@echo "==> pipeline: check"; $(pipeline-check)

# CI splits the full check of the pipeline into two jobs that run at the same time. "make check-pipeline" runs both halves.
check-pipeline-parallel: ## Run the parallel half of the pipeline check: lint, typecheck, and the parallel tests
	@echo "==> pipeline: check-parallel"; $(pipeline-check-parallel)

# CI splits the parallel half again into 4 shard jobs. Shard 1 also runs lint and typecheck. Together they run the parallel half.
check-pipeline-parallel-1: ## Run lint, typecheck, and shard 1 of 4 of the parallel pipeline tests
	@echo "==> pipeline: check-parallel-1"; $(pipeline-check-parallel-1)

check-pipeline-parallel-2: ## Run shard 2 of 4 of the parallel pipeline tests
	@echo "==> pipeline: check-parallel-2"; $(pipeline-check-parallel-2)

check-pipeline-parallel-3: ## Run shard 3 of 4 of the parallel pipeline tests
	@echo "==> pipeline: check-parallel-3"; $(pipeline-check-parallel-3)

check-pipeline-parallel-4: ## Run shard 4 of 4 of the parallel pipeline tests
	@echo "==> pipeline: check-parallel-4"; $(pipeline-check-parallel-4)

check-pipeline-serial: ## Run the serial half of the pipeline check: the tests that measure wall time
	@echo "==> pipeline: check-serial"; $(pipeline-check-serial)

check-api: ## Run the full check of the API
	@echo "==> api: check"; $(api-check)

# CI splits the check of the API into 3 shard jobs. Shard 1 also runs lint and typecheck. Together they run the check.
check-api-1: ## Run lint, typecheck, and shard 1 of 3 of the API tests
	@echo "==> api: check-1"; $(api-check-1)

check-api-2: ## Run shard 2 of 3 of the API tests
	@echo "==> api: check-2"; $(api-check-2)

check-api-3: ## Run shard 3 of 3 of the API tests
	@echo "==> api: check-3"; $(api-check-3)

# The packages run one after another, because two "uv run --exact --package" runs in one checkout break each other.
check-packages: ## Run the full check of each package
	@set -e; \
	$(foreach pkg,$(notdir $(wildcard packages/*)),echo "==> packages/$(pkg): check"; $(call package-check,$(pkg),check))
