# ui-sdk everywhere: evidence

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests: `.scratch/ui-sdk-everywhere/ACCEPTANCE.md`.
Built from: `8600fea2`, on 2026-12-07. The agent gives no Test verdict. The Judge gives one for each test in `VERDICTS.md`.
Round time: 16 min for 12 site tests. The runner printed these totals: 54.9 s (AT-25), 379.4 s (round 2), and 479.6 s (round 3). Round 1 stopped by hand during AT-25. Its kept tests AT-4, AT-7, and AT-24 took 75.0 s. See `evidence/runner-round-*.txt`.
Smoke run: "Smoke run: 8 flows, 8 passed, 0 failed" (last line of `evidence/smoke/smoke.log`), folder `evidence/smoke/`. It ran at `e0f536a3`.

Notes on the instruments:

- Entries that name `e0f536a3` ran before fix group c. After `e0f536a3`, only `apps/site/e2e/front-door-passphrase.spec.ts` and `apps/site/e2e/front-door-tour-look.spec.ts` changed (`git diff --stat e0f536a3 8600fea2`). AT-8 runs both of them, so AT-8 ran again at `8600fea2`.
- Each browser export uses `CLIENT=cpc` and `BUILD_NOW=2026-11-21T09:55:00-05:00`, which holds 2026 week 12 as the latest week and trades open in the export. An entry names any other client.
- The pixel diff, the e2e specs, and the scripts `evidence/scripts/zz-evidence-*.spec.ts` ran in a detached worktree of the same commit. Those scripts are not in the repo. Each of them aborts each request to another host, unless its entry names the local API.
- The local evidence API is `make -C apps/api api-evidence`, with real Sleeper data and real Claude calls. No step called the production API, and nothing was deployed.

## AT-1: Each route looks the same as on main

App: site
Then: the report shows 36 shots and 0 failed shots
Files: `evidence/AT-1/output.txt`, `evidence/AT-1/report/index.html`, `evidence/AT-1/shots.txt`
Observation: Recorded at `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this test runs neither, so the product code under it is the same at `8600fea2`. One run of `make pixel-diff` serves AT-1 and AT-2; `output.txt` is the same file in both folders. The compare pass lists 36 route shots (9 routes x 4 viewports), each "passed", 0 failed (`shots.txt`). The output ends "64 passed" and "pixel diff: no shot differs", base `main` (1db5f10b), `BUILD_NOW 2026-11-21T09:55:00-05:00`. `report/index.html` is the HTML report of that pass.

## AT-2: Each open state looks the same as on main

App: site
Then: each open state has a shot at each of the 4 viewports, and the report shows 0 failed shots
Files: `evidence/AT-2/output.txt`, `evidence/AT-2/report/index.html`, `evidence/AT-2/shots.txt`
Observation: Recorded at `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this test runs neither, so the product code under it is the same at `8600fea2`. The same run as AT-1. The compare pass lists 32 open-state rows (`shots.txt`): 28 "passed" and 4 "skipped" (menu-sheet and past-weeks at 1080x740 and 1280x800), 0 failed. Each of the other 6 states (grade-popover, second-side-tab, disclosure, open-card, team-sheet, passphrase-sheet) has a passed shot at each of the 4 viewports. The menu sheet and Past weeks have passed shots at 390x660 WebKit and 810x980.

## AT-3: The pixel diff fails on a real change of the look

App: site
Then: the run fails, with at least 1 failed shot of `/2026/week-12/` or `/analyze/`
Files: `evidence/AT-3/failed-shots.txt`, `evidence/AT-3/output.txt`, `evidence/AT-3/restore.txt`, `evidence/AT-3/route-2026-week-12-1280x800-diff.png`, `evidence/AT-3/scratch-change.diff`
Observation: Recorded at `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this test runs neither, so the product code under it is the same at `8600fea2`. In a scratch copy (a detached worktree of e0f536a3), `--radius-card` changed from 20px to 18px (`scratch-change.diff`). `failed-shots.txt` lists the failed lines of `output.txt`. The run printed "18 failed, 46 passed", "pixel diff: a shot differs", exit 2. The failed shots include `route /2026/week-12/` and `route /analyze/` at each of the 4 viewports. The diff image of `/2026/week-12/` at 1280x800 marks the rounded corners of two cards near the foot of the page in red. `restore.txt` shows the value back at 20px and no diff after the run. Nothing of it is committed.

## AT-4: A part opens with no motion when the reader asks for reduced motion

App: site
Then: the popover is open, and `document.getAnimations()` returns 0 animations that run
Files: `evidence/AT-4/e2e-output.txt`, `evidence/AT-4/popover-1280-dark.png`, `evidence/AT-4/popover-1280-light.png`, `evidence/AT-4/popover-375-dark.png`, `evidence/AT-4/popover-375-light.png`, `evidence/AT-4/popover-768-dark.png`, `evidence/AT-4/popover-768-light.png`, `evidence/AT-4/script-output.txt`, `evidence/AT-4/steps.json`, `evidence/scripts/zz-evidence-4.spec.ts`, `evidence/runner-round-1.txt`
Observation: The e2e run is from `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this run uses neither. The shots are from `8600fea2`. The e2e test "opens the grade popover with no running animation under reduced motion" of `manager-scene.spec.ts`: 3 passed, `--retries=0`. At `8600fea2`, `script-output.txt` prints for 375, 768, and 1280 px: `prefers-reduced-motion: reduce` true, the popover visible, aria-expanded true, and `document.getAnimations()` `{"all":0,"running":0}`. The 6 shots (evidence runner, motion on) show the popover "How the grade reads" open over manager 7.

## AT-5: Only the planned packages change

App: site
Then: the only changes of a direct dependency are `@ui-sdk/react` and `@ui-sdk/core` at exactly `0.1.0-beta.24` with no caret, and `@base-ui/react` gone from each `package.json` and from the lock file
Files: `evidence/AT-5/output.txt`
Observation: `package.json` diff: `@base-ui/react` removed from `apps/site` and `packages/design/site`; `@ui-sdk/core` and `@ui-sdk/react` move from `0.1.0-beta.2` to `0.1.0-beta.24`, with no caret. The diff also adds `"@cpc/design": "workspace:*"` as a dependency of `packages/league/site`, and a script `pixel-diff` in `apps/site`. The lock file has 0 lines with `@base-ui`, and lists `@ui-sdk/core@0.1.0-beta.24` and `@ui-sdk/react@0.1.0-beta.24` only. Line 118 of the lock diff is the peer range `^0.1.0-beta.24` of `@ui-sdk/core` inside the entry of `@ui-sdk/react`.

## AT-6: The global stylesheet imports the ui-sdk layer

App: site
Then: it imports `@ui-sdk/core/layer.css`, and it has no bare `@layer ui-sdk;` line
Files: `evidence/AT-6/output.txt`
Observation: Line 7 of `apps/site/src/app/globals.css` is `@import "@ui-sdk/core/layer.css";`. The search for a bare `@layer ui-sdk;` line finds 0 matches (grep exit 1). The other `@layer` lines are `@layer base` and `@layer components`.

## AT-7: A swipe down closes the menu sheet

App: site
Then: the menu sheet closes, and the page under it takes the focus back
Files: `evidence/AT-7/e2e-output.txt`, `evidence/AT-7/menu-sheet-375-dark.png`, `evidence/AT-7/menu-sheet-375-light.png`, `evidence/AT-7/menu-sheet-768-dark.png`, `evidence/AT-7/menu-sheet-768-light.png`, `evidence/AT-7/steps.json`, `evidence/runner-round-1.txt`
Observation: The e2e run is from `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this run uses neither. The shots are from `8600fea2`. The e2e test "a swipe toward the band closes the menu sheet, and the menu button takes the focus back" of `menu-sheet.spec.ts` (WebKit, 390x660): 1 passed, `--retries=0`. The test drags from the grip up past the top of the view, then checks that the sheet is hidden and the menu button has the focus. The 4 shots show the open menu sheet at 375 and 768 px in light and dark. No shot at 1280 px: from 1024 px the pill bar replaces the menu sheet, so no menu button exists there (the Revisions note of AT-2 says the same).

## AT-8: The sheet e2e specs pass on beta.24

App: site
Then: each spec passes, with 0 failed tests and 0 retries
Files: `evidence/AT-8/output.txt`, `evidence/AT-8/summary.txt`
Observation: Run at `8600fea2` on the cpc export, `--retries=0`, projects `floor` and `floor-timing`: `menu-sheet.spec.ts`, `front-door-passphrase.spec.ts` (the team sheet and the Announcement), the 4 `front-door-tour*.spec.ts` files, and `deadline-banner.spec.ts`. The output ends "1 skipped, 109 passed", exit 0, with 0 failed and no retry line.

## AT-9: The lint fails a raw button and names Button

App: site
Then: the rule fails the fixture, and the error text names `Button` from the ui folder and the `pending` prop
Files: `evidence/AT-9/output.txt`
Observation: The rule test file runs 11 tests: "11 pass, 0 fail". The lint of `outside/raw-button.tsx` exits 1 with `design(no-raw-element): A raw <button> skips the wrapper of the ui folder. Use "Button" from the ui folder. "variant="plain"" keeps your own classes, and "pending" marks an async action.` at line 6. In this line each backtick of the output shows as a double quote; `output.txt` holds the exact text.

## AT-10: The lint fails a raw input and names Input

App: site
Then: the rule fails the fixture, and the error text names `Input` from the ui folder
Files: `evidence/AT-10/output.txt`
Observation: Rule test: 11 pass, 0 fail. The lint of `outside/raw-input.tsx` exits 1 with `design(no-raw-element): A raw <input> skips the wrapper of the ui folder. Use "Input" from the ui folder. A choice uses "RadioGroup" or "CheckboxGroup".` at line 6. In this line each backtick of the output shows as a double quote; `output.txt` holds the exact text.

## AT-11: The lint fails a raw select and names RadioGroup or Tabs

App: site
Then: the rule fails the fixture, and the error text names `RadioGroup` and `Tabs`
Files: `evidence/AT-11/output.txt`
Observation: Rule test: 11 pass, 0 fail. The lint of `outside/raw-select.tsx` exits 1 with `design(no-raw-element)` at line 6, and the text "Use "RadioGroup" for a short list, or "Tabs" to switch a view." In this line each backtick of the output shows as a double quote; `output.txt` holds the exact text.

## AT-12: The lint fails a raw dialog and names Sheet

App: site
Then: the rule fails the fixture, and the error text names `Sheet` from the ui folder
Files: `evidence/AT-12/output.txt`
Observation: Rule test: 11 pass, 0 fail. The lint of `outside/raw-dialog.tsx` exits 1 with `design(no-raw-element)` at line 6, and the text "Use "Sheet" from the ui folder." In this line each backtick of the output shows as a double quote; `output.txt` holds the exact text.

## AT-13: The lint fails motion.button

App: site
Then: the rule fails the fixture, and the error text is the same as the text of AT-9
Files: `evidence/AT-13/output.txt`
Observation: Rule test: 11 pass, 0 fail. The lint of `outside/motion-button.tsx` exits 1 with "A raw <motion.button> skips the wrapper of the ui folder. Use "Button" from the ui folder. "variant="plain"" keeps your own classes, and "pending" marks an async action." The lint of `outside/raw-button.tsx` in the same file gives the same text after "A raw <button>". In this line each backtick of the output shows as a double quote; `output.txt` holds the exact text.

## AT-14: The lint fails an import of Base UI

App: site
Then: the rule fails the fixture, and the error text says "Base UI left the repo. Use the ui-sdk wrapper of the ui folder."
Files: `evidence/AT-14/output.txt`
Observation: Rule test: 11 pass, 0 fail. The lint of `outside/base-ui-import.tsx` exits 1 at line 5 (`import { Button } from "@base-ui/react/button";`) with "Base UI left the repo. Use the ui-sdk wrapper of the ui folder."

## AT-15: The lint fails framer-motion inside the ui folder only

App: site
Then: the rule fails the fixture inside the ui folder and passes the one outside it
Files: `evidence/AT-15/output.txt`
Observation: Rule test: 11 pass, 0 fail. The lint of `site/ui/framer-motion-import.tsx` (a copy of the ui folder) exits 1 at line 5 with "Motion inside a part comes from ui-sdk state attributes. Page motion stays outside the ui folder." The lint of `outside/framer-motion-import.tsx` exits 0 with "Found 0 warnings and 0 errors."

## AT-16: The whole site passes the lint

App: site
Then: the output has 0 errors of `design/no-raw-element`
Files: `evidence/AT-16/output.txt`
Observation: `oxlint --deny-warnings` on `apps/site`, `packages/*/site`, and the lint plugin files exits 0. The count of `no-raw-element` in its output is 0.

## AT-17: Each Wrapper passes aria-label and data-agent attributes through

App: site
Then: each Wrapper of the ui folder has one test that renders it with `aria-label` and `data-agent-test`, and each test shows both on the element with the role
Files: `evidence/AT-17/output.txt`
Observation: The ui folder holds 17 Wrapper files. `pass-through.test.tsx` has one test per Wrapper for 13 of them: label, input, radio, checkbox, field, collapsible, scroll-area, segmented-control, sheet, stop-card, toggle-group, tabs, bar-chart. The other 4 have their test in their own file, each with `aria-label` and `data-agent-test`: `avatar.test.tsx` "passes aria-label and data-agent-test to the element with the role", `meter.test.tsx` (same name), `button.test.tsx` (lines 18 to 20 and 43 to 53), `popover.test.tsx` (trigger and content). The 6 files run together: "33 pass, 0 fail".

## AT-18: The dead Wrappers are gone

App: site
Then: the 3 Wrapper files do not exist, and no file imports them
Files: `evidence/AT-18/output.txt`
Observation: `ls` finds no `packages/design/site/ui/select.tsx`, `dialog.tsx`, or `pending-button.tsx`. The search for `ui/select`, `ui/dialog`, and `pending-button` in `apps/site` and `packages/*/site` finds 0 matches (grep exit 1).

## AT-19: The Grade button shows the pending state

App: site
Then: the button shows the pending state and is disabled until the grade shows, then it is enabled again
Files: `evidence/AT-19/api-log-lines.txt`, `evidence/AT-19/cpc-after-1280-dark.png`, `evidence/AT-19/cpc-after-1280-light.png`, `evidence/AT-19/cpc-after-375-dark.png`, `evidence/AT-19/cpc-after-375-light.png`, `evidence/AT-19/cpc-after-768-dark.png`, `evidence/AT-19/cpc-after-768-light.png`, `evidence/AT-19/cpc-pending-1280-dark.png`, `evidence/AT-19/cpc-pending-1280-light.png`, `evidence/AT-19/cpc-pending-375-dark.png`, `evidence/AT-19/cpc-pending-375-light.png`, `evidence/AT-19/cpc-pending-768-dark.png`, `evidence/AT-19/cpc-pending-768-light.png`, `evidence/AT-19/norcal-after-1280-dark.png`, `evidence/AT-19/norcal-after-1280-light.png`, `evidence/AT-19/norcal-after-375-dark.png`, `evidence/AT-19/norcal-after-375-light.png`, `evidence/AT-19/norcal-after-768-dark.png`, `evidence/AT-19/norcal-after-768-light.png`, `evidence/AT-19/norcal-pending-1280-dark.png`, `evidence/AT-19/norcal-pending-1280-light.png`, `evidence/AT-19/norcal-pending-375-dark.png`, `evidence/AT-19/norcal-pending-375-light.png`, `evidence/AT-19/norcal-pending-768-dark.png`, `evidence/AT-19/norcal-pending-768-light.png`, `evidence/AT-19/norcal-script-output.txt`, `evidence/AT-19/steps.json`, `evidence/scripts/browser-checks-2-output.txt`, `evidence/scripts/zz-evidence-2.spec.ts`, `evidence/scripts/zz-evidence-3.spec.ts`, `evidence/runner-round-3.txt`
Observation: The local evidence API answers the grade route of cpc with `410 Gone` on the run date 2026-12-07, because the Lock of cpc has passed (`api-log-lines.txt`). On cpc, the script (`evidence/scripts/browser-checks-2-output.txt`, test AT-19) reads "Grading…" with `aria-disabled="true"` and `aria-busy="true"` at +9 ms, and "Grade the Trade" with neither at +117 ms. No grade shows. The cpc shots `cpc-pending-*` and `cpc-after-*` show the form and the note "The trade deadline has passed. Trades open again next season." NorCal has its Lock on 2026-12-15, so its grade route answers 200; its run is extra evidence of the same button (`norcal-script-output.txt`, a 1-for-1 trade). There, the script presses Grade, then presses it a second time at +300 ms. The button then reads "Grading…", `aria-disabled="true"`, `aria-busy="true"`. At +307 ms (the first sample) it reads the same. At +3454 ms the grade shows and the result view replaces the button. The DOM property `disabled` stays false through the wait. The two presses give 1 POST to `/analyze`. `api-log-lines.txt` shows two NorCal grades: 23.4 s with 1 Claude call (an earlier run of the same script), then 3.4 s with 0 Claude calls (this run). After a press on "Edit the trade", the button reads "Regrade the Trade" with no `aria-disabled` and no `aria-busy`. The `norcal-pending-*` shots show "Grading…" in a dim pill under the hero "Grading the Trade". The `norcal-after-*` shots show the read "Lean no".

## AT-20: The sheet grip and bleed use data-name

App: site
Then: each one is a `data-name`, and no `data-slot="sheet-grip"` or `data-slot="sheet-bleed"` is left
Files: `evidence/AT-20/output.txt`
Observation: `sheet-grip` and `sheet-bleed` occur as `data-name="sheet-bleed"` (line 87) and `data-name="sheet-grip"` (line 98) of `packages/design/site/ui/sheet.tsx`, and as `[data-name="..."]` selectors in tests. The search for a `data-slot` form of either finds 0 matches (grep exit 1).

## AT-21: No hand-built role is left outside the ui folder

App: site
Then: the search finds 0 matches
Files: `evidence/AT-21/output.txt`
Observation: The search for `role="tab"`, `role="checkbox"`, and `aria-pressed` in `apps/site` and `packages/*/site`, outside `packages/design/site/ui/`, the test files, and `e2e/`, finds 0 matches (grep exit 1).

## AT-22: Arrow keys move between the analyzer side tabs

App: site
Then: the focus and `aria-selected="true"` move to the next side tab, and its panel shows
Files: `evidence/AT-22/e2e-output.txt`, `evidence/AT-22/second-tab-1280-dark.png`, `evidence/AT-22/second-tab-1280-light.png`, `evidence/AT-22/second-tab-375-dark.png`, `evidence/AT-22/second-tab-375-light.png`, `evidence/AT-22/second-tab-768-dark.png`, `evidence/AT-22/second-tab-768-light.png`, `evidence/AT-22/steps.json`, `evidence/runner-round-2.txt`
Observation: The e2e run is from `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this run uses neither. The shots are from `8600fea2`. The e2e test "side tabs" of `analyzer-stage.spec.ts` on the cpc export: 6 passed (375, 768, 1280 px, light and dark), `--retries=0`. Each logs "the focus and aria-selected moved to \"Teehee\"". That spec answers the grade request with a recorded answer inside the test. The shots come from the evidence runner on NorCal with the local API, because the cpc grade route answers 410 on the run date (see AT-19). They show "The sides" with the second tab "VarsityBlue2" selected and its For and Against panel.

## AT-23: A filter chip row has one Tab stop

App: site
Then: one Tab puts the focus on the row, and ArrowRight moves the focus to the next chip in the row
Files: `evidence/AT-23/arrow-right-1280-dark.png`, `evidence/AT-23/arrow-right-1280-light.png`, `evidence/AT-23/arrow-right-375-dark.png`, `evidence/AT-23/arrow-right-375-light.png`, `evidence/AT-23/arrow-right-768-dark.png`, `evidence/AT-23/arrow-right-768-light.png`, `evidence/AT-23/steps.txt`, `evidence/AT-23/tab-1280-dark.png`, `evidence/AT-23/tab-1280-light.png`, `evidence/AT-23/tab-375-dark.png`, `evidence/AT-23/tab-375-light.png`, `evidence/AT-23/tab-768-dark.png`, `evidence/AT-23/tab-768-light.png`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/scripts/agent-browser-shots.sh`, `evidence/scripts/agent-browser-run-1.txt`
Observation: The row is "Playoff Race" on `/2026/managers/` (the filter row that ticket 07 names). The script (`evidence/scripts/browser-checks-1-output.txt`, lines AT-23) reads: role `group`, `data-slot="toggle-group"`, 4 chips, 1 chip with tabindex 0. One Tab from the element before the row puts the focus on "All"; ArrowRight moves it to "In"; a second Tab leaves the row. The agent-browser run reads the same "All12 | in the row: true" and "In5 | in the row: true" at each size. The `tab-*` shots show a focus ring on "All"; the `arrow-right-*` shots show the focus on "In".

## AT-24: A chip row that switches a view is a tablist

App: site
Then: the row has `role="tablist"`, each chip has `role="tab"`, and the second chip has `aria-selected="true"`
Files: `evidence/AT-24/after-press-1280-dark.png`, `evidence/AT-24/after-press-1280-light.png`, `evidence/AT-24/after-press-375-dark.png`, `evidence/AT-24/after-press-375-light.png`, `evidence/AT-24/after-press-768-dark.png`, `evidence/AT-24/after-press-768-light.png`, `evidence/AT-24/e2e-output.txt`, `evidence/AT-24/press-output.txt`, `evidence/AT-24/steps.json`, `evidence/runner-round-1.txt`
Observation: The e2e run is from `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this run uses neither. The shots are from `8600fea2`. The row is the Position top 10 switch on `/midseason/2026/` (the view switch that ticket 07 names). The e2e test "midseason top 10 tabs" of `floor.spec.ts`: 1 passed, `--retries=0`. It logs `tablist "Position" with tabs QB, RB, WR, TE, DEF`, presses the second tab, and checks `aria-selected="true"` on it. The 6 shots show the chapter after the press on the second tab. The file `evidence/AT-24/press-output.txt` is from `2722db8e` with `BUILD_NOW=2026-11-21T09:55:00-05:00`. At 375 px it prints the row as `role=tablist` named "Position", with 5 tabs QB, RB, WR, TE, DEF, each `role=tab`. After the load, RB (the second tab) has `aria-selected=true` and the other 4 have false. After a press on the second tab, the state stays the same. After a press on QB (the first tab), QB has `aria-selected=true` and the other 4 have false. After a press on the second tab again, RB has `aria-selected=true` and the other 4 have false.

## AT-25: The sim step bar indicator follows the chosen step

App: site
Then: the step bar is a ui-sdk `SegmentedControl`, and its indicator sits under the second step
Files: `evidence/AT-25/after-press-1280-dark.png`, `evidence/AT-25/after-press-1280-light.png`, `evidence/AT-25/after-press-375-dark.png`, `evidence/AT-25/after-press-375-light.png`, `evidence/AT-25/after-press-768-dark.png`, `evidence/AT-25/after-press-768-light.png`, `evidence/AT-25/steps.json`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/runner-round-at25.txt`
Observation: The script (`evidence/scripts/browser-checks-1-output.txt`, lines AT-25) reads: the step bar is `role="radiogroup"` "Parts of the week", `data-slot="segmented-control"`, steps "Games" and "Standings". After a press on "Standings": Standings `aria-checked="true"`, Games false. It has 1 indicator, `data-slot="segmented-control-indicator"`, at x 86, width 76, y 99, height 2. The Standings step box is at x 78, width 92, y 65, height 44. The 6 shots show the sim stage with "STANDINGS" underlined.

## AT-26: A pick in the team sheet is a radio

App: site
Then: that row has `role="radio"` and `aria-checked="true"`, and it shows the check mark
Files: `evidence/AT-26/after-pick-1280-dark.png`, `evidence/AT-26/after-pick-1280-light.png`, `evidence/AT-26/after-pick-375-dark.png`, `evidence/AT-26/after-pick-375-light.png`, `evidence/AT-26/after-pick-768-dark.png`, `evidence/AT-26/after-pick-768-light.png`, `evidence/AT-26/steps.txt`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/scripts/agent-browser-shots-2.sh`, `evidence/scripts/agent-browser-run-2.txt`
Observation: The script (lines AT-26) and the agent-browser run read the same result. A fresh visit to `/` opens the team sheet. The second row is "Bengals Buddies". The pick closes the sheet. The button "Your team: Bengals Buddies. Change the team" opens it again. There, the row "Bengals Buddies" has `role="radio"` and `aria-checked="true"`, and the other rows have false. The shots show the team sheet with a filled check mark on "Bengals Buddies".

## AT-27: The player sheet list is a checkbox group

App: site
Then: that row is a ui-sdk `Checkbox` with `aria-checked="true"`
Files: `evidence/AT-27/after-press-1280-dark.png`, `evidence/AT-27/after-press-1280-light.png`, `evidence/AT-27/after-press-375-dark.png`, `evidence/AT-27/after-press-375-light.png`, `evidence/AT-27/after-press-768-dark.png`, `evidence/AT-27/after-press-768-light.png`, `evidence/AT-27/steps.json`, `evidence/scripts/browser-checks-2-output.txt`, `evidence/runner-round-2.txt`
Observation: The script (`evidence/scripts/browser-checks-2-output.txt`, local API) reads: the list is `role="group"` "Players of Omarion Himpton", `data-slot="checkbox-group"`. Its first row "Omarion Hampton" is `role="checkbox"`, `data-slot="checkbox"`, `aria-checked` "false" before the press and "true" after it. The second row stays "false". The shots (evidence runner, Team Two Bengals Buddies) show the player sheet with a check on the first row "Dylan Sampson" and "Done · 1".

## AT-28: The passphrase field keeps its look and its label

App: site
Then: `getByLabel` finds one field of type `password`, and the field has no show toggle
Files: `evidence/AT-28/passphrase-sheet-1280-dark.png`, `evidence/AT-28/passphrase-sheet-1280-light.png`, `evidence/AT-28/passphrase-sheet-375-dark.png`, `evidence/AT-28/passphrase-sheet-375-light.png`, `evidence/AT-28/passphrase-sheet-768-dark.png`, `evidence/AT-28/passphrase-sheet-768-light.png`, `evidence/AT-28/steps.txt`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/scripts/agent-browser-shots-2.sh`, `evidence/scripts/agent-browser-run-2.txt`
Observation: The script (lines AT-28) reads: `getByLabel("League passphrase")` count 1, an INPUT of `type="password"`. The buttons of the sheet are "Use this passphrase" and "Not now". 0 buttons have show, hide, or reveal in the name. The shots show the sheet "What is the league passphrase?" with one pill field and the send arrow.

## AT-29: Past weeks opens as a Collapsible

App: site
Then: the panel shows the past weeks, and the trigger has `aria-expanded="true"`
Files: `evidence/AT-29/past-weeks-open-375-dark.png`, `evidence/AT-29/past-weeks-open-375-light.png`, `evidence/AT-29/past-weeks-open-768-dark.png`, `evidence/AT-29/past-weeks-open-768-light.png`, `evidence/AT-29/steps.json`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/runner-round-2.txt`
Observation: The script (lines AT-29) reads: "Past weeks" has `aria-expanded` "false", then "true" after the press. Its trigger has `data-slot="collapsible-trigger"`. The panel lists WK 11, WK 10, WK 09, WK 08, WK 07, WK 06. The shots at 375 and 768 px show the menu sheet with the week chips under "Past weeks". No shot at 1280 px, for the reason in AT-7.

## AT-30: Find-in-page opens a closed Open card

App: site
Then: the card opens and shows the text
Files: `evidence/AT-30/e2e-output.txt`, `evidence/AT-30/open-card-1280-dark.png`, `evidence/AT-30/open-card-1280-light.png`, `evidence/AT-30/open-card-375-dark.png`, `evidence/AT-30/open-card-375-light.png`, `evidence/AT-30/open-card-768-dark.png`, `evidence/AT-30/open-card-768-light.png`, `evidence/AT-30/steps.json`, `evidence/runner-round-2.txt`
Observation: The e2e run is from `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and this run uses neither. The shots are from `8600fea2`. The e2e test of `open-card.spec.ts` (AT-30): 1 passed, `--retries=0`. It logs `find: "Strong at QB and WR" opened index-row-5`, and checks `aria-expanded="true"` on the toggle and no `hidden` on the panel. The 6 shots open `/2026/managers/#:~:text=Strong%20at%20QB%20and%20WR`. Each shows the row of Teez Nuts open, with "Strong at QB and WR." and its three gauges.

## AT-31: The Open card keeps its spring and blur

App: site
Then: each test passes, the ADR 0028 motion checks too
Files: `evidence/AT-31/output.txt`
Observation: Recorded at `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and the run uses neither, so the product code under it is the same at `8600fea2`. `open-card.spec.ts`, project `open-card`, `--retries=0`: 5 passed. The tests are: find-in-page on a closed recap (AT-8); reduced motion with no blur and no rise; find-in-page on an Index row (AT-30); "the open of a game card keeps its frame rate on a slow phone (AT-10)" (the ADR 0028 frame-rate check); and "a close keeps the panel shown until its spring and blur end".

## AT-32: A broken avatar shows the fallback image

App: site
Then: each avatar shows the same default image that the `onError` swap shows on `main`
Files: `evidence/AT-32/managers-1280-dark.png`, `evidence/AT-32/managers-1280-light.png`, `evidence/AT-32/managers-375-dark.png`, `evidence/AT-32/managers-375-light.png`, `evidence/AT-32/managers-768-dark.png`, `evidence/AT-32/managers-768-light.png`, `evidence/AT-32/script-row1-branch-after-hydration.png`, `evidence/AT-32/script-row1-branch-at-once.png`, `evidence/AT-32/script-row1-main-after-hydration.png`, `evidence/AT-32/script-row1-main-at-once.png`, `evidence/AT-32/steps.txt`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/scripts/zz-evidence-1.spec.ts`, `evidence/scripts/agent-browser-shots-3.sh`, `evidence/scripts/agent-browser-run-3.txt`
Observation: The script compares the branch and `main` on `/2026/managers/` with each avatar request aborted, in two modes: abort at once, and abort after hydration. On the branch, in both modes, 12 default images `/images/avatar-default.svg` are visible and loaded, and 12 failed avatar images are not visible. On `main`, after hydration, the 12 images show `/images/avatar-default.svg`. On `main`, at once, the 12 images show the failed avatar file. The row shots `script-row1-*.png` show the first row of each. The agent-browser run in a fresh session reads 12 visible default images and 12 hidden failed images at each size. Its shots show a grey disc in place of each avatar.

## AT-33: An avatar reads right on a screen reader

App: site
Then: each avatar next to a manager name is `aria-hidden`, and each avatar with no name next to it has an accessible name
Files: `evidence/AT-33/managers-1280-dark.png`, `evidence/AT-33/managers-1280-light.png`, `evidence/AT-33/managers-375-dark.png`, `evidence/AT-33/managers-375-light.png`, `evidence/AT-33/managers-768-dark.png`, `evidence/AT-33/managers-768-light.png`, `evidence/AT-33/snapshot-managers.yml`, `evidence/AT-33/snapshot-team-sheet.yml`, `evidence/AT-33/steps.json`, `evidence/AT-33/steps.txt`, `evidence/AT-33/team-sheet-1280-dark.png`, `evidence/AT-33/team-sheet-1280-light.png`, `evidence/AT-33/team-sheet-375-dark.png`, `evidence/AT-33/team-sheet-375-light.png`, `evidence/AT-33/team-sheet-768-dark.png`, `evidence/AT-33/team-sheet-768-light.png`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/scripts/agent-browser-shots.sh`, `evidence/runner-round-2.txt`
Observation: The script (lines AT-33) reads each avatar (`data-slot="avatar"`). All 12 on `/2026/managers/` and all 12 in the team sheet on `/` sit inside `aria-hidden="true"`, each next to a manager or team name. Neither page has an avatar with no name next to it. `snapshot-managers.yml` and `snapshot-team-sheet.yml` are the Playwright aria snapshots. The managers shots (evidence runner) show the list. The team-sheet shots (agent-browser) show "Which team is yours?".

## AT-34: The share bar is a meter

App: site
Then: each share bar has `role="meter"` with a value
Files: `evidence/AT-34/snapshot-week-12.yml`, `evidence/AT-34/steps.json`, `evidence/AT-34/week-12-1280-dark.png`, `evidence/AT-34/week-12-1280-light.png`, `evidence/AT-34/week-12-375-dark.png`, `evidence/AT-34/week-12-375-light.png`, `evidence/AT-34/week-12-768-dark.png`, `evidence/AT-34/week-12-768-light.png`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/runner-round-2.txt`
Observation: The script (lines AT-34) finds 7 elements of `role="meter"` on `/2026/week-12/`. Each is named "Share of the points" with `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow` from 50.4 to 60.1, and `aria-valuetext` such as "50.4%". `snapshot-week-12.yml` is the aria snapshot of the `main` element of the page. The 6 shots are full pages of the week, scrolled to the first meter.

## AT-35: Each trade-block toggle shows its text

App: site
Then: each toggle has visible text that is not empty
Files: `evidence/AT-35/steps.json`, `evidence/AT-35/trade-block-1280-dark.png`, `evidence/AT-35/trade-block-1280-light.png`, `evidence/AT-35/trade-block-375-dark.png`, `evidence/AT-35/trade-block-375-light.png`, `evidence/AT-35/trade-block-768-dark.png`, `evidence/AT-35/trade-block-768-light.png`, `evidence/scripts/browser-checks-2-output.txt`, `evidence/runner-round-3.txt`
Observation: The script (`evidence/scripts/browser-checks-2-output.txt`, local API) reads the strip "Trade block" in Find mode with Bo Girds: 12 toggles, each with `data-slot="toggle"` and `aria-pressed="false"`. Each has visible text, such as "MendozaQB" and "McBrideTE". 0 toggles have empty visible text. The shots show the strip "TRADE BLOCK · TAP TO ADD" with a photo, a last name, and a position on each toggle.

## AT-36: The Tour stop card stays hidden from agents

App: site
Then: the stop card element has `data-agent-hidden`
Files: `evidence/AT-36/steps.txt`, `evidence/AT-36/stop-card-1280-dark.png`, `evidence/AT-36/stop-card-1280-light.png`, `evidence/AT-36/stop-card-375-dark.png`, `evidence/AT-36/stop-card-375-light.png`, `evidence/AT-36/stop-card-768-dark.png`, `evidence/AT-36/stop-card-768-light.png`, `evidence/scripts/browser-checks-1-output.txt`, `evidence/scripts/agent-browser-shots.sh`, `evidence/scripts/agent-browser-run-1.txt`
Observation: The script (lines AT-36) and the agent-browser run read the same result. With a kept team and no seen key of the Tour, `/` shows the stop card "Suggestions 1 of 4". Its element is `role="dialog"` with `data-agent-hidden="true"`, the only element of the page with that attribute. The shots show the card over the dimmed page, around the Suggestions row.

## AT-37: The smoke run passes each flow

App: site
Then: each flow of the flow list passes
Files: `evidence/AT-37/README.txt`, `evidence/smoke/smoke.log`, `evidence/smoke/api.log`, `evidence/smoke/run-output.txt`, `evidence/smoke/<flow>/*.png`
Observation: Recorded at `e0f536a3`. Only two e2e specs changed after it (fix group c: `front-door-passphrase.spec.ts` and `front-door-tour-look.spec.ts`), and the smoke run uses neither, so the product code under it is the same at `8600fea2`. `pnpm --dir apps/site smoke` of the 8 flows that `pick --base main` printed, with its own local API: the last line of `smoke.log` is "Smoke run: 8 flows, 8 passed, 0 failed". The run started its own API; ~/.secrets was sourced in the same shell.

## AT-38: The site has no agent tools

App: site
Then: the search finds 0 matches
Files: `evidence/AT-38/output.txt`
Observation: The search for `createAgent`, `registerTools`, and `navigator.modelContext` in `apps/site` and `packages/*/site` finds 0 matches (grep exit 1).

## AT-39: The site has no paid-action marks and no moved links

App: site
Then: `data-agent-confirm` has 0 matches, `data-agent-hidden` is only on the Tour stop card, and the count of `render={<a` is the same as on `main`
Files: `evidence/AT-39/output.txt`
Observation: On HEAD (8600fea2): `data-agent-confirm` has 0 matches. `data-agent-hidden` sits at `apps/site/src/app/front-door/tour.tsx:544` and in one test file. `render={<a` has 0 matches. On `main` (1db5f10b): `data-agent-confirm` has 0 matches, `data-agent-hidden` has 0 matches, and `render={<a` has 0 matches.

## AT-40: The site adds no unused ui-sdk part, and page motion stays

App: site
Then: the 6 parts have 0 imports, the 4 native `title` hints stay, and the 54 page-motion files of decision 02 still import `framer-motion`
Files: `evidence/AT-40/output.txt`, `evidence/AT-40/page-motion-54.txt`
Observation: The search for imports of Tooltip, Toast, Progress, Separator, Timeline, and PasswordInput finds 0 matches. The `title={` list holds component props, plus 4 native `title` attributes. Those are `answer-block.tsx:265` (a `th`), `answer-block.tsx:285` (a `td`), `recap-card.tsx:89`, and `bye-grid.tsx:152` (a `span`), and `main` holds the same 4 lines. 61 files outside the tests import `framer-motion`. Each of the 54 page-motion files of the table in `decisions/02-research-part-inventory.notes.md` (`page-motion-54.txt`) imports it: "54 yes".

