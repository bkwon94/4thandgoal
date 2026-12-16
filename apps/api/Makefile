# Common tasks for the Cornerstone API app: the check, the local run, and the deploy to Fly.
# Run "make help" to list the targets.

.DEFAULT_GOAL := help
.PHONY: need-main help install test lint typecheck rules check check-1 check-2 check-3 check-fast api api-evidence image deploy logs

# Each command runs in the env of this member only. --exact removes each package it does not list,
# so an import of an unlisted package fails here as it fails in the deploy (decision 07).
RUN = uv run --exact --package cpc-api
# The root of the repo. The image builds from it, because the API is a member of the root uv workspace.
ROOT = $(abspath $(CURDIR)/../..)
# The root that holds clients/ and data/ for api-evidence: the repo, or a temp root of bin/verify launch --season-state.
API_REPO ?= $(ROOT)

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-11s %s\n", $$1, $$2}'

install: ## Install the dependencies
	uv sync --exact --package cpc-api

# The tests share no files or data, so they run in parallel. A test that measures wall time is marked serial and runs alone. See .scratch/fast-cycle/decisions/09-research-parallel-pytest.md.
test: ## Run the tests
	$(RUN) pytest -q -n auto

lint: ## Check the code style
	$(RUN) ruff check src tests

# Only the modules that a ticket touches must pass. The include list is in pyproject.toml.
typecheck: ## Check the types of the listed modules in basic mode
	$(RUN) pyright

# The rule tests of the pipeline run on this app through tests/test_rule_api.py.
rules: ## Run the rule tests
	$(RUN) pytest -q tests/test_rule_api.py

# The CI job on every push runs this target. See docs/adr/0014-the-rules-are-checks.md.
check: lint typecheck test ## Run lint, typecheck, and all the tests

# CI runs the tests in 3 shard jobs, and PYTEST_SHARD picks the tests of each shard (tests/conftest.py). Shard 1 also
# runs lint and typecheck, so no job runs them twice. Together the three targets run what "check" runs.
check-1: lint typecheck ## Run lint, typecheck, and shard 1 of 3 of the tests
	PYTEST_SHARD=1/3 $(RUN) pytest -q -n auto

check-2: ## Run shard 2 of 3 of the tests
	PYTEST_SHARD=2/3 $(RUN) pytest -q -n auto

check-3: ## Run shard 3 of 3 of the tests
	PYTEST_SHARD=3/3 $(RUN) pytest -q -n auto

# The prek hook runs this target on each commit, so it must stay under 30 seconds.
check-fast: lint typecheck rules ## Run lint, typecheck, and the rule tests

# The API reads clients/ and data/ under the repo root, so the repo it reads is the root.
# Each client needs its own passphrase, so the target sets one for each folder under clients/, such as
# CORNERSTONE_PASSPHRASE_CPC=localtest.
PASSPHRASES = $(foreach slug,$(notdir $(wildcard $(ROOT)/clients/*)),CORNERSTONE_PASSPHRASE_$(shell echo $(slug) | tr a-z A-Z)=localtest)

api: ## Run the API on port 8080 with the test passphrase localtest
	$(PASSPHRASES) CORNERSTONE_REPO=$(ROOT) $(RUN) uvicorn --factory cornerstone_api.app:app_from_env --port 8080

# Evidence runs only: an analyzer test of an evidence run makes many requests, and the default limit of 10 would
# make it wait 61 s. The API stays real. Fly never sets the value, so production keeps 10.
# The API answers only the origins it allows, so this target allows one origin, API_ORIGIN. A smoke run and an evidence
# round start this target themselves, each with a free API_PORT and the origin of its own site server. The defaults are
# the port 8080 and EVIDENCE_ORIGIN of apps/site/e2e/evidence.ts, for a run by hand.
API_PORT ?= 8080
API_ORIGIN ?= http://127.0.0.1:4173
# The evidence API runs beside the checks of the same checkout. The --exact sync of uv run removes each package that
# cpc-api does not list, so in the shared .venv it would break a check that runs at the same time. This env is its own.
# --host 127.0.0.1 makes uvicorn print the exact address, so the start of a run can wait for the line of its own port.
api-evidence: ## Run the API like api, with a limit of 600 requests per minute, for evidence runs only (API_PORT, API_ORIGIN, API_REPO)
	$(PASSPHRASES) CORNERSTONE_RATE_LIMIT_PER_MINUTE=600 CORNERSTONE_ALLOWED_ORIGINS=$(API_ORIGIN) CORNERSTONE_REPO=$(API_REPO) UV_PROJECT_ENVIRONMENT=$(ROOT)/.venv-api-evidence $(RUN) uvicorn --factory cornerstone_api.app:app_from_env --host 127.0.0.1 --port $(API_PORT)

image: ## Build the image of the API with the local Docker
	docker build -f $(ROOT)/apps/api/Dockerfile -t cpcfantasy-api $(ROOT)

# The build context is the repo root, so each path goes to flyctl as a flag.
deploy: need-main ## Deploy the API to Fly (main branch, clean tree only)
	cd $(ROOT) && fly deploy . --config apps/api/fly.toml --dockerfile apps/api/Dockerfile --ignorefile apps/api/Dockerfile.dockerignore

logs: ## Show the Fly logs of the API
	fly logs --app cpcfantasy-api

# The guard reads only the tracked files of the API folder.
need-main:
	@test "$$(git branch --show-current)" = main || { echo "Stop: the branch is not main."; exit 1; }
	@test -z "$$(git status --porcelain --untracked-files=no -- .)" || { echo "Stop: the tree has uncommitted changes."; exit 1; }
