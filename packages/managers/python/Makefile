# Common tasks for the Python side of the managers package: the check of its lint, its types, and its tests.
# Run "make help" to list the targets. The root Makefile runs check and check-fast for each selected package.

.DEFAULT_GOAL := help
.PHONY: help install test lint typecheck rules check check-fast schema mutation

# Each command runs in the env of this member only. --exact removes each package it does not list,
# so an import of an app fails here (decision 07).
RUN = uv run --exact --package cpc-managers

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-11s %s\n", $$1, $$2}'

install: ## Install the dependencies
	uv sync --exact --package cpc-managers

test: ## Run the tests
	$(RUN) pytest -q

lint: ## Check the code style
	$(RUN) ruff check src tests

# Only the modules that a ticket touches must pass. The include list is in pyproject.toml.
typecheck: ## Check the types of the listed modules in basic mode
	$(RUN) pyright

# The rule tests of the pipeline run on this package through tests/test_rule_managers.py.
rules: ## Run the rule tests
	$(RUN) pytest -q tests/test_rule_managers.py

# The CI job on every push runs this target.
check: lint typecheck test ## Run lint, typecheck, and all the tests

# The prek hook runs this target on each commit, so it must stay fast. The package tests take a few seconds.
check-fast: lint typecheck test ## Run lint, typecheck, and the tests

# The site build checks [values.managers] of client.toml with this file, so commit it with the model change that rewrote it.
schema: ## Rewrite the exported JSON Schema of the package values
	$(RUN) python -c "from league.client import write_schema_file; from managers.values import ManagersValues; print(write_schema_file(ManagersValues))"

# A mutation run takes from seconds to minutes, so no check target, no hook, and no CI job runs it.
# [tool.mutmut] of pyproject.toml names the code and the test files. JOBS=<n> limits the child processes.
mutation: ## Run mutmut on the grade code and list each mutant that no test kills
	$(RUN) mutmut run $(if $(JOBS),--max-children $(JOBS))
	$(RUN) mutmut results
