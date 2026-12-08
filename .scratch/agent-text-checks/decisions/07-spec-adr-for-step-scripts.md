# 07: Does ADR 0016 get an amendment for the Step script and the full-delete rule?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** spec

**Blocked by:** 06

**Status:** done

## Question

ADR 0016 says that the rules are checks. It does not name the Step script, and it does not say that the prose goes when the script exists. The spec records a new ADR that amends ADR 0016, or records why none is needed. Decision ticket 02 lets the quick Judge write its lines into the quick file, so the spec also records the amendment of ADR 0033. Decision ticket 03 makes the guard of `main` stop Brian too, so the spec also records one line in ADR 0019.

## Decision

Brian approved the spec on 2026-12-08, and the spec records the choice. One new ADR, number 0040, amends ADR 0016. It records the Step script, the full delete of prose, the cap of 120 lines, the limit of 1 second per test file, and the folder for slow tests. The same ADR amends ADR 0033 for the quick Judge and ADR 0019 for the guard of `main`. The ticket of the root guards writes it. See "Decision ticket 07" in `.scratch/agent-text-checks/PRD.md`.
