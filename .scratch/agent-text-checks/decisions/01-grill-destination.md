# 01: The destination of the feature

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

Which text does the one spec cover, what does the prose become, and how large is the spec? The map needs these answers before it can list the fog.

## Decision

Brian decided each item on 2026-12-08, in the session that wrote the map.

1. The spec covers the workflow text only: the root and app `AGENTS.md` files, `docs/agents/`, and the 4ag skills. The source is the three top-10 lists of `.scratch/quick-wins/stale-agent-text/inventory/inv-1.md`, `inv-2.md`, and `inv-3.md`, which hold 30 candidates. The reason: each agent loads this text on each run, and the count matches the goal of about 30 rules.
2. The prose of a rule goes in full when its Rule test or its Step script exists. A Rule test leaves no line in the text. A Step script leaves one line: "Run `<command>`." Each Rule test prints the rule and the fix in its failure line, in the report shape of ADR 0016. The reason for a rule goes in the docstring of its script.
3. The ticket that adds a Rule test or a Step script also deletes the prose that it replaces. The reason: the text and the script never disagree on `main`.
4. One spec holds all 30 candidates, with a kill rule. A candidate leaves the spec if its script needs more lines than the prose that it removes, or if it replaces a judgment call. The reason: the ablation eval comes next, and it needs the full cut on `main`.
5. `GLOSSARY.md` gets three Workflow terms: Rule test, Offense, and Step script.
6. A ticket that deletes prose which `scripts/test_skill_smoke.py` or `scripts/test_retro_skill.py` asserts must replace that test with a test of the script.
