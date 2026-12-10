# Eggs removal: evidence

Spec: `.scratch/eggs-removal/PRD.md`. Acceptance tests: `.scratch/eggs-removal/ACCEPTANCE.md`.
Built from: `0cbbb476`, on 2026-12-06. The agent gives no Test verdict. The Judge gives one for each test in `VERDICTS.md`.
Round time: 4 min for 6 site tests, then 3 min for AT-1 and AT-6 again after their revision.
Smoke run: `Smoke run: 8 flows, 8 passed, 0 failed`. Folder: `evidence/smoke/`.

## AT-1: The home page shows no egg banner

App: site
Then: the page shows no egg banner and no text with the word "egg", and its first block sits at the same place as on `main` in the same state.
Files: `evidence/AT-1/steps.json`, `evidence/AT-1/home-375-light.png`, `evidence/AT-1/home-375-dark.png`, `evidence/AT-1/home-768-light.png`, `evidence/AT-1/home-768-dark.png`, `evidence/AT-1/home-1280-light.png`, `evidence/AT-1/home-1280-dark.png`, `evidence/AT-1/first-visit-375-light.png`, `evidence/AT-1/first-visit-375-dark.png`, `evidence/AT-1/first-visit-768-light.png`, `evidence/AT-1/first-visit-768-dark.png`, `evidence/AT-1/first-visit-1280-light.png`, `evidence/AT-1/first-visit-1280-dark.png`, `evidence/AT-1/main-home-375-light.png`, `evidence/AT-1/main-home-375-dark.png`, `evidence/AT-1/main-home-768-light.png`, `evidence/AT-1/main-home-768-dark.png`, `evidence/AT-1/main-home-1280-light.png`, `evidence/AT-1/main-home-1280-dark.png`, `evidence/AT-1/main-first-visit-375-light.png`, `evidence/AT-1/main-first-visit-375-dark.png`, `evidence/AT-1/main-first-visit-768-light.png`, `evidence/AT-1/main-first-visit-768-dark.png`, `evidence/AT-1/main-first-visit-1280-light.png`, `evidence/AT-1/main-first-visit-1280-dark.png`, `evidence/AT-1/main-runner.log`, `evidence/AT-1/position.cjs`, `evidence/AT-1/position.txt`
Observation: The home shots of both builds show the "Ask about Bo Girds" block with no egg banner. The greeting reads "Good evening" on the spec branch and "Late night" on `main`, because it follows the clock. `position.txt` gives the same values on the spec branch (0cbbb476) and on `main` (cb20228f) at each width and theme: the top edge of `<main>` at y=61 px, the first visible text at y=298, 286, and 284 px for 375, 768, and 1280 px, and 0 lines of page text with "egg".

## AT-2: The menu has no egg board entry

App: site
Then: the menu lists no entry that names eggs or an egg board.
Files: `evidence/AT-2/steps.json`, `evidence/AT-2/menu-375-light.png`, `evidence/AT-2/menu-375-dark.png`, `evidence/AT-2/menu-768-light.png`, `evidence/AT-2/menu-768-dark.png`, `evidence/AT-2/menu-1280-light.png`, `evidence/AT-2/menu-1280-dark.png`, `evidence/AT-2/desktop-1280.txt`, `evidence/AT-2/at2-at3-extra.cjs`
Observation: At 375 and 768 px the runner opened the menu sheet from `/` with the "Open the menu" button. It lists Home, Week 12, Past weeks, Power Rankings, The Race, Managers, and Show the tour, with no egg entry. At 1280 px `desktop-1280.txt` shows that the "Open the menu" button is not visible and that the "Site menu" pill bar lists Home, Week 12, Power Rankings, The Race, and Managers. So the 1280 shots show that pill bar, with no egg entry.

## AT-3: The old egg board path shows the normal 404 page

App: site
Then: the site shows its normal 404 page, the same page as for `/no-such-page/`.
Files: `evidence/AT-3/steps.json`, `evidence/AT-3/eggs-375-light.png`, `evidence/AT-3/eggs-375-dark.png`, `evidence/AT-3/eggs-768-light.png`, `evidence/AT-3/eggs-768-dark.png`, `evidence/AT-3/eggs-1280-light.png`, `evidence/AT-3/eggs-1280-dark.png`, `evidence/AT-3/no-such-page-375-light.png`, `evidence/AT-3/no-such-page-375-dark.png`, `evidence/AT-3/no-such-page-768-light.png`, `evidence/AT-3/no-such-page-768-dark.png`, `evidence/AT-3/no-such-page-1280-light.png`, `evidence/AT-3/no-such-page-1280-dark.png`, `evidence/AT-3/no-such-page.txt`
Observation: The runner took the `eggs-*` shots of `/eggs/`. The script `evidence/AT-2/at2-at3-extra.cjs` took the `no-such-page-*` shots, because one steps.json holds one route. Both sets show the same "Page not found" card with "404", "Go to Week 12", and "Go Home". `no-such-page.txt` shows that both paths answer 404 with 31472 bytes and the same SHA-256, and `cmp` finds them byte-identical.

## AT-4: A hold on a manager avatar shows no egg button

App: site
Then: no button "Crack the egg" shows, and the page sends no request whose path contains `/eggs/`.
Files: `evidence/AT-4/at4-hold.cjs`, `evidence/AT-4/output.txt`, `evidence/AT-4/requests.txt`, `evidence/AT-4/after-hold.png`, `evidence/AT-4/after-hold-1-team-sheet.png`
Observation: In WebKit with the iPhone 13 descriptor at 390 x 660, the script held for 2 s on two avatars: the Bo Girds row in the team sheet, and the avatar of the "Your team: Bo Girds. Change the team" button on the home page. `output.txt` gives 0 "Crack the egg" buttons after each hold, and 0 of 30 requests with `/eggs/` in the path. `after-hold.png` shows the team sheet that the second release opened, with no egg button.

## AT-5: No page of the site sends a request to an eggs path

App: site
Then: the network log of the five pages holds no request whose path contains `/eggs/`.
Files: `evidence/AT-5/at5-network.cjs`, `evidence/AT-5/output.txt`, `evidence/AT-5/network-1-home.txt`, `evidence/AT-5/network-2-week-12.txt`, `evidence/AT-5/network-3-manager-lil-fridge.txt`, `evidence/AT-5/network-4-trade-analyzer.txt`, `evidence/AT-5/network-5-front-door.txt`
Observation: In Chromium at 1280 x 800, with a local API, the five pages sent these request totals, with 0 requests to `/eggs/` on each: `/` 30, `/2026/week-12/` 34, `/2026/managers/3/` 36, `/analyze/` 15, and `/` as the front door 31. On the front door visit the script picked a team and asked "who has the best roster" with the passphrase "localtest", and the answer came back.

## AT-6: The trade analyzer gives a result as before

App: site
Then: the flow passes, and the result card shows a Lean for the trade.
Files: `evidence/AT-6/smoke-run.log`, `evidence/AT-6/smoke/smoke.log`, `evidence/AT-6/smoke/api.log`, `evidence/AT-6/smoke/analyzer/390-light.png`, `evidence/AT-6/steps.json`, `evidence/AT-6/result-375-light.png`, `evidence/AT-6/result-375-dark.png`, `evidence/AT-6/result-768-light.png`, `evidence/AT-6/result-768-dark.png`, `evidence/AT-6/result-1280-light.png`, `evidence/AT-6/result-1280-dark.png`
Observation: The smoke run with `--client norcal` logs "build norcal: Trades open", "PASS Analyzer 390x660 webkit in 36.3 s", and "Smoke run: 1 flow, 1 passed, 0 failed", and its shot shows a result card with the Lean "Pass". The six runner shots of a norcal trade, puurdygood gets Ladd McConkey and VarsityBlue2 gets DJ Moore, show the result card "The read for puurdygood" with "Lean no" marked on the Lean scale.

## AT-7: The manager pages work as before

App: site
Then: the flow passes, and the page shows the roster rows of the manager.
Files: `evidence/smoke/smoke.log`, `evidence/smoke/manager-page/390-light.png`, `evidence/smoke/manager-page/810-light.png`, `evidence/smoke/manager-page/1080-light.png`, `evidence/smoke/manager-page/1280-light.png`, `evidence/AT-7/steps.json`, `evidence/AT-7/manager-375-light.png`, `evidence/AT-7/manager-375-dark.png`, `evidence/AT-7/manager-768-light.png`, `evidence/AT-7/manager-768-dark.png`, `evidence/AT-7/manager-1280-light.png`, `evidence/AT-7/manager-1280-dark.png`
Observation: `smoke.log` shows "PASS Manager page" at 390x660, 810x980, 1080x740, and 1280x800. The shots of `/2026/managers/3/` show the Lil Fridge page with the hero, Season So Far, and a Roster section with rank cards for QB 5th, RB 10th, WR 1st, and TE 6th and three grade rows. Below it come Best Adds, Top Performers with player rows, and Moves.

## AT-8: The front door and its tour work as before

App: site
Then: the flow passes, and the tour steps show from first to last.
Files: `evidence/smoke/smoke.log`, `evidence/smoke/front-door/390-light.png`, `evidence/AT-8/steps.json`, `evidence/AT-8/stop-1-375-light.png`, `evidence/AT-8/stop-1-375-dark.png`, `evidence/AT-8/stop-1-768-light.png`, `evidence/AT-8/stop-1-768-dark.png`, `evidence/AT-8/stop-1-1280-light.png`, `evidence/AT-8/stop-1-1280-dark.png`, `evidence/AT-8/stop-2-375-light.png`, `evidence/AT-8/stop-2-375-dark.png`, `evidence/AT-8/stop-2-768-light.png`, `evidence/AT-8/stop-2-768-dark.png`, `evidence/AT-8/stop-2-1280-light.png`, `evidence/AT-8/stop-2-1280-dark.png`, `evidence/AT-8/stop-3-375-light.png`, `evidence/AT-8/stop-3-375-dark.png`, `evidence/AT-8/stop-3-768-light.png`, `evidence/AT-8/stop-3-768-dark.png`, `evidence/AT-8/stop-3-1280-light.png`, `evidence/AT-8/stop-3-1280-dark.png`, `evidence/AT-8/stop-4-375-light.png`, `evidence/AT-8/stop-4-375-dark.png`, `evidence/AT-8/stop-4-768-light.png`, `evidence/AT-8/stop-4-768-dark.png`, `evidence/AT-8/stop-4-1280-light.png`, `evidence/AT-8/stop-4-1280-dark.png`
Observation: `smoke.log` shows "PASS Front door 390x660 webkit in 16.8 s". That flow skips the Tour at Stop 1, so the runner took the stop shots with taps on Next. At each width and theme the shots show "Suggestions 1 OF 4", "Ask 2 OF 4", "Your team 3 OF 4", and "Menu 4 OF 4" with a Done button. Stop 4 points at the menu button at 375 and 768 px and at the pill bar at 1280 px.

## AT-9: The pipeline lists no egg command

App: pipeline
Then: the list of commands holds no `egg-draft` and no `egg-drop`.
Files: `evidence/AT-9/output.txt`
Observation: The `cornerstone --help` output lists 19 commands, from `build` to `evidence-flags-eval`. None is `egg-draft` or `egg-drop`.

## AT-10: The publish takes no egg file and runs no egg drop

App: pipeline
Then: the help shows no `--eggs-file`, and the test shows that the last step of the publish is the step before the old egg drop.
Files: `evidence/AT-10/output.txt`
Observation: `publish --help` lists only `--client`, `--week`, and `--season`, with no `--eggs-file`. `test_the_last_step_of_the_publish_is_the_publish_itself` ran with `pytest -v`, and the output shows "1 passed". The test source in the same file runs `cli.main` on `publish` with `run_publish` set to print "PUBLISHED week 8", and asserts that this is the last line of the output, so no step prints after the publish.

## AT-11: The API answers 404 on an old eggs path

App: api
Then: each call answers 404.
Files: `evidence/AT-11/output.txt`
Observation: `GET /clients/cpc/eggs/board` and `POST /clients/cpc/eggs/check` on the local API each return `HTTP/1.1 404 Not Found` with the body `{"detail":"Not Found"}`.

## AT-12: The API starts with no commissioner key

App: api
Then: the API starts, and the call answers 200.
Files: `evidence/AT-12/output.txt`
Observation: `env | grep CORNERSTONE_` prints nothing (grep exit 1). The start log shows "Application startup complete" with uvicorn on 127.0.0.1:8123, and `GET /health` returns `HTTP/1.1 200 OK` with `{"status":"ok"}`. The signed query values of one GitHub URL in the log are replaced with REDACTED.

## AT-13: The client cpc passes the client check with its other packages

App: pipeline
Then: the check passes, and the packages of `cpc` are `week`, `rankings`, `managers`, `analyzer`, `midseason`, and `sim`.
Files: `evidence/AT-13/output.txt`
Observation: `check-client clients/cpc` prints "clients/cpc/client.toml passes the check." The `packages` line of `clients/cpc/client.toml` is `["week", "rankings", "managers", "analyzer", "midseason", "sim"]`.

## AT-14: A client config with the eggs package fails the client check

App: pipeline
Then: the check fails, and its message names `eggs` as a package it does not accept.
Files: `evidence/AT-14/output.txt`
Observation: On the temp copy with `"eggs"` added, `check-client` exits 2 and prints "packages.6: 'eggs' is not a value it accepts. Input should be 'week', 'rankings', 'managers', 'waiver', 'analyzer', 'sim' or 'midseason'". The output shows `[exit 2]` twice, because the wrapper echoed it too.

## AT-15: A fresh install has no eggs member

App: both
Then: both commands pass, and neither `uv.lock` nor `pnpm-lock.yaml` names `cpc-eggs` or `@cpc/eggs`.
Files: `evidence/AT-15/output.txt`
Observation: The new worktree at a6f7e197 has no `.venv` and no `node_modules` before the run. `uv sync --all-packages` installs 55 packages and ends with exit 0, and `pnpm install --frozen-lockfile` ends with exit 0. `git grep -n -e cpc-eggs -e @cpc/eggs -- uv.lock pnpm-lock.yaml` prints nothing (exit 1).

## AT-16: The full check passes

App: both
Then: `Check` passes, and the Playwright projects of the run hold no project named `eggs`.
Files: `evidence/AT-16/output.txt`
Observation: The run https://github.com/bkwon94/4thandgoal/actions/runs/47595463234 of `Check` on a6f7e197 ended with conclusion success, with each of its 15 jobs a success, 7 of them site browser shards. The projects in `apps/site/playwright.config.ts` are rules, floor, floor-timing, grade-bar, trades-closed, evidence, smoke, and open-card, with no `eggs`. The one later commit changes only two markdown files and one markdown fixture, and the PR runs `Check` again.

## AT-17: The tracked code names no egg feature

App: both
Then: `packages/eggs/` does not exist, and each file it lists is one of two kinds. Kind 1 holds the word only in plain prose that is not the feature, such as "goose egg". Kind 2 is a test file whose each egg line proves the removal: it asserts that an eggs path, command, flag, or package is absent, answers 404, or fails the check.
Files: `evidence/AT-17/output.txt`, `evidence/AT-17/kinds.md`, `evidence/AT-17/matches.md`, `evidence/AT-17/kind2-lines.md`
Observation: `packages/eggs` is absent, and the command lists 133 files. `kinds.md` marks 5 test files Kind 2: `apps/api/tests/test_api.py`, `apps/pipeline/tests/test_cli.py`, `apps/pipeline/tests/test_client.py`, `apps/site/e2e/floor.spec.ts`, and `apps/site/e2e/menu-sheet.spec.ts`. `kind2-lines.md` shows each egg line of these 5 files: each sits in a test that asserts an eggs path answers 404, an egg command or `--eggs-file` exits 2, `eggs` fails the client check, or the page has no egg banner, egg link, or egg menu entry, or in the comment of such a test. It marks the other 128 files Kind 1: 106 hold the letters only in player names such as Reggie, Leggett, Gregg, and Beggs, 14 hold "goose egg", 7 are binary images, and 1 is `pnpm-lock.yaml` with the letters inside hashes.

## AT-18: The glossary has no egg terms and keeps Commissioner

App: both
Then: the word "egg" is absent, and **Commissioner** has a definition that does not name eggs.
Files: `evidence/AT-18/output.txt`
Observation: `grep -in egg GLOSSARY.md` prints nothing (exit 1). The **Commissioner** entry reads "The person who runs the league of a client. Site copy says 'the commissioner' and never names the person."

## AT-19: No open egg ticket is left

App: both
Then: each one is `done` or `wontfix`, and `docs/agents/state.md` has no row for an egg feature.
Files: `evidence/AT-19/output.txt`
Observation: The list holds 25 tickets whose path or first heading names egg, across `design-checks-speed`, `easter-eggs`, `egg-polish`, and `eggs-removal`, and each has `**Status:** done`. `docs/agents/state.md` has no line with "egg", and its table lists `manager-pages`, `modular`, `site-pages`, `tone`, and `week-8-fixes`.

## AT-20: The PR body gives the manual steps on Fly

App: api
Then: the body gives the exact command to delete `/data/eggs` on the volume, the exact `fly secrets unset` command for each commissioner key, and one check command for each step.
Files: `evidence/AT-20/pr-section.md`, `evidence/AT-20/output.txt`
Observation: `pr-section.md` is the text that the PR body holds as its section "The manual steps on Fly". It gives `fly ssh console -a cpcfantasy-api -C "rm -rf /data/eggs"` with a check, `fly secrets unset CORNERSTONE_COMMISSIONER_KEY_CPC -a cpcfantasy-api` with the check `fly secrets list -a cpcfantasy-api | grep COMMISSIONER`, and a Step 3 check that `/health` answers 200 and `/clients/cpc/eggs/board` answers 404. `cpc` is the only client with the eggs package on `main`, so one key covers it.

## AT-21: The ADRs do not change

App: both
Then: the output is empty.
Files: `evidence/AT-21/output.txt`
Observation: `git diff --stat main...eggs-removal -- docs/adr` prints nothing (exit 0).

## AT-22: The old egg folders of the tracker stay

App: both
Then: the output is empty.
Files: `evidence/AT-22/output.txt`
Observation: `git diff --name-only --diff-filter=D main...eggs-removal -- .scratch` prints nothing (exit 0).

## AT-23: The published data of past weeks does not change

App: both
Then: the output is empty.
Files: `evidence/AT-23/output.txt`
Observation: `git diff --stat main...eggs-removal -- 'clients/*/published' 'clients/*/data'` prints nothing (exit 0).

## AT-24: Nothing on Fly changes before the merge

App: api
Then: no release comes from the spec branch, and the secrets list still holds the commissioner keys.
Files: `evidence/AT-24/output.txt`
Observation: `fly releases` lists v75 down to v51, and the newest, v75, is dated Dec 1 2026 19:05, before the first spec commit on Dec 5 2026 14:31. `fly secrets list` shows `CORNERSTONE_COMMISSIONER_KEY_CPC` with status Deployed. The digest column and the user column are removed, because the repo is public.
