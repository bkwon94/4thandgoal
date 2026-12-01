# The What-if answers from an older week

Kind: bug
Status: in-progress
Branch: `bug-stale-what-if`.
Source: the session of 2026-12-01.
Boundary: holds. 2 items of one kind; no new term or ADR (the gate of ADR 0017 stays, and its path list gains the sim files that the image holds); no moved seam; each done condition is one sentence.

## Items

### 1. The week card shows the games of an older week after a result is set

Done condition: After you select a Week 13 outcome, the root-for list still shows the Week 13 matchups once the update completes, also when the API answers from week 11.
Method: diagnosing-bugs
Cause: pending
Red: pending
Green: pending
Test verdict: pending

### 2. A publish of a new sim file does not deploy the API

Done condition: A push to `main` whose only API input is a new `clients/*/published/*/week-*/sim.json`, such as `dcb77b8b`, passes the path gate of `deploy-api.yml`.
Method: diagnosing-bugs
Cause: pending
Red: pending
Green: pending
Test verdict: pending

## Comments
