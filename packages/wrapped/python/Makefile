.DEFAULT_GOAL := help
.PHONY: help install test live lint typecheck rules check check-fast

RUN = uv run --exact --package cpc-wrapped

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-11s %s\n", $$1, $$2}'

install: ## Install the dependencies
	uv sync --exact --package cpc-wrapped

test: ## Run the tests
	$(RUN) pytest -q

live: ## Run the live test of the wall time of a season read
	$(RUN) pytest -q -m live

lint: ## Check the code style
	$(RUN) ruff check src tests

typecheck: ## Check the types of the listed modules in basic mode
	$(RUN) pyright

rules: ## Run the rule tests
	$(RUN) pytest -q $(wildcard tests/test_rule_*.py)

check: lint typecheck test ## Run lint, typecheck, and all the tests

check-fast: lint typecheck test ## Run lint, typecheck, and the tests

