# Multi season

Status: in-progress
Outcome: The site, the pipeline, and the API keep each part of their data and their settings under its season, so that the 2027 season starts with one new table in `client.toml` and the 2026 season stays whole.

## What changes

The season folders already work: `clients/<slug>/data/<season>/`, `build/<season>/`, and `published/<season>/`. The week, midseason, and sim routes already hold the season.
This plan fixes each part that is not ready for a second season. An audit and two prototypes found the parts. "Proven before this plan" lists them.

The plan sets one rule, the **current season**: the newest season of `client.toml` that has a published week. A client with no published week uses its newest season table.
So a new table `[seasons.2027]` changes nothing. The first publish of a 2027 week moves the site and the API to 2027.

The tests need a second season now, not in September 2027. PR-1 adds three season states of a temp copy of cpc. No state changes a file under `clients/`.

| State | What the temp root holds | It stands in for |
| --- | --- | --- |
| `table-only` | `[seasons.2027]` and an empty `published/2027/` | the weeks before the first 2027 publish |
| `two-seasons` | `[seasons.2027]`, with weeks 06 and 07 of 2026 copied as 2027 | the 2027 season in progress |
| `past-season` | each 2026 folder and season value named 2025 | the months after Sleeper moves to the next season |

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The season states of the verify CLI | none | Brian reads it before the merge: it sets how each later PR gets its evidence |
| PR-2 | One current season rule | PR-1 | Brian reads it before the merge: the rule and its ADR set how each later PR picks a season |
| PR-3 | The Lock sits in its season table | PR-2 | none: the 2026 behavior stays the same |
| PR-4 | No command and no workflow names a season year | PR-2 | none: commands and a check only |
| PR-5 | A fetch refuses a season that Sleeper has left | none | none: a guard with one error line |
| PR-6 | The chart cache holds the season | none | none: a path change with a move of the saved files |
| PR-7 | Each season keeps its managers pages and its rankings page | PR-2 | none: new pages with the layout of the pages of today |
| PR-12 | Each season page has the URL `/<season>/<feature>/` | PR-7 | Brian reads it before the merge: it moves two public URLs |
| PR-8 | The week lists show one season, with a season page | PR-12 | Brian reads it before the merge: it changes the menu and adds a page |
| PR-9 | Each stored value of the browser holds its season | PR-2 | none: no visible change in 2026 |
| PR-10 | Each API request holds the season | PR-2 | none: no visible change in 2026 |
| PR-11 | The API answers from saved data after Sleeper leaves the season | PR-10 | none: no visible change in 2026 |

PR-5 and PR-6 branch from `main`. PR-2 stacks on PR-1. PR-3, PR-4, PR-7, PR-9, and PR-10 each stack on PR-2. PR-12 stacks on PR-7, PR-8 stacks on PR-12, and PR-11 stacks on PR-10.

I chose defaults 2 to 5. Brian can reverse each one at the go.

1. Each page of a season has the URL `/<season>/<feature>/`. Brian chose this on 2026-12-12. PR-12 moves the midseason report and The Race, with a 301 from each old URL. `/`, `/rankings/`, and `/analyze/` have no season and show the current season.
2. A past season stays on the site, with each of its pages.
3. The site shows the last season until the first week of the next season publishes. It has no preseason page.
4. A season with no `lock` has Trades open.
5. The API serves the current season only. It refuses a request for another season.

Not in this plan:

- The tests that name 2026 stay. They pin saved weeks of 2026, and those weeks stay.
- The Announcement id `the-race-2026` stays. That Announcement stopped on 2026-11-26.
- `[values.league].chart`, the playbook text, and `WEEK_MAX = 18` stay at client level. No season needs another value yet.
- No part links a manager of 2026 to a manager of 2027.

## Proven before this plan

Each run used `main` at `dbece6b2` and a temp copy of cpc. No run changed a file under `clients/`.

1. A cold site build of cpc takes 14.5 s and makes 29 HTML pages. Run: `CLIENT=cpc CLIENT_ROOT=<root> BUILD_NOW=2026-11-21T09:55:00-05:00 pnpm build` in `apps/site`.
2. An empty `published/2027/` removes the managers pages and keeps their links. Run: the build made 16 pages, `out/2026/managers` did not exist, and 16 links to `/2026/managers/` stayed. The cause is `latestSeasonDir` of `apps/site/scripts/client-build.mjs`.
3. A table `[seasons.2027]` with no 2027 week moves the config to 2027. Run: `client-values.ts` held `"season": 2027`, and the analyzer target in `out/analyze/index.html` held `"season":2027`. The pages still showed 2026.
4. With two seasons, the weeks mix. Run: weeks 06 and 07 copied as 2027. The menu list held `/2027/week-07/`, `/2027/week-06/`, then `/2026/week-13/` to `/2026/week-06/`. The chip label has no season, so "WK 07" and "WK 06" each show two times.
5. With two seasons, the 2026 managers pages stop. Run: `out/2027/managers` existed and `out/2026/managers` did not. `out/rankings` held the 2027 file only.
6. `bin/verify launch` takes a temp root through the env `CLIENT_ROOT`. Run: `CLIENT_ROOT=<root> VERIFY_HOME=<folder> bin/verify launch --client cpc` gave `ok: cpc is live in 4.8 s`. Its local API still read the repo `clients/`, through `CORNERSTONE_REPO`.
7. `BUILD_NOW` pins only the clock of the Lock. Only `buildNow()` of `client-build.mjs` reads it. It picks no season.
8. `load_client` with no season takes `max(seasons)`. Run: with `[seasons.2027]`, `latest_season` printed 2027, and the load fetched the league file from Sleeper.
9. The chart cache path holds no season. Run: `chart_read(nfl, "1QB0.5PPR4pt", 1)` gave `data/nfl/cache/charts/1QB0.5PPR4pt/week-01.json` for 2026 and for 2027. The main checkout holds 14 chart files. Git ignores them, and the Docker image holds none.
10. The 2026 Lock closes Trades in each later season. Run: at the clock 2027-09-15, `client_closed` gave `True`, and `POST /clients/cpc/analyze` gave 410.
11. The API fails after Sleeper moves to the next season. Run: with Sleeper at 2027 and only `[seasons.2026]`, `GET /clients/cpc/teams?season=2026` and `POST /clients/cpc/ask` gave 422 "The season 2026 is not in progress.". `GET /health` gave 200.
12. A fetch of an old season saves the state of now. Run: `fetch_week(<league id>, 2026, 9, <folder>)` with Sleeper at 2027 wrote `"season": "2027"` into `state.json` of the 2026 week folder.
13. `apps/pipeline/Makefile` names the year. Run: `make -n -C apps/pipeline facts CLIENT=cpc WEEK=13` printed `cornerstone facts --client cpc --season 2026 --week 13`. With no `--season`, the CLI takes the season of Sleeper.
14. These requests hold no season: `/ask`, `/ask/free`, `/personal`, `/personal/current`, `/suggestions`, `/next-matchup`, `/sim/what-if`, and `/deadline/trades`. The API cache keys already hold the season.
15. These browser keys hold no season: `cpc.thread`, `cpc.opened-topics`, `cpc.your-team`, and `cpc.waiver-team`.

## PR-1: The season states of the verify CLI

- [ ] Depends on: none
- [ ] Files: `bin/verify` and `scripts/verify/`; `apps/site/scripts/midseason-fixture.mjs` only to share its temp root function; `.claude/plugin/skills/verify/SKILL.md`; `.github/workflows/check.yml`.
- [ ] Change: `bin/verify season-root --state <state>` makes the temp root of one state and prints its path. `bin/verify launch --season-state <state>` makes the root, then launches the site and the local API on it. The states are those of the table in "What changes". The copy holds `published/`, `data/`, and `data/nfl`, with each season value changed.
- [ ] Result: A builder shows a page or an API answer of a second season with one command. No file under `clients/` changes.
- [ ] Unit: A test makes each state in a temp folder and reads its season folders, its `client.toml` tables, and the `season` of each copied JSON file. The full check builds the site on each state.
- [ ] Live:

AT-1: The state two-seasons serves a 2027 week and a 2026 week of cpc
Flow: Week report
When: run `bin/verify launch --client cpc --season-state two-seasons`. Run `bin/verify browser open /2027/week-07/ --size phone`, take a screenshot, then open `/2026/week-13/` and take a screenshot.
Then: the first page shows the title "Week 7". The second page shows the title "Week 13". `git status --short clients/` prints nothing.

AT-2: The state past-season serves cpc under 2025, and its API reads the temp root
Flow: none: the test reads the site server and the local API with curl.
When: run `bin/verify launch --client cpc --season-state past-season`. With `bin/verify run`, request `/2025/week-13/` and `/2026/week-13/` of the site, and `/health` of the local API. Print the env `CORNERSTONE_REPO` of the API process.
Then: `/2025/week-13/` gives 200, `/2026/week-13/` gives 404, and `/health` gives 200. `CORNERSTONE_REPO` is the temp root, not the repo.

- [ ] Perf: Metric: the wall time of `bin/verify launch --client cpc` with no state. Probe: the "live in" line of its output. Baseline on `main`: 4.8 s with a warm cache. It fails above 10 s.

## PR-2: One current season rule

- [ ] Depends on: PR-1
- [ ] Files: `packages/league/python/src/league/client.py`; each caller of `latest_season` in `apps/api/src/cornerstone_api/` and `apps/pipeline/src/`; `apps/site/scripts/client-build.mjs`; `apps/site/src/lib/data/rankings-data.ts` and each caller of `latestSeason`; a new ADR in `docs/adr/`; `GLOSSARY.md`.
- [ ] Change: `Client` gets `current_season`: the newest season of `client.toml` that has a published week, else the newest season table. It replaces `latest_season`. The client build writes the same season into `client-values.ts`, and each site loader reads that value. `latestSeasonDir` and `latestSeason` go away.
- [ ] Result: A new season table, or an empty season folder, changes no page and no API answer. The first published week of a season moves each part at one time.
- [ ] Unit: A Python test and a site test give the current season of each state: 2026 for `table-only`, 2027 for `two-seasons`, 2025 for `past-season`.
- [ ] Live:

AT-3: With the state table-only, the Managers link of the menu of cpc opens
Flow: Managers
When: run `bin/verify launch --client cpc --season-state table-only`. Run `bin/verify browser open / --size phone`, open the menu, and tap "Managers".
Then: the URL is `/2026/managers/`, and the page lists 12 teams. On `main` this tap gives the 404 page.

AT-4: The analyzer target follows the current season in each state
Flow: none: the test reads the built HTML with curl.
When: for each of `table-only` and `two-seasons`, launch cpc with that state and `BUILD_NOW=2026-11-21T09:55:00-05:00`, and run `curl -s <site>/analyze/ | tr -d '\\' | grep -o '"season":[0-9]*' | sort -u` through `bin/verify run`.
Then: `table-only` prints `"season":2026`. `two-seasons` prints `"season":2027`. On `main`, `table-only` prints `"season":2027`.

AT-5: With the state table-only, the local API of cpc answers for 2026
Flow: none: the test reads the local API with curl.
When: with the instance of `table-only`, request `GET /clients/cpc/teams?season=2026` of the local API through `bin/verify run`.
Then: the status is 200, and the body holds 12 teams.

- [ ] Perf: n/a: the rule reads one folder list per build and per API start.

## PR-3: The Lock sits in its season table

- [ ] Depends on: PR-2
- [ ] Files: `clients/cpc/client.toml`; `clients/norcal/client.toml`; `packages/league/python/src/league/client.py`; `apps/api/src/cornerstone_api/trades_closed.py`; `apps/site/scripts/client-build.mjs`; the Lock reader of the sleeper package; the client schema; `GLOSSARY.md`.
- [ ] Change: `lock` and `deadline_week` move from `[values.analyzer]` to `[seasons.<season>]`. Each reader takes the Lock of the current season. A season with no `lock` has Trades open. A `lock` under `[values.analyzer]` fails the load with a line that names the season table.
- [ ] Result: The 2026 Lock closes Trades for 2026 only. The 2027 season opens Trades with no edit of the 2026 values.
- [ ] Unit: A test reads the Lock of each season of a client with two tables. A test of `client_closed` gives open for a current season with no `lock`, at a clock after the 2026 Lock.
- [ ] Live:

AT-6: With the state two-seasons, the analyzer page of cpc is open
Flow: Analyzer
When: run `bin/verify launch --client cpc --season-state two-seasons` with no `BUILD_NOW`. Run `bin/verify browser open /analyze/ --size phone`, enter the passphrase if the sheet asks, and take a snapshot.
Then: the page shows the button "Grade the Trade". It does not show "Trades open again next season". On `main`, the same root shows "Trades open again next season".

AT-7: The real cpc keeps Trades closed
Flow: none: the test reads the local API with curl.
When: run `bin/verify launch --client cpc`. Through `bin/verify run`, send `POST /clients/cpc/analyze` to the local API with a two-team trade body.
Then: the status is 410, and the body holds "The trade deadline has passed. Trades open again next season.".

- [ ] Perf: n/a: the change moves two config values.

## PR-4: No command and no workflow names a season year

- [ ] Depends on: PR-2
- [ ] Files: `apps/pipeline/Makefile`; `.github/workflows/refresh.yml`; the refresh route in `apps/api/src/cornerstone_api/app.py`; `.claude/plugin/skills/verify/features/*.md` and its `README.md`; `apps/site/src/app/_routes/midseason/temp-public.ts`; a new `scripts/season_year_rule.py` with its test; `AGENTS.md`; a new `docs/agents/new-season.md`.
- [ ] Change: The Makefile passes `--season` only when `SEASON` is set. The refresh route with no `season` refreshes the current season, and `refresh.yml` sends none. Each smoke recipe opens the routes of the current season. `scripts/season_year_rule.py` fails on a season year in a Makefile, a workflow, or a recipe, and `AGENTS.md` gets its row. `docs/agents/new-season.md` lists the steps of a new season.
- [ ] Result: A new season needs no edit of a command, a workflow, or a recipe.
- [ ] Unit: The test of the rule gives one offense for `SEASON ?= 2027`, for `--season 2026` in a Makefile, for a workflow default of `'2026'`, and for `/2026/` in a recipe. It gives none for a date such as `BUILD_NOW=2026-11-21`.
- [ ] Live:

AT-8: The Makefile of the pipeline names no season by default
Flow: none: the test reads the dry run of a make target.
When: through `bin/verify run`, run `make -n -C apps/pipeline facts CLIENT=cpc WEEK=13`, then the same command with `SEASON=2026`.
Then: the first output holds `cornerstone facts --client cpc --week 13` and no `--season`. The second holds `--season 2026`.

AT-9: The rule passes on the tree and fails on a planted year
Flow: none: the test runs a script.
When: run `python3 scripts/season_year_rule.py`. Then add the line `SEASON ?= 2027` to `apps/pipeline/Makefile`, stage it, run the script again, and restore the file.
Then: the first run prints nothing and exits 0. The second run exits 1 and names `apps/pipeline/Makefile` and the line. `rg CORNERSTONE_SEASON .github` prints nothing.

AT-10: The smoke run of Managers follows the current season
Flow: Managers
When: run `bin/verify launch --client cpc --season-state two-seasons`, then `bin/verify smoke Managers` on that instance.
Then: `smoke.log` holds an `ok:` line for `/2027/managers/`, no `fail:` line, and no `/2026/managers/`.

- [ ] Perf: n/a: the rule reads fewer than 30 files.

## PR-5: A fetch refuses a season that Sleeper has left

- [ ] Depends on: none
- [ ] Files: `fetch_week` of the sleeper package and its test; `apps/pipeline/src/cornerstone/pipeline.py` only if its caller needs the error line.
- [ ] Change: `fetch_week` reads the state of Sleeper first. When the season of the state is not the season of the call, it raises an error and writes no file.
- [ ] Result: No command can write the rosters and the state of the next season into a week folder of a past season.
- [ ] Unit: A test calls `fetch_week` for 2026 with a Sleeper state of 2027. It gets the error, and the raw folder stays empty.
- [ ] Live:

AT-11: A fetch of cpc for 2025 writes no file
Flow: none: the test calls the fetch against the real Sleeper.
When: through `bin/verify run`, call `fetch_week("1386167364424318976", 2025, 9, <an empty temp folder>)` with `uv run --exact --package cornerstone python -c`, then list the temp folder.
Then: the output holds "Sleeper is in season 2026, not 2025", and the folder is empty. On `main` the folder holds `state.json` with `"season": "2026"`.

- [ ] Perf: n/a: the fetch already reads the state one time.

## PR-6: The chart cache holds the season

- [ ] Depends on: none
- [ ] Files: `packages/league/python/src/league/paths.py`; `chart.py` and `cli.py` of `apps/pipeline/src/cornerstone/`; each API caller of the chart paths; a new `scripts/chart_cache_move.py` with its test; `apps/api/deploy/entrypoint.sh`.
- [ ] Change: A chart file sits at `data/nfl/cache/charts/<chart>/<season>/week-NN.json` and `.png`. `charts_dir`, `chart_image`, `chart_read`, and each reader of a week before take the season. `scripts/chart_cache_move.py <season>` moves each old file into the folder of that season. The entrypoint runs the move one time on the Fly volume.
- [ ] Result: Week N of 2027 never reads the chart of week N of 2026.
- [ ] Unit: A test gives two paths for one week of two seasons. A test of a reader of the week before stays in its season. A test of the move takes a folder with old files and gives each file under the season folder.
- [ ] Live:

AT-12: One week of two seasons has two chart paths
Flow: none: the test prints two paths.
When: through `bin/verify run`, print `chart_read` of the chart `1QB0.5PPR4pt`, week 6, for season 2026 and for season 2027.
Then: the output holds `charts/1QB0.5PPR4pt/2026/week-06.json` and `charts/1QB0.5PPR4pt/2027/week-06.json`.

AT-13: The move puts the 14 saved chart files under 2026
Flow: none: the test runs a script on a copy.
When: copy `data/nfl/cache/charts` of the main checkout to a temp folder. Through `bin/verify run`, run `python3 scripts/chart_cache_move.py 2026 --root <temp folder>`, then list each file. Run the script a second time.
Then: the list holds 14 files, each under `<chart>/2026/`, and none beside a season folder. The second run moves nothing and exits 0.

- [ ] Perf: n/a: the path gets one more part.

## PR-7: Each season keeps its managers pages and its rankings page

- [ ] Depends on: PR-2
- [ ] Files: `apps/site/src/app/(client)/[season]/managers/`; a new `apps/site/src/app/(client)/[season]/rankings/`; `apps/site/src/app/_routes/managers/`; `apps/site/src/app/_routes/rankings/`; `apps/site/src/lib/data/manager-data.ts` and `rankings-data.ts`; `apps/site/src/lib/routes.ts`; `apps/site/scripts/client-build.mjs` and `check-export.mjs`; `.claude/plugin/skills/verify/features/` of the two features.
- [ ] Change: The managers routes build for each season that has a `managers.json`. `/<season>/rankings/` builds for each season that has a `rankings.json`. `/rankings/` stays and shows the current season. A week page links to the managers pages of its own season.
- [ ] Result: A reader of a 2026 page reaches each 2026 manager page and the 2026 rankings after 2027 starts.
- [ ] Unit: The tests of `generateStaticParams` of the three routes give each season of a root with two seasons. A test of the manager link of a 2026 week page gives a `/2026/managers/` URL.
- [ ] Live:

AT-14: With two seasons, a 2026 week page of cpc opens a 2026 manager page
Flow: Managers
When: run `bin/verify launch --client cpc --season-state two-seasons`. Run `bin/verify browser open /2026/week-13/ --size phone`, tap the first team name that is a link, then open `/2027/managers/`.
Then: the tap opens a `/2026/managers/<roster>/` page with the name of that team. `/2027/managers/` lists 12 teams. On `main`, `/2026/week-13/` holds no link to a manager page, and `/2026/managers/3/` gives 404.

AT-15: With two seasons, cpc has a rankings page for 2026
Flow: Power rankings
When: with the instance of AT-14, run `bin/verify browser open /2026/rankings/ --size desktop`, then open `/rankings/`.
Then: each page shows the Power Rankings with 12 teams. On `main`, `/2026/rankings/` gives the 404 page.

AT-16: The real cpc gains one page and loses none
Flow: none: the test counts the files of the export.
When: through `bin/verify run`, build cpc with `CLIENT=cpc BUILD_NOW=2026-11-21T09:55:00-05:00 pnpm build` in `apps/site`, then count the HTML pages of `out/` and list `out/2026/`.
Then: the count is 30, which is the 29 of `main` and `/2026/rankings/`. `out/2026/` holds `managers`, `rankings`, and `week-06` to `week-13`.

- [ ] Perf: Metric: the wall time of a cold site build of cpc. Probe: `rm -rf .next out`, then `time` of the build command of AT-16. Baseline on `main`: 14.5 s. It fails above 22 s.

## PR-12: Each season page has the URL /<season>/<feature>/

- [ ] Depends on: PR-7
- [ ] Files: new `apps/site/src/app/(client)/[season]/midseason/` and `[season]/sim/`, in place of `(client)/midseason/[season]/` and `(client)/sim/[season]/`; `apps/site/src/lib/routes.ts`; the `menu.ts` and the home parts of `_routes/midseason/` and `_routes/sim/`; the redirect list that holds the 301 of `/ask/`; `apps/site/scripts/client-build.mjs` and `check-export.mjs`; `apps/pipeline/src/cornerstone/publish.py`; `.claude/plugin/skills/verify/features/` of the two features; the tests and `playwright-timings.json` entries that name the old paths; `GLOSSARY.md`.
- [ ] Change: The midseason report moves from `/midseason/<season>/` to `/<season>/midseason/`. The Race moves from `/sim/<season>/` to `/<season>/sim/`. Each old URL answers 301 to its new URL, as `/ask/` does. `midseason_page_url` of `publish.py` gives the new URL. Each link of the site uses the new URL.
- [ ] Result: Each page of a season has the form `/<season>/<feature>/`. A link that a manager shared before still opens the page.
- [ ] Unit: A test of `routes.ts` gives the new URL of each of the two pages. A test of the redirect list holds the two old URLs. The flow tests of the two route folders pass. The test of `midseason_page_url` gives the new URL.
- [ ] Live:

AT-27: The midseason report of cpc opens at its season URL
Flow: Midseason report
When: run `bin/verify launch --client cpc`. Run `bin/verify browser open /2026/midseason/ --size phone` and take a snapshot. Then open `/`, tap the link to the midseason report, and read the URL.
Then: `/2026/midseason/` shows the same heading that `/midseason/2026/` shows on `main`. The tap opens `/2026/midseason/`.

AT-28: The Race of cpc opens at its season URL
Flow: The Race
When: with the instance of AT-27, run `bin/verify browser open / --size phone`, open the menu, tap the item of The Race, and read the URL.
Then: the URL is `/2026/sim/`, and the page shows the same heading that `/sim/2026/` shows on `main`.

AT-29: Each old URL of cpc sends the reader to the new URL
Flow: none: the test reads the response headers with curl.
When: with the instance of AT-27, through `bin/verify run`, run `curl -sI` on `/midseason/2026/` and on `/sim/2026/` of the site server. If that server holds no redirect, as for `/ask/` on `main`, read the two lines of the built redirect list in place of the headers.
Then: `/midseason/2026/` gives 301 to `/2026/midseason/`. `/sim/2026/` gives 301 to `/2026/sim/`.

AT-30: A publish of the midseason report prints the new URL
Flow: none: the test prints the value of one function.
When: through `bin/verify run`, print `midseason_page_url("cpc", 2026)` with `uv run --exact --package cornerstone python -c`.
Then: the output ends with `/2026/midseason/`.

- [ ] Perf: n/a: the page count stays the same.

## PR-8: The week lists show one season, with a season page

- [ ] Depends on: PR-12
- [ ] Files: a new `apps/site/src/app/(client)/[season]/page.tsx` with its route folder under `_routes/`; `apps/site/src/app/shell-props.ts`; `packages/design/site/shell/menu-sheet.tsx`; `apps/site/src/app/_routes/week/home.tsx` and `menu.ts`; the `menu.ts` and the home parts of `_routes/midseason/` and `_routes/sim/`; `.claude/plugin/skills/verify/pick.json` and one new feature file; `GLOSSARY.md`.
- [ ] Change: Each week list shows the weeks of one season: the season of the page, or the current season on a page with no season. A client with more than one season gets one link per past season in the menu, "2026 season". It opens the season page `/<season>/`, which lists the weeks, the rankings, the managers, the midseason report, and The Race of that season. The week control of a past season shows the season: "2026 · Week 13". Each new part uses ui-sdk through its wrapper (ADR 0037). A client with one season shows no season link.
- [ ] Result: The reader never sees two chips with one week number, and reaches each page of a past season in two taps.
- [ ] Unit: The tests of `shell-props` and of the Weekly Reports list give only the weeks of one season for a root with two seasons. A test of the season page lists each part that the season has, and no part that it lacks. The flow test of the new route folder passes.
- [ ] Live:

AT-17: With two seasons, the menu of cpc shows the 2027 weeks and one link to 2026
Flow: Front door
When: run `bin/verify launch --client cpc --season-state two-seasons`. Run `bin/verify browser open / --size phone`, open the menu, and take a snapshot and a screenshot.
Then: "Past weeks" holds the one chip "WK 06". The menu holds the link "2026 season". It holds no chip "WK 13". On `main`, "WK 06" shows two times.

AT-18: The season page of 2026 lists each part of that season
Flow: Week report
When: with the instance of AT-17, tap "2026 season" in the menu at the size `phone`, and take a snapshot.
Then: the URL is `/2026/`. The page has the heading "2026 season" and links for Week 13 down to Week 6, Power Rankings, Managers, Midseason Report, and The Race. Each link starts with `/2026/`, such as `/2026/midseason/` and `/2026/sim/`.

AT-19: A week page of a past season names its season and lists only its weeks
Flow: Week report
When: with the instance of AT-17, run `bin/verify browser open /2026/week-13/ --size tablet`, read the week control, open the menu, and take a snapshot.
Then: the week control says "2026 · Week 13". "Past weeks" holds WK 12 down to WK 06, each with a `/2026/` URL, and no `/2027/` URL.

AT-20: The real cpc shows no season link
Flow: Front door
When: run `bin/verify launch --client cpc`. Run `bin/verify browser open / --size phone`, open the menu, and take a snapshot.
Then: the menu holds no text "2026 season". "Past weeks" holds WK 12 down to WK 06. The week control says "Week 13".

- [ ] Perf: n/a: the change adds one static page per season.

## PR-9: Each stored value of the browser holds its season

- [ ] Depends on: PR-2
- [ ] Files: `thread-store.ts` and `opened-store.ts` of the front door; `packages/analyzer/site/lib/your-team.ts`; `packages/waiver/site/team-pick-store.ts`; `apps/site/src/app/front-door/front-door.tsx`; the tests of each.
- [ ] Change: The Thread, the opened Topics, the kept team, and the waiver team each store the season with the value. A read drops a value of another season. A value with no season counts as the first season of the client, so no reader of today loses a value.
- [ ] Result: A reader who opens the site in 2027 gets the team pick again, and sees no Thread of 2026 under week N of 2027.
- [ ] Unit: A test of each store keeps a value of the same season, drops a value of another season, and reads a value with no season as the first season.
- [ ] Live:

AT-21: The real cpc keeps a team that the browser stored before this change
Flow: Front door
When: run `bin/verify launch --client cpc`. Run `bin/verify browser open / --size phone`, pick the first team of the team pick on `main` to learn the old value of `cpc.your-team`, then set that old value in `localStorage` on the build of this PR and reload.
Then: the page shows the picked team, and no team pick.

AT-22: With two seasons, cpc asks for the team again
Flow: Front door
When: run `bin/verify launch --client cpc --season-state two-seasons`. Run `bin/verify browser open / --size phone`, set the old value of AT-21 in `localStorage`, and reload. Then pick the first team and read `cpc.your-team`.
Then: after the reload, the page shows the team pick. After the pick, the stored value holds `2027`.

- [ ] Perf: n/a: each store reads one more field.

## PR-10: Each API request holds the season

- [ ] Depends on: PR-2
- [ ] Files: the request models and routes of `apps/api/src/cornerstone_api/`: `ask.py`, `app.py`, `what_if.py`, `next_matchup.py`, `suggestions.py`, `trade_wire.py`; `apps/site/src/`: `ask-api.ts`, `free-answer.tsx`, and the callers of the sim, the next matchup, and the Trade Wire; the tests of each.
- [ ] Change: The site sends the season of its build in each request of proven fact 14. The API answers 422 "The season <n> is not the current season." when the season is not its current season. A request with no season gets the current season, so a page that a browser cached before the deploy still works.
- [ ] Result: A page of one season never shows an answer of another season under the same week number.
- [ ] Unit: A test of each route gives 422 for another season, and the answer of today for the current season and for no season. A site test reads the season in each request body.
- [ ] Live:

AT-23: A question on the front door of cpc sends the season
Flow: Front door
When: source `~/.secrets`, print no key, and run `bin/verify launch --client cpc`. Run `bin/verify browser open / --size phone`, pick a team, ask "Who leads the standings?", and save the request body of the ask call.
Then: the request body holds `"season":2026`. The page shows one answer that names the team in first place of the week 13 standings of cpc.

AT-24: The local API of cpc refuses a question for another season
Flow: none: the test reads the local API with curl.
When: with the instance of AT-23, through `bin/verify run`, send the request body of AT-23 to the ask route two times: one time with `"season":2025`, and one time with no `season`.
Then: the first status is 422, and the body holds "The season 2025 is not the current season.". The second status is 200.

- [ ] Perf: n/a: each route compares one number.

## PR-11: The API answers from saved data after Sleeper leaves the season

- [ ] Depends on: PR-10
- [ ] Files: `live.py` and `sources.py` of the API and their callers in `app.py`; `personal_topics.py`; `fair_warm.py`; the tests of each; `docs/agents/new-season.md`.
- [ ] Change: When the season of Sleeper is not the current season of the client, each route that reads a snapshot answers from the last saved week of the current season. The start-up refresh and the warm step do nothing. The trade routes stay closed by the Lock of that season.
- [ ] Result: The front door answers questions about the last season from February until the first week of the next season publishes.
- [ ] Unit: A test with a Sleeper state of the next season gives 200 for the teams route, the ask route, and the suggestions route. It records no fetch of a roster or a league of the next season.
- [ ] Live:

AT-25: With the state past-season, the local API of cpc lists the teams
Flow: none: the test reads the local API with curl.
When: run `bin/verify launch --client cpc --season-state past-season`. Through `bin/verify run`, request `GET /clients/cpc/teams?season=2025` of the local API.
Then: the status is 200, and the body holds 12 teams. On `main` the status is 422, with "The season 2025 is not in progress.".

AT-26: With the state past-season, the front door of cpc answers a question
Flow: Front door
When: source `~/.secrets`, print no key, and use the instance of AT-25. Run `bin/verify browser open / --size phone`, pick a team, and ask "Who has the highest scoring team this season?".
Then: the page shows one answer that names the team with the most points for in `published/2025/managers.json` of the temp root. It does not show "The question did not go through".

- [ ] Perf: n/a: the route does one fetch of the Sleeper state, as today.

## What stays unproven

1. No run saw the real move of Sleeper to 2027. The state `past-season` stands in for it. Sleeper can also change a field of its state then.
2. The 2027 weeks of the state `two-seasons` are copies of 2026 weeks, with the same league id and the same teams. No run tests a new league with new roster ids and new managers.
3. No run grades a trade in the state `two-seasons`, because Sleeper is in 2026. The tests of PR-3 read the page and the Lock only.
4. No run started the Fly entrypoint. The chart move of PR-6 runs on the volume for the first time at its deploy. Check `fly logs` for its line after that deploy.
5. The cause of the 503 of `/suggestions` in the prototype of fact 11 is not clear. The fake of the prototype was not complete. PR-11 has the unit test for it.
6. A new `data/2027/` folder of the image does not reach a Fly volume that holds the client. The API fetches the league file from Sleeper at its start. No run checked that this is enough for the first week of 2027.
7. Brian has one manual step after the merge of PR-6: run `python3 scripts/chart_cache_move.py 2026` one time in the main checkout. It moves the 14 local chart files.
8. Defaults 2 to 5 of "What changes" are my choices. No run can settle them.
9. No run checked the 301 of an old URL on the live Worker. AT-29 reads the local server or the built redirect list.

## Comments
