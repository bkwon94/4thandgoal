# Common tasks for the Python side of the wrapped package: the check of its lint, its types, and its tests.
# Run "make help" to list the targets. The root Makefile runs check and check-fast for each selected package.

.DEFAULT_GOAL := help
.PHONY: help install test live lint typecheck rules check check-fast

# Each command runs in the env of this member only. --exact removes each package it does not list,
# so an import of an app fails here (decision 07).
RUN = uv run --exact --package cpc-wrapped

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-11s %s\n", $$1, $$2}'

install: ## Install the dependencies
	uv sync --exact --package cpc-wrapped

test: ## Run the tests
	$(RUN) pytest -q

# The live test reads a whole finished season of cpc from Sleeper and times it, so no check runs it. Run it on purpose.
live: ## Run the live test of the wall time of a season read
	$(RUN) pytest -q -m live

lint: ## Check the code style
	$(RUN) ruff check src tests

# Only the modules that a ticket touches must pass. The include list is in pyproject.toml.
typecheck: ## Check the types of the listed modules in basic mode
	$(RUN) pyright

# The rule tests of the pipeline run on this package through tests/test_rule_wrapped.py. Each chapter rule has its own
# tests/test_rule_<topic>.py, and this target finds each one with no edit.
rules: ## Run the rule tests
	$(RUN) pytest -q $(wildcard tests/test_rule_*.py)

# The CI job on every push runs this target.
check: lint typecheck test ## Run lint, typecheck, and all the tests

# The prek hook runs this target on each commit, so it must stay fast. The package tests take a few seconds.
check-fast: lint typecheck test ## Run lint, typecheck, and the tests

