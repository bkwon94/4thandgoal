# Eggs removal: acceptance tests

Spec: `.scratch/eggs-removal/PRD.md`.

The Test verdict: the Judge gives one for each test in `VERDICTS.md`. The Judge is a fresh subagent that reads only this file and the evidence. The PR merges when every test has PASS and Brian gives no FAIL in a PR comment (ADR 0026). The agent that builds the work records the evidence and gives no Test verdict.

## Tests

AT-1: The home page shows no egg banner
App: site
Stories: 1
Given: the site built for the client `cpc` with the published data of `2026` week 12.
When: the reader opens the home page `/`.
Then: the page shows no egg banner and no text with the word "egg", and its first block sits at the same place as on `main` in the same state.
Evidence: screenshots of the page at 375, 768, and 1280 px, each in the light theme and the dark theme, on the spec branch and on `main`.

AT-2: The menu has no egg board entry
App: site
Stories: 2
Given: the site built for `cpc` with `2026` week 12.
When: the reader opens the menu sheet from the home page.
Then: the menu lists no entry that names eggs or an egg board.
Evidence: screenshots of the open menu sheet at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-3: The old egg board path shows the normal 404 page
App: site
Stories: 4
Given: the site built for `cpc` with `2026` week 12.
When: the reader opens `/eggs/`.
Then: the site shows its normal 404 page, the same page as for `/no-such-page/`.
Evidence: screenshots of `/eggs/` and of `/no-such-page/` at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-4: A hold on a manager avatar shows no egg button
App: site
Stories: 3
Given: the site built for `cpc` with `2026` week 12, at 390 x 660 in iPhone WebKit.
When: the reader holds a manager avatar on the home page for 2 s.
Then: no button "Crack the egg" shows, and the page sends no request whose path contains `/eggs/`.
Evidence: the Playwright output with the count of buttons named "Crack the egg" and the list of requests to `/eggs/`, and one screenshot after the hold.

AT-5: No page of the site sends a request to an eggs path
App: site
Stories: 8
Given: the site built for `cpc` with `2026` week 12, with a local API.
When: a browser opens `/`, the week page of week 12, the page of one manager, the trade analyzer, and the front door, in that order.
Then: the network log of the five pages holds no request whose path contains `/eggs/`.
Evidence: the network log of each page, filtered to the path `/eggs/`, and the full count of requests of each page.

AT-6: The trade analyzer gives a result as before
App: site
Stories: 5, 19, 20
Given: the site built for `norcal` with `2026` week 12, with a local API. The trade deadline of `cpc` has passed, and `norcal` trades stay open until 2026-12-15.
When: the reader runs the analyzer flow of the flow list in a smoke run.
Then: the flow passes, and the result card shows a Lean for the trade.
Evidence: the smoke run log and the screenshots of the result card at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-7: The manager pages work as before
App: site
Stories: 6, 19, 20
Given: the site built for `cpc` with `2026` week 12.
When: the reader runs the manager page flow of the flow list in a smoke run.
Then: the flow passes, and the page shows the roster rows of the manager.
Evidence: the smoke run log and the screenshots of one manager page at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-8: The front door and its tour work as before
App: site
Stories: 7
Given: the site built for `cpc` with `2026` week 12.
When: the reader runs the front door flow of the flow list in a smoke run, with the tour.
Then: the flow passes, and the tour steps show from first to last.
Evidence: the smoke run log and the screenshots of the first tour step at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-9: The pipeline lists no egg command
App: pipeline
Stories: 10
Given: the spec branch at its last commit.
When: the reader runs `uv run --exact --package cornerstone cornerstone --help`.
Then: the list of commands holds no `egg-draft` and no `egg-drop`.
Evidence: the command and its full output.

AT-10: The publish takes no egg file and runs no egg drop
App: pipeline
Stories: 9
Given: the spec branch at its last commit.
When: the reader runs `uv run --exact --package cornerstone cornerstone publish --help`, and then the CLI test of the publish steps.
Then: the help shows no `--eggs-file`, and the test shows that the last step of the publish is the step before the old egg drop.
Evidence: both commands and their output.

AT-11: The API answers 404 on an old eggs path
App: api
Stories: 12
Given: the local evidence API on the spec branch, for the client `cpc`.
When: the reader sends `GET /clients/cpc/eggs/board` and `POST /clients/cpc/eggs/check`.
Then: each call answers 404.
Evidence: the two `curl` commands with their status lines and bodies.

AT-12: The API starts with no commissioner key
App: api
Stories: 11
Given: an environment with no variable whose name starts with `CORNERSTONE_COMMISSIONER_KEY_` and no `CORNERSTONE_EGGS_DIR`.
When: the reader starts the local API and sends `GET /health`.
Then: the API starts, and the call answers 200.
Evidence: the output of `env | grep CORNERSTONE_`, the start log of the API, and the `curl` status line.

AT-13: The client cpc passes the client check with its other packages
App: pipeline
Stories: 16
Given: `clients/cpc/client.toml` on the spec branch.
When: the reader runs the client check of the pipeline for `cpc`.
Then: the check passes, and the packages of `cpc` are `week`, `rankings`, `managers`, `analyzer`, `midseason`, and `sim`.
Evidence: the command, its output, and the `packages` line of `clients/cpc/client.toml`.

AT-14: A client config with the eggs package fails the client check
App: pipeline
Stories: 15
Given: a temp copy of `clients/cpc/client.toml` with `"eggs"` added to `packages`.
When: the reader runs the client check on the temp copy.
Then: the check fails, and its message names `eggs` as a package it does not accept.
Evidence: the command and its output.

AT-15: A fresh install has no eggs member
App: both
Stories: 24
Given: a fresh worktree of the spec branch.
When: the reader runs `uv sync --all-packages` and `pnpm install --frozen-lockfile` at the root.
Then: both commands pass, and neither `uv.lock` nor `pnpm-lock.yaml` names `cpc-eggs` or `@cpc/eggs`.
Evidence: both commands with their output, and `git grep -n -e cpc-eggs -e @cpc/eggs -- uv.lock pnpm-lock.yaml` with its output.

AT-16: The full check passes
App: both
Stories: 22, 25
Given: the spec branch at its last commit.
When: CI runs the check `Check` on the PR.
Then: `Check` passes, and the Playwright projects of the run hold no project named `eggs`.
Evidence: the link to the CI run, its result, and the list of Playwright projects from `apps/site/playwright.config.ts`.

AT-17: The tracked code names no egg feature
App: both
Stories: 19, 21, 23, 29, 30
Given: the spec branch at its last commit.
When: the reader runs `git grep -il egg -- ':!.scratch' ':!docs/adr' ':!clients/*/data' ':!clients/*/published' ':!clients/*/build'`.
Then: `packages/eggs/` does not exist, and each file it lists is one of two kinds. Kind 1 holds the word only in plain prose that is not the feature, such as "goose egg". Kind 2 is a test file whose each egg line proves the removal: it asserts that an eggs path, command, flag, or package is absent, answers 404, or fails the check.
Evidence: the command, its output, and for each listed file the lines that match, with its kind.

AT-18: The glossary has no egg terms and keeps Commissioner
App: both
Stories: 17, 18
Given: `GLOSSARY.md` on the spec branch.
When: the reader searches it for the word "egg" and for the term **Commissioner**.
Then: the word "egg" is absent, and **Commissioner** has a definition that does not name eggs.
Evidence: `grep -in egg GLOSSARY.md` with its output, and the full entry of **Commissioner**.

AT-19: No open egg ticket is left
App: both
Stories: 27
Given: the spec branch at its last commit.
When: the reader lists the tickets under `.scratch/` whose path or title names eggs, with their `Status:` lines.
Then: each one is `done` or `wontfix`, and `docs/agents/state.md` has no row for an egg feature.
Evidence: the command, its output, and the rows of `docs/agents/state.md`.

AT-20: The PR body gives the manual steps on Fly
App: api
Stories: 13, 14
Given: the PR of the spec branch.
When: the reader reads the PR body.
Then: the body gives the exact command to delete `/data/eggs` on the volume, the exact `fly secrets unset` command for each commissioner key, and one check command for each step.
Evidence: the text of the section of the PR body.

AT-21: The ADRs do not change
App: both
Stories: 28
Given: the spec branch at its last commit.
When: the reader runs `git diff --stat main...eggs-removal -- docs/adr`.
Then: the output is empty.
Evidence: the command and its output.

AT-22: The old egg folders of the tracker stay
App: both
Stories: 26
Given: the spec branch at its last commit.
When: the reader runs `git diff --name-only --diff-filter=D main...eggs-removal -- .scratch`.
Then: the output is empty.
Evidence: the command and its output.

AT-23: The published data of past weeks does not change
App: both
Stories: none
Given: the spec branch at its last commit.
When: the reader runs `git diff --stat main...eggs-removal -- 'clients/*/published' 'clients/*/data'`.
Then: the output is empty.
Evidence: the command and its output.

AT-24: Nothing on Fly changes before the merge
App: api
Stories: none
Given: the spec branch before the merge.
When: the reader lists the releases of the Fly app of the API with `fly releases`.
Then: no release comes from the spec branch, and the secrets list still holds the commissioner keys.
Evidence: the output of `fly releases` and `fly secrets list`, with the values hidden.

## Trace

Story 1: AT-1
Story 2: AT-2
Story 3: AT-4
Story 4: AT-3
Story 5: AT-6
Story 6: AT-7
Story 7: AT-8
Story 8: AT-5
Story 9: AT-10
Story 10: AT-9
Story 11: AT-12
Story 12: AT-11
Story 13: AT-20
Story 14: AT-20
Story 15: AT-14
Story 16: AT-13
Story 17: AT-18
Story 18: AT-18
Story 19: AT-6, AT-7, AT-17
Story 20: AT-6, AT-7
Story 21: AT-17
Story 22: AT-16
Story 23: AT-17
Story 24: AT-15
Story 25: AT-16
Story 26: AT-22
Story 27: AT-19
Story 28: AT-21
Story 29: AT-17
Story 30: AT-17
Out of scope "the deletion of the data and the secrets on Fly": AT-24
Out of scope "the egg file ~/cpc-eggs/": no test. Reason: it is outside the repo, and no code of the spec touches it.
Out of scope "a change to ADR 0036 or any other ADR": AT-21
Out of scope "the deletion of the old egg folders under .scratch/": AT-22
Out of scope "a change to the published data of past weeks": AT-23
Out of scope "a new feature in the space of the egg banner": AT-1

## Revisions

- 2026-12-05: AT-17 allows a test file whose egg lines only prove the removal. The PRD Testing Decisions ask for such tests at each seam. Brian approved.
- 2026-12-05: AT-1 compares the place of the first block with `main`, because the front door centers its block by design. AT-6 runs on `norcal`, because the `cpc` trade deadline has passed. Brian approved both.
