# Agent text checks: map

App: both.
Spec branch: `agent-text-checks`.

## DESTINATION

One spec moves the enforceable rules of the workflow text into Rule tests and Step scripts, and deletes the prose that they replace. After it, an agent reads only judgment calls in the root and app `AGENTS.md` files, in `docs/agents/`, and in the 4ag skills.

## DECISIONS SO FAR

- The spec covers the 30 candidates of `.scratch/quick-wins/stale-agent-text/inventory/inv-1.md`, `inv-2.md`, and `inv-3.md`. `decisions/01-grill-destination.md`.
- The prose goes in full: a Rule test leaves no line, and a Step script leaves one command line. `decisions/01-grill-destination.md`.
- The ticket that adds a Rule test or a Step script also deletes its prose and replaces each test that asserts the prose. `decisions/01-grill-destination.md`.
- One spec holds all 30, with a kill rule for a script that replaces a judgment call. `decisions/01-grill-destination.md`. Decision ticket 06 replaced the length half of the rule.
- The glossary has the terms Rule test, Offense, and Step script. `decisions/01-grill-destination.md`.
- The quick Judge writes its `Test verdict:` lines into the quick file itself, and a Step script checks the diff. No script copies the reply. `decisions/02-prototype-quick-judge-reply.md`.
- The guard of `main` stops each commit on `main`, from an agent or from Brian, except a commit of only the three publish folders. No switch opens it. `decisions/03-grill-main-commit-guard.md`.
- The input of a Rule test sets its place: tracked files in `make check-fast`, the PR in `verdict.yml`, the commit in a hook step. The hook limit stays at 30 seconds, with 1 second per new test file. `decisions/04-grill-where-each-rule-test-runs.md`.
- This spec merges first, from `main`. `fast-loop` then merges `main` and revises its tickets 03, 10, 13, and 14 before its build. `decisions/05-grill-order-with-fast-loop.md`.
- 27 of the 30 candidates stay, item 31 joins, and 13 groups hold the scope. A script stays at 120 lines of code or fewer. `decisions/06-grill-final-candidate-list.md`.
- One new ADR 0040 amends ADRs 0016, 0033, and 0019. `decisions/07-spec-adr-for-step-scripts.md`.
- Each Step script uses only the Python standard library and runs as `python3 scripts/<name>.py` in both harnesses. `decisions/08-spec-both-harnesses.md`.
- The spec records the byte count of each in-scope file at the start, and an acceptance test records it at the end. `decisions/09-spec-byte-count-record.md`.

## NOT YET SPECIFIED

None.

## OUT OF SCOPE

- The rules of `GLOSSARY.md` in `inv-4.md`, such as the `_Avoid_` lint. They are mostly rules of product code, and they fit a second spec.
- The rules of the READMEs and the ADRs in `inv-5.md`. The same reason applies, and an ADR is a record that loads only on demand.
- A required status `check` in the ruleset `main`. It is a ruleset change with its own risk, and a task in the queue section `Ideas` holds it.
- The revision of tickets 03, 10, 13, and 14 of `fast-loop`. It belongs to that spec and runs after this spec merges. A task in the queue section `Ideas` holds it.
- The contract test of schema and writer, inv-1 #5. It is a test of product code, and a task in the queue section `Ideas` holds it.
- A script for the fix groups of a review. The split is a judgment call.
- The ablation eval of the agent text. It runs after this spec merges, on the full cut.
