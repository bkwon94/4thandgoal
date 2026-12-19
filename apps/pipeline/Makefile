# Common tasks for the Cornerstone weekly report. The API app has its own Makefile in apps/api.
# Run "make help" to list the targets.

# The season of a league command. With no SEASON, the CLI takes the season that Sleeper is in, so a new season needs no edit.
SEASON ?=
SEASON_FLAG = $(if $(SEASON), --season $(SEASON))
# The client slug: the name of its folder under clients/. Each league command needs it, so it has no default.
CLIENT ?=

# Each command runs in the env of this member only. --exact removes each package it does not list, such as the API,
# so an import of an unlisted package fails here as it fails in the deploy (decision 07).
RUN = uv run --exact --package cornerstone

.DEFAULT_GOAL := help

.PHONY: need-week need-client need-main settings spares-list backtest help install test tests test-parallel test-serial golden lint typecheck rules check check-parallel check-parallel-1 check-parallel-2 check-parallel-3 check-parallel-4 check-serial check-fast build publish page-json facts rankings sim sim-fixtures midseason midseason-publish wrapped-facts wrapped wrapped-cards wrapped-publish need-season push

help: ## List the targets
	@grep -E '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-11s %s\n", $$1, $$2}'

install: ## Install the dependencies
	uv sync --exact --package cornerstone

# The tests share no files or data, so they run in parallel. A test that measures wall time is marked serial and runs alone. See .scratch/fast-cycle/decisions/09-research-parallel-pytest.md.
# The serial pass runs each serial test with its full assertion, alone, so no check gets weaker.
# Each -m replaces the -m of addopts in pyproject.toml, so each pass also leaves out live.
# The CI log gives the time of each of the 10 slowest tests of each pass (.scratch/fast-loop/PRD.md, AT-26).
DURATIONS = --durations=10
test: test-parallel test-serial ## Run the tests

test-parallel: ## Run the tests that can share the CPU
	$(RUN) pytest -q $(DURATIONS) -n auto -m 'not live and not serial'

test-serial: ## Run the tests that measure wall time, alone
	$(RUN) pytest -q $(DURATIONS) -p no:xdist -m 'serial and not live'

# A golden change must show in review, so commit the rewritten files with the code that changed them.
golden: ## Rewrite the golden files of the week 6 fixtures and of the playoff weeks of the playoff fixture
	$(RUN) python tests/golden.py
	$(RUN) python tests/playoffs.py

lint: ## Check the code style
	$(RUN) ruff check src tests

# Only the modules that a ticket touches must pass. The include list is in pyproject.toml.
typecheck: ## Check the types of the listed modules in basic mode
	$(RUN) pyright

# The CI job on every push runs this target. See docs/adr/0014-the-rules-are-checks.md.
check: lint typecheck test ## Run lint, typecheck, and all the tests

# CI runs these two targets as two jobs at the same time. Together they run what "check" runs.
check-parallel: lint typecheck test-parallel ## Run lint, typecheck, and the parallel tests

check-serial: test-serial ## Run the serial tests

# CI runs the parallel tests in 4 shard jobs, and PYTEST_SHARD picks the tests of each shard (tests/shard.py). Each test
# lands in exactly one shard. Shard 1 also runs lint and typecheck, so no job runs them twice. Together the four targets
# run what "check-parallel" runs.
check-parallel-1: lint typecheck ## Run lint, typecheck, and shard 1 of 4 of the parallel tests
	PYTEST_SHARD=1/4 $(RUN) pytest -q $(DURATIONS) -n auto -m 'not live and not serial'

check-parallel-2: ## Run shard 2 of 4 of the parallel tests
	PYTEST_SHARD=2/4 $(RUN) pytest -q $(DURATIONS) -n auto -m 'not live and not serial'

check-parallel-3: ## Run shard 3 of 4 of the parallel tests
	PYTEST_SHARD=3/4 $(RUN) pytest -q $(DURATIONS) -n auto -m 'not live and not serial'

check-parallel-4: ## Run shard 4 of 4 of the parallel tests
	PYTEST_SHARD=4/4 $(RUN) pytest -q $(DURATIONS) -n auto -m 'not live and not serial'

# The root check-fast runs the test files that read a changed path, such as the tracker rule test of a .scratch change.
tests: ## Run the test files of FILES, as paths from this folder
	$(RUN) pytest -q $(FILES)

# Name a rule test tests/test_rule_<topic>.py. This target finds each one with no edit.
rules: ## Run the rule tests
	$(RUN) pytest -q tests/test_layers.py $(wildcard tests/test_rule_*.py)

# The prek hook runs this target on each commit, so it must stay under 30 seconds.
# Install the hook one time per clone with "prek install".
check-fast: lint typecheck rules ## Run lint, typecheck, and the rule tests

# Usage: make build CLIENT=cpc WEEK=7 [SEASON=<season>]
build: need-client need-week ## Build the report of a week (CLIENT and WEEK required)
	$(RUN) cornerstone build --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

# This target commits the build, data, and published folders of the season under clients/$(CLIENT)/ and pushes the repo.
publish: need-client need-week ## Publish a week to clients/$(CLIENT)/published and push it (CLIENT and WEEK required)
	$(RUN) cornerstone publish --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

page-json: need-client need-week ## Write page.json for a saved week (CLIENT and WEEK required)
	$(RUN) cornerstone page-json --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

facts: need-client need-week ## Rebuild facts.json of a saved week from its saved inputs (CLIENT and WEEK required)
	$(RUN) cornerstone facts --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

rankings: need-client need-week ## Write rankings.json for a saved week (CLIENT and WEEK required)
	$(RUN) cornerstone rankings --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

# It reads the saved data of the week and calls no writer and no network. It writes only to the build folder.
sim: need-client need-week ## Write week-NN/sim.json for a saved week, the sim step of the build (CLIENT and WEEK required)
	$(RUN) cornerstone sim --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

# The playoff fixture and the season-end fixture of the sim page tests (season-sim ACCEPTANCE.md): the inputs of the
# saved week that the command pins, with the later weeks played as stored run 1. It writes only the fixture folder of the sim package.
sim-fixtures: ## Write the playoff and season-end fixtures of the sim page tests from the pinned week of CPC
	$(RUN) cornerstone sim-fixtures --client cpc --out ../../packages/sim/site/fixtures

# The report is one edited moment per season, so only this target builds it, never the weekly build.
# It writes only to the build folder of the season, never to published/.
midseason: need-client need-week ## Write the midseason report of a saved week (CLIENT and WEEK required)
	$(RUN) cornerstone midseason --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

# It checks each blurb of the draft again and refuses on a failure. It commits only midseason.json and sim.json of the
# published season folder, then pushes the repo, as the weekly publish does.
midseason-publish: need-client need-week ## Check the midseason draft, then commit it to published and push it (CLIENT and WEEK required)
	$(RUN) cornerstone midseason-publish --client $(CLIENT)$(SEASON_FLAG) --week $(WEEK)

wrapped-facts: need-client need-season ## Write the facts of the league deck of Wrapped of a season (CLIENT and SEASON required)
	$(RUN) cornerstone wrapped-facts --client $(CLIENT) --season $(SEASON)

wrapped: need-client need-season ## Write the text of each deck of Wrapped of a finished season (CLIENT and SEASON required)
	$(RUN) cornerstone wrapped --client $(CLIENT) --season $(SEASON)

wrapped-cards: need-client need-season ## Write again only the changed cards of wrapped.json in the build folder, and each card of CARDS, such as CARDS=L9,L10 (CLIENT and SEASON required)
	$(RUN) cornerstone wrapped-cards --client $(CLIENT) --season $(SEASON) --cards "$(CARDS)"

wrapped-publish: need-client need-season ## Commit wrapped.json of a season to published and push it (CLIENT and SEASON required)
	$(RUN) cornerstone wrapped-publish --client $(CLIENT) --season $(SEASON)

settings: need-client ## Print the League settings and the derived sizes of a season (CLIENT required)
	$(RUN) cornerstone settings --client $(CLIENT)$(SEASON_FLAG)

# The two commands of the Finder backtest call the live Jev on the live week, so make check-fast never runs them.
# TYPESAFE_API_KEY must be set. The marks file holds Brian's Backtest marks (decision 05).
MARKS ?= ../../.scratch/deadline-week/backtest-marks.json
spares-list: need-client ## Print about 30 Spares tree stops and passes of the live week for Brian to mark (CLIENT required)
	$(RUN) cornerstone spares-list --client $(CLIENT)$(SEASON_FLAG)

backtest: need-client ## Check each Backtest mark against the tree with the live Jev (CLIENT required, MARKS optional)
	$(RUN) cornerstone backtest --client $(CLIENT)$(SEASON_FLAG) --marks $(MARKS)

# The refresh cron runs from main.
push: need-main ## Push main to origin (main branch, clean tree only)
	git push origin main

need-client:
	@test -n "$(CLIENT)" || { echo "Set CLIENT, the client slug. Example: make $(MAKECMDGOALS) CLIENT=cpc WEEK=8"; exit 1; }

need-week:
	@test -n "$(WEEK)" || { echo "Set WEEK. Example: make $(MAKECMDGOALS) WEEK=7"; exit 1; }

need-season:
	@test -n "$(SEASON)" || { echo "Set SEASON to the year of a finished season. Example: make $(MAKECMDGOALS) SEASON=<year>"; exit 1; }

# The guard reads only the tracked files of the pipeline folder. The tracker is the root .scratch, outside it.
need-main:
	@test "$$(git branch --show-current)" = main || { echo "Stop: the branch is not main."; exit 1; }
	@test -z "$$(git status --porcelain --untracked-files=no -- .)" || { echo "Stop: the tree has uncommitted changes."; exit 1; }
