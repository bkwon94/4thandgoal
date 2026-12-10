# ui-sdk everywhere: acceptance tests

Spec: `.scratch/ui-sdk-everywhere/PRD.md`.

The Test verdict: the Judge gives one for each test in `VERDICTS.md`. The Judge is a fresh subagent that reads only this file and the evidence. The PR merges when every test has PASS and Brian gives no FAIL in a PR comment (ADR 0026). The agent that builds the work records the evidence and gives no Test verdict.

## Tests

AT-1: Each route looks the same as on main
App: site
Stories: 22, 37
Given: the static exports of `main` and of the Spec branch, each with `CLIENT=cpc` and the same `BUILD_NOW`, 2026 week 12 published
When: the agent runs the pixel diff target of the site app on the 9 routes, at 390x660 WebKit, 810x980, 1080x740, and 1280x800
Then: the report shows 36 shots and 0 failed shots
Evidence: the command, its output, and the HTML report of the pixel diff. The diff report replaces the screenshots of ADR 0006 for this test.

AT-2: Each open state looks the same as on main
App: site
Stories: 23
Given: the static exports of `main` and of the Spec branch, each with `CLIENT=cpc` and the same `BUILD_NOW`, 2026 week 12 published
When: the agent runs the pixel diff target on the open states: the menu sheet, the Past weeks menu, the grade popover, the second analyzer side tab, an open disclosure, an open Open card, the team sheet, and the passphrase sheet
Then: each open state has a shot at each of the 4 viewports, and the report shows 0 failed shots
Evidence: the command, its output, and the HTML report of the pixel diff. The diff report replaces the screenshots of ADR 0006 for this test.

AT-3: The pixel diff fails on a real change of the look
App: site
Stories: 37
Given: a scratch copy of the Spec branch with `--radius-card` changed from 20px to 18px, and the static export of `main`
When: the agent runs the pixel diff target against that copy
Then: the run fails, with at least 1 failed shot of `/2026/week-12/` or `/analyze/`
Evidence: the command, its output, and one diff image. The change is not committed.

AT-4: A part opens with no motion when the reader asks for reduced motion
App: site
Stories: 30
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, and the browser set to `prefers-reduced-motion: reduce`
When: the reader opens the grade popover on a manager page
Then: the popover is open, and `document.getAnimations()` returns 0 animations that run
Evidence: the script output with the count, and screenshots of the open popover at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-5: Only the planned packages change
App: site
Stories: 7, 39
Given: the Spec branch and `main`
When: the agent diffs each `package.json` and `pnpm-lock.yaml` against `main`
Then: the only changes of a direct dependency are `@ui-sdk/react` and `@ui-sdk/core` at exactly `0.1.0-beta.24` with no caret, `@base-ui/react` gone from each `package.json` and from the lock file, and the workspace link `"@cpc/design": "workspace:*"` in `packages/league/site/package.json`
Evidence: the command and its output.

AT-6: The global stylesheet imports the ui-sdk layer
App: site
Stories: 24
Given: the Spec branch
When: the agent reads the global stylesheet of the site app
Then: it imports `@ui-sdk/core/layer.css`, and it has no bare `@layer ui-sdk;` line
Evidence: the command and its output.

AT-7: A swipe down closes the menu sheet
App: site
Stories: 24
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, at 390x660 WebKit
When: the reader opens the menu sheet and swipes it down
Then: the menu sheet closes, and the page under it takes the focus back
Evidence: the e2e output, and screenshots of the open menu sheet at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-8: The sheet e2e specs pass on beta.24
App: site
Stories: 24
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published
When: the agent runs the e2e specs of the menu sheet, the team sheet, and the Announcement
Then: each spec passes, with 0 failed tests and 0 retries
Evidence: the command and its output.

AT-9: The lint fails a raw button and names Button
App: site
Stories: 2
Given: a fixture file outside the ui folder of the design package that holds a raw `<button>`
When: the agent runs the rule test of `design/no-raw-element` on the fixture
Then: the rule fails the fixture, and the error text names `Button` from the ui folder and the `pending` prop
Evidence: the command and its output, with the error text.

AT-10: The lint fails a raw input and names Input
App: site
Stories: 3
Given: a fixture file outside the ui folder of the design package that holds a raw `<input>`
When: the agent runs the rule test of `design/no-raw-element` on the fixture
Then: the rule fails the fixture, and the error text names `Input` from the ui folder
Evidence: the command and its output, with the error text.

AT-11: The lint fails a raw select and names RadioGroup or Tabs
App: site
Stories: 4
Given: a fixture file outside the ui folder of the design package that holds a raw `<select>`
When: the agent runs the rule test of `design/no-raw-element` on the fixture
Then: the rule fails the fixture, and the error text names `RadioGroup` and `Tabs`
Evidence: the command and its output, with the error text.

AT-12: The lint fails a raw dialog and names Sheet
App: site
Stories: 5
Given: a fixture file outside the ui folder of the design package that holds a raw `<dialog>`
When: the agent runs the rule test of `design/no-raw-element` on the fixture
Then: the rule fails the fixture, and the error text names `Sheet` from the ui folder
Evidence: the command and its output, with the error text.

AT-13: The lint fails motion.button
App: site
Stories: 6
Given: a fixture file outside the ui folder of the design package that holds a `motion.button`
When: the agent runs the rule test of `design/no-raw-element` on the fixture
Then: the rule fails the fixture, and the error text is the same as the text of AT-9
Evidence: the command and its output, with the error text.

AT-14: The lint fails an import of Base UI
App: site
Stories: 7
Given: a fixture file outside the ui folder of the design package that holds an import of `@base-ui/react/button`
When: the agent runs the rule test of `design/no-raw-element` on the fixture
Then: the rule fails the fixture, and the error text says "Base UI left the repo. Use the ui-sdk wrapper of the ui folder."
Evidence: the command and its output, with the error text.

AT-15: The lint fails framer-motion inside the ui folder only
App: site
Stories: 8
Given: one fixture file inside the ui folder and one outside it, each with an import of `framer-motion`
When: the agent runs the rule test of `design/no-raw-element` on both fixtures
Then: the rule fails the fixture inside the ui folder and passes the one outside it
Evidence: the command and its output, with the error text.

AT-16: The whole site passes the lint
App: site
Stories: 1, 6
Given: the Spec branch
When: the agent runs `oxlint` on the site app and each `packages/*/site`
Then: the output has 0 errors of `design/no-raw-element`
Evidence: the command and its output.

AT-17: Each Wrapper passes aria-label and data-agent attributes through
App: site
Stories: 18, 19, 40
Given: the Spec branch
When: the agent runs the Wrapper tests of the ui folder
Then: each Wrapper of the ui folder has one test that renders it with `aria-label` and `data-agent-test`, and each test shows both on the element with the role
Evidence: the command, its output, and the list of Wrappers with the name of each test.

AT-18: The dead Wrappers are gone
App: site
Stories: 9, 20
Given: the Spec branch
When: the agent searches the site app and each `packages/*/site` for `ui/select`, `ui/dialog`, and `pending-button`
Then: the 3 Wrapper files do not exist, and no file imports them
Evidence: the command and its output.

AT-19: The Grade button shows the pending state
App: site
Stories: 9
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, with the local evidence API, on `/analyze/` with a trade of 1 player for 1 player
When: the reader presses Grade
Then: the button shows the pending state and is disabled until the grade shows, then it is enabled again
Evidence: screenshots of the pending button at 375, 768, and 1280 px, each in the light theme and the dark theme, and one of the grade after it.

AT-20: The sheet grip and bleed use data-name
App: site
Stories: 21
Given: the Spec branch
When: the agent searches for `sheet-grip` and `sheet-bleed`
Then: each one is a `data-name`, and no `data-slot="sheet-grip"` or `data-slot="sheet-bleed"` is left
Evidence: the command and its output.

AT-21: No hand-built role is left outside the ui folder
App: site
Stories: 1, 40
Given: the Spec branch
When: the agent searches the site app and each `packages/*/site`, outside the ui folder and the test files, for `role="tab"`, `role="checkbox"`, and `aria-pressed`
Then: the search finds 0 matches
Evidence: the command and its output.

AT-22: Arrow keys move between the analyzer side tabs
App: site
Stories: 10, 25, 26, 34
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/analyze/`
When: the reader puts the focus on the first side tab and presses ArrowRight
Then: the focus and `aria-selected="true"` move to the next side tab, and its panel shows
Evidence: the e2e output, and screenshots of the second tab at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-23: A filter chip row has one Tab stop
App: site
Stories: 11, 25
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on the page of one chip row that the ticket sorts as a filter
When: the reader presses Tab into the row, then ArrowRight
Then: one Tab puts the focus on the row, and ArrowRight moves the focus to the next chip in the row
Evidence: the e2e output that names the row, and screenshots of the row with the focus at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-24: A chip row that switches a view is a tablist
App: site
Stories: 11, 26
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on the page of one chip row that the ticket sorts as a view switch
When: the reader presses the second chip
Then: the row has `role="tablist"`, each chip has `role="tab"`, and the second chip has `aria-selected="true"`
Evidence: the e2e output that names the row, and screenshots after the press at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-25: The sim step bar indicator follows the chosen step
App: site
Stories: 35
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on the sim page
When: the reader presses the second step of the step bar
Then: the step bar is a ui-sdk `SegmentedControl`, and its indicator sits under the second step
Evidence: the e2e output, and screenshots after the press at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-26: A pick in the team sheet is a radio
App: site
Stories: 12, 26
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/` with the team sheet open
When: the reader picks the second team in the list
Then: that row has `role="radio"` and `aria-checked="true"`, and it shows the check mark
Evidence: the e2e output, and screenshots after the pick at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-27: The player sheet list is a checkbox group
App: site
Stories: 12, 26
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/analyze/` with the player sheet open
When: the reader presses the first player in the check list
Then: that row is a ui-sdk `Checkbox` with `aria-checked="true"`
Evidence: the e2e output, and screenshots after the press at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-28: The passphrase field keeps its look and its label
App: site
Stories: 13, 31
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/` with the passphrase sheet open
When: the reader finds the field by its label
Then: `getByLabel` finds one field of type `password`, and the field has no show toggle
Evidence: the e2e output, and screenshots of the passphrase sheet at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-29: Past weeks opens as a Collapsible
App: site
Stories: 14
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, with the menu sheet open
When: the reader presses `Past weeks`
Then: the panel shows the past weeks, and the trigger has `aria-expanded="true"`
Evidence: the e2e output, and screenshots of the open panel at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-30: Find-in-page opens a closed Open card
App: site
Stories: 15, 29
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on a page with a closed Open card
When: the reader searches for text that sits only inside the closed card
Then: the card opens and shows the text
Evidence: the e2e output, and screenshots of the open card at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-31: The Open card keeps its spring and blur
App: site
Stories: 15
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published
When: the agent runs the `open-card` e2e spec
Then: each test passes, the ADR 0028 motion checks too
Evidence: the command and its output.

AT-32: A broken avatar shows the fallback image
App: site
Stories: 16
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/managers/`, with each avatar image request aborted
When: the reader loads the page
Then: each avatar shows the same default image that the `onError` swap shows on `main`
Evidence: the script output, and screenshots of the page at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-33: An avatar reads right on a screen reader
App: site
Stories: 27, 28
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/managers/` and on `/` with the team sheet open
When: the agent takes the accessibility snapshot of each page
Then: each avatar next to a manager name is `aria-hidden`, and each avatar with no name next to it has an accessible name
Evidence: the two snapshots, and screenshots of both pages at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-34: The share bar is a meter
App: site
Stories: 17
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/2026/week-12/`
When: the agent takes the accessibility snapshot of the page
Then: each share bar has `role="meter"` with a value
Evidence: the snapshot, and screenshots of a share bar at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-35: Each trade-block toggle shows its text
App: site
Stories: 33
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/analyze/` with the trade block open
When: the agent reads each toggle of the trade block
Then: each toggle has visible text that is not empty
Evidence: the script output, and screenshots of the trade block at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-36: The Tour stop card stays hidden from agents
App: site
Stories: 36
Given: the static export of the Spec branch with `CLIENT=cpc`, 2026 week 12 published, on `/` in a fresh browser, so the Tour starts
When: the Tour shows its first stop card
Then: the stop card element has `data-agent-hidden`
Evidence: the script output, and screenshots of the stop card at 375, 768, and 1280 px, each in the light theme and the dark theme.

AT-37: The smoke run passes each flow
App: site
Stories: 22, 24
Given: the Spec branch, with the site and its local API
When: the agent runs the `verify` skill
Then: each flow of the flow list passes
Evidence: the smoke log and its screenshots.

AT-38: The site has no agent tools
App: site
Stories: none
Given: the Spec branch
When: the agent searches the site app and each `packages/*/site` for `createAgent`, `registerTools`, and `navigator.modelContext`
Then: the search finds 0 matches
Evidence: the command and its output.

AT-39: The site has no paid-action marks and no moved links
App: site
Stories: none
Given: the Spec branch and `main`
When: the agent searches for `data-agent-confirm`, `data-agent-hidden`, and `render={<a`
Then: `data-agent-confirm` has 0 matches, `data-agent-hidden` is only on the Tour stop card, and the count of `render={<a` is the same as on `main`
Evidence: the commands and their output on both branches.

AT-40: The site adds no unused ui-sdk part, and page motion stays
App: site
Stories: 32
Given: the Spec branch
When: the agent searches for imports of `Tooltip`, `Toast`, `Progress`, `Separator`, `Timeline`, and `PasswordInput`, for `title={`, and for `framer-motion`
Then: the 6 parts have 0 imports, the 4 native `title` hints stay, and the 54 page-motion files of decision 02 still import `framer-motion`
Evidence: the commands and their output.

## Trace

Story 1: AT-16, AT-21
Story 2: AT-9
Story 3: AT-10
Story 4: AT-11
Story 5: AT-12
Story 6: AT-13, AT-16
Story 7: AT-5, AT-14
Story 8: AT-15
Story 9: AT-18, AT-19
Story 10: AT-22
Story 11: AT-23, AT-24
Story 12: AT-26, AT-27
Story 13: AT-28
Story 14: AT-29
Story 15: AT-30, AT-31
Story 16: AT-32
Story 17: AT-34
Story 18: AT-17
Story 19: AT-17
Story 20: AT-18
Story 21: AT-20
Story 22: AT-1, AT-37
Story 23: AT-2
Story 24: AT-6, AT-7, AT-8, AT-37
Story 25: AT-22, AT-23
Story 26: AT-22, AT-24, AT-26, AT-27
Story 27: AT-33
Story 28: AT-33
Story 29: AT-30
Story 30: AT-4
Story 31: AT-28
Story 32: AT-40
Story 33: AT-35
Story 34: AT-22
Story 35: AT-25
Story 36: AT-36
Story 37: AT-1, AT-2, AT-3
Story 38: no test. Reason: it is a rule of the ticket order, not a behavior. `4ag:to-tickets` sets it.
Story 39: AT-5
Story 40: AT-17, AT-21
Story 41: no test. Reason: it is a rule of this file. Each test names a command or a script.
Out of scope "Agent tools on the site": AT-38
Out of scope "Marks on the 5 paid call sites": AT-39
Out of scope "The 37 raw `<a>` links": AT-39
Out of scope "A redesign": AT-1, AT-2
Out of scope "Page and scroll motion on `framer-motion`": AT-40
Out of scope "Tooltip, Toast, Progress, Separator, Timeline, and `PasswordInput`": AT-40
Out of scope "The egg hunt": no test. Reason: `eggs-removal` removed it on `main`, and no ticket of this spec can add it back.

## Notes

- The ticket that moves the chip rows sorts each of the 7 rows as a filter or a view switch. AT-23 and AT-24 each name one row of that sort in their evidence.
- The pixel diff runs at the viewports of the spec, so AT-1 to AT-3 use its report as the evidence in place of the screenshots of ADR 0006.

## Revisions

- 2026-12-07, Brian: AT-7 reads "swipes it up", not "swipes it down". The menu sheet uses `side="top"` on `main` too, so a swipe up closes it.
- 2026-12-07, Brian: in AT-2, the menu sheet and the Past weeks menu have shots at 390x660 WebKit and 810x980 only. From 1024 px, the pill bar replaces the menu sheet, so neither state exists at 1080x740 or 1280x800. Each other open state keeps a shot at each of the 4 viewports.
- 2026-12-07, Brian: the Then line of AT-5 now also allows `"@cpc/design": "workspace:*"` in `packages/league/site/package.json`. The PRD makes the league `Avatar` and `Headshot` call the `avatar` Wrapper of the design package, so league must declare that workspace package. It is a package of this repo, not a new outside dependency, so story 39 still holds.
