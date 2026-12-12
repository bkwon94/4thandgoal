# Bombadil property tests

Status: in-progress
Outcome: Bombadil explores the local site with random actions and checks 16 properties, so that a UI bug that no fixed test covers shows before a merge.

## What changes

The CLI `bin/verify` gets one new command, `property-run`. It launches its own instance of one client: the built export, a site server, and a local API, each on a free port, as the smoke run does with no live instance.
Then Bombadil 0.8.1 drives Chromium with random clicks, scrolls, and text for a time limit, and checks each property in each state.
PR-1 adds the command with the four default properties of Bombadil. PR-2, PR-3, and PR-4 add the 16 properties of this repo.

A property run adds to the smoke run. It does not replace it, because Bombadil drives Chromium only, and the smoke run tests WebKit at 390x660.
A property run gates no PR. An agent runs it by hand, after the smoke run. An ADR records this.
A property run calls no model. The command removes `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY` from the env of its API, so a run costs nothing. It never uses the live instance of `bin/verify launch`, because that API can hold the keys.
A violation becomes one fixed test or one check, with the trace as the evidence. Then the fix goes in, through `4ag:fix`.

A property is a behavior that holds in each state of the site, after any order of actions. Brian chose these 16 on 2026-12-11.
"Settles" means that a break must end within 3 seconds, so a part in motion does not count.

| # | Property | Kind | PR |
| --- | --- | --- | --- |
| 1 | No visible text holds `undefined`, `NaN`, or `null` as a whole word. The match is case-sensitive. | `always` | PR-2 |
| 2 | No visible text holds "rival", "rivals", "rivalry", "Jev", "Advisor", "Finder", or "front door" as a whole word. The match ignores case. | `always` | PR-2 |
| 3 | No two visible texts overlap. A text under the sticky header does not count. Settles. | `always` of `eventually` | PR-3 |
| 4 | A busy part leaves its busy state within 30 seconds. It reads each visible element with `aria-busy="true"` or `data-pending`. | `always` of `eventually` | PR-4 |
| 5 | A sheet closes within 3 seconds after a click on its close control: "Close", "Close the menu", "Close the replay", "Not now", or "Done" in a `role=dialog`. | `always` of `eventually` | PR-4 |
| 6 | The page never scrolls sideways. Settles. | `always` of `eventually` | PR-3 |
| 7 | No visible image is broken. Settles, because the site swaps a failed headshot for its default. | `always` of `eventually` | PR-3 |
| 8 | No visible, enabled button in the viewport is fully covered. A pinned header and the page behind an open modal do not count. Settles. | `always` of `eventually` | PR-3 |
| 9 | After the team pick, each page that shows the team of the reader shows the kept team. Settles. | `always` of `eventually` | PR-4 |
| 10 | A reload shows the same URL and the same team. Settles. | `next` | PR-4 |
| 11 | At most one `role=dialog` is open. Settles. | `always` of `eventually` | PR-4 |
| 12 | Back, after a click on a link to another page, returns to the URL before. | `next` | PR-4 |
| 13 | No record or percent is negative, and no percent is above 100. A score does not count, because a player or a defense can score below zero. | `always` | PR-2 |
| 14 | Each page except `/` has exactly one visible `h1`, and it is not empty. Settles. | `always` of `eventually` | PR-2 |
| 15 | On a `/<season>/week-NN/` page, the week of the page title matches the week of the URL. | `always` | PR-2 |
| 16 | No visible text is raw error text: an error class name with a colon, `Traceback`, `{"detail"`, "Internal Server Error", "Service Unavailable", "Failed to fetch", "NetworkError", a status such as "HTTP 503", or a stack line. | `always` | PR-2 |

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The property run command with the default properties | none | Brian reads it before the merge: it sets how later work runs, with a new tool, a new command, and an ADR |
| PR-2 | The six text properties | PR-1 | Brian reads it before the merge: the properties are rules of the site, and Brian sets the rules |
| PR-3 | The four layout properties | PR-2 | Brian reads it before the merge: the properties are rules of the site |
| PR-4 | The six state properties | PR-3 | Brian reads it before the merge: the properties are rules of the site |

PR-3 and PR-4 each add to the spec file and to the rules spec of the PR before, so the three stack.

## Proven before this plan

The spike ran Bombadil 0.8.1 on the clean tree at `b79df4e4`. Fact 29 ran on `main` at `bbf9fc24`, after the merge of verify-feature-map. Its specs, traces, and logs are in `/private/tmp/claude-503/s/847022302246/scratchpad/bombadil-spike/`. A reboot can clear that folder.

1. The current version is 0.8.1, of 2026-12-04. Run: `npm view @antithesishq/bombadil`. The package holds binaries for `darwin-arm64`, `linux-x64`, and `linux-arm64`.
2. A clean tree gives a clean default run each time. Run: four runs of 3 minutes on cpc with the default properties, three at 1024x768 and one at 390x660. Each run gave exit 0, 0 violations, and 1090 to 1799 states.
3. A clean tree gives a clean run with all nine properties. Run: two runs of 3 minutes on cpc from `/`. Each gave exit 0, 0 violations, and 760 and 860 states.
4. Bombadil has no seed option. Run: `bombadil browser test --help`. A run cannot repeat.
5. A replay finds the first violation, then stops. Run: `--reproduce` two times on one trace. Each replay gave the same first violation, then "reproduction and original test diverged!" and exit 1.
6. A failed headshot of the CDN of Sleeper causes no violation. Run: a custom action added an image that the CDN refuses with 403. No default property fired.
7. The passphrase is the `localStorage` key `cpc.passphrase`, in `packages/analyzer/site/lib/passphrase.ts`. `--cookie` cannot set it. Run: a custom action set the key to `localtest` as the first action, and the run went past the passphrase sheet.
8. No run can call a model when the API has no key. Run: with both keys removed, `POST /clients/cpc/ask` and `POST /clients/cpc/suggestions` gave 503, and `POST /clients/norcal/analyze` gave 500. The Anthropic client raised before it sent a request. The API logs hold 0 lines with `POST https://api.anthropic`.
9. The shell of a session holds both keys. So the command must remove them itself.
10. The default properties do not see an API response of 4xx or 5xx. `noHttpErrorCodes` reads only the status of the page load. Run: the 500 and the 503 responses of fact 8 gave no violation.
11. An extractor can run DOM code. Run: a `TreeWalker`, `checkVisibility`, `getComputedStyle`, `getClientRects`, and `elementFromPoint` each worked in a property.
12. Properties 1 and 2 hold on the clean tree, and fire on a planted text. Run: 2 minutes on cpc gave 0 violations. A control that plants "Score NaN for the front door test" gave exit 2 with both properties.
13. A plain `always` overlap property is wrong. Run: it gave 226 violations, each one a text under the sticky header or a card in motion. The form of property 3 gave 0 violations.
14. Random clicks do not fill the trade form. Run: 3 minutes on norcal from `/analyze/` with Trades open gave 877 states and no `analyze` request. A custom action that follows the steps of the flow "Analyzer" pressed "Grade the Trade" on its first try.
15. Property 4 holds after a failed grade. Run: after the 500 of fact 8, the button "Grading…" went busy for 697 ms, then left the busy state.
16. Property 5 can read a close click. Run: a capture `click` listener that an extractor adds to `document` saw 10 to 32 close clicks per run. Each sheet closed within 3 seconds.
17. cpc has Trades closed, so its `/analyze/` has no form. A norcal build with `BUILD_NOW=2026-11-21T09:55:00-05:00` has the form, as `check:grade-bar` uses.
18. Bombadil runs on the Chromium of Playwright. Run: `CHROME=<the Chrome for Testing binary of chromium-1248>` with `--headless` for 15 seconds on a one-page site gave exit 0.
19. The binary of 0.8.1 has no `viewports` and no `hovers` generator. The manual names both. A run clicks, scrolls, types, goes back and forward, and reloads.
20. The `@tanstack/oracles` trial in `~/repos/4thandgoal-oracles` tests laws of pure functions, such as the cut of a chat turn, in Vitest. A property run tests the built site in a browser. They share no file and no test.

21. Properties 6 to 16 hold on the clean tree, but for property 14. Run: two runs of 3 minutes on cpc from `/` and one on norcal from `/analyze/`, with all candidates. The only violations were of the `h1` property.
22. `/` has no `h1` while the team pick shows. Brian chose on 2026-12-11 that property 14 exempts `/`. The `h1` of the Managers page and of The Race is hidden for one state while it fades in, so property 14 settles.
23. The kept team is the `localStorage` key `cpc.your-team`, in `packages/analyzer/site/lib/your-team.ts`. The front door chip and `section#race-you` of The Race show it.
24. The site shows no negative record and no negative percent. A margin shows as `+10.41`. A box score can be negative: the first build of PR-2 found `-0.2` and `-2.7` in "Your last matchup" on `/`. Brian chose on 2026-12-11 that property 13 does not read a score.
25. With no key, the site shows "The question did not go through. Ask again." after an ask, and "The API did not answer. Try again." after a grade. Neither matches property 16.
26. A property function runs outside the page. It has no `URL` global, so it reads a URL with a regex.
27. The 12 extra properties cost no measured speed. Run: the three runs of fact 21 gave 888 to 1278 states.
28. A property cannot read each API response. Run: `performance.getEntriesByType("resource")` gave status 0 for the grade response of 500. Brian cut the API property on 2026-12-11.
29. Bombadil runs on an instance of `bin/verify launch` with no key. Run: `env -u ANTHROPIC_API_KEY -u TYPESAFE_API_KEY bin/verify launch --client cpc`, then Bombadil for 60 seconds on the site URL of the launch, then `bin/verify cleanup`. It gave exit 0, 453 states, and 0 lines with `POST https://api.anthropic` in `.verify/api.log`. Both ports were free after the cleanup.
30. `startApi` of `e2e/local-api.ts` gives the API the env of its caller, and `buildEnv` gives the build that env too. So a command that removes the keys and sets `BUILD_NOW` in its own env reaches both.

## PR-1: The property run command with the default properties

- [ ] Depends on: none
- [ ] Files: `apps/site/package.json`, `pnpm-lock.yaml`, `bin/verify`, `apps/site/scripts/verify/commands.mjs`, `apps/site/scripts/verify/cli.mjs`, `apps/site/scripts/verify/property-run.mjs`, `apps/site/scripts/verify/property-run.test.mjs`, `apps/site/e2e/property-run-rules.spec.ts`, `apps/site/properties/spec.ts`, `apps/site/playwright.config.ts`, `apps/site/AGENTS.md`, `.claude/plugin/skills/verify/SKILL.md`, `GLOSSARY.md`, `docs/adr/0044-a-property-run-explores-the-site-and-gates-no-pr.md`, `docs/adr/README.md`.
- [ ] Change: Add the exact dev dependency `@antithesishq/bombadil` 0.8.1 and the command `bin/verify property-run --out <folder> [--time <limit>] [--client <slug>] [--start <route>] [--width <px>] [--height <px>] [--build-now <time>]`. The defaults are `3m`, `cpc`, `/`, 1024, and 768. The command takes a slot of `scripts/heavy_run.py`, as `launch` and `smoke` do. It always launches its own instance in a temp folder with `launchCommand`, and stops it at the end, as the smoke run does with no live instance. It never uses the live instance, because that API can hold the keys. It removes `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY` from the env before the launch. It sets `CHROME` to the Chromium of Playwright. `--build-now` sets `BUILD_NOW` of the build. The spec exports the four default properties by name, the default actions, and one first action that keeps the passphrase `localtest`. Add the term "property run" to the glossary, the ADR, the command to `apps/site/AGENTS.md`, and a section "Property run" to the skill `4ag:verify`.
- [ ] Result: One command explores the built site of one client for the time limit. It writes `run.log`, `run.trace`, and `api.log` into the out folder. The command prints one line `violation: <property> at <URL>` per property and URL, then the line `Property run: <N> states, <V> violations`, then each cleanup line. `run.log` holds the same lines. The last line of the command starts with `ok:` and the exit code is 0 with no violation. It starts with `fail:` and the exit code is 1 with a violation. A usage error exits 2. No check and no CI job starts a property run of the site.
- [ ] Unit: `property-run.test.mjs` proves the option parse, the exit 2 with no `--out`, the `--help` text with one real example, and that the env of the launch holds neither key when the shell holds both. `property-run-rules.spec.ts` runs in the project "rules": a temp page that calls `console.error("planted")` when it loads gives exit 1 and the line `violation: noConsoleErrors`. Each run of the spec uses `--exit-on-violation`, so it ends at the first state. `make check-fast` passes.
- [ ] Live:

AT-1: Three property runs of cpc at the desktop size are clean
Flow: none: the test runs a command, and Bombadil picks each action at random, so no recipe of a feature drives it.
When: at the root of the PR worktree, run `bin/verify property-run --out <out>/run-1 --time 3m`. Run it two more times, with `run-2` and `run-3`. Run one at a time. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output of each run shows exit code 0, a last line that starts with `ok:`, and the line `Property run: <N> states, 0 violations`, with N of 500 or more. It also holds one line `port <n> (site): free` and one line `port <n> (API): free`.

AT-2: A property run of cpc at the phone size is clean
Flow: none: the test runs a command, and Bombadil picks each action at random, so no recipe of a feature drives it.
When: at the root of the PR worktree, run `bin/verify property-run --out <out>/run-390 --time 3m --width 390 --height 660`. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output shows exit code 0, a last line that starts with `ok:`, and the line `Property run: <N> states, 0 violations`, with N of 500 or more.

AT-3: A property run calls no model when the shell holds both keys
Flow: none: the test reads the log of the local API of a run, not a page of the site.
When: at the root of the PR worktree, in a shell that holds both keys after `source ~/.secrets`, run `bin/verify property-run --out <out>/run-keys --time 3m`. Never print a key. Then run `grep -c "POST https://api.anthropic" <out>/run-keys/api.log`. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output of the run holds the line `property-run: the API of the run has no model key` and shows exit code 0. The output of the `grep` shows the count 0 and exit code 1.

AT-4: A planted console error gives exit 1 and names the property
Flow: none: the test runs a spec of the Playwright project "rules" on a temp page, not a page of the site.
When: at the root of the PR worktree, run `pnpm --dir apps/site exec playwright test --project=rules property-run-rules`.
Then: the output shows exit code 0, and lists the test of the planted console error as passed. The test asserts exit code 1 and the line `violation: noConsoleErrors`.

- [ ] Perf: Metric: the wall time of `make check-fast` at the root, because the new dependency and the new script test join it. Probe: `time make check-fast`, two runs each on `main` and on the branch, lower value of each. Baseline: measure it on `main` first and record it. It fails when the branch is more than 10 s above the baseline.

## PR-2: The six text properties

- [ ] Depends on: PR-1
- [ ] Files: `apps/site/properties/spec.ts`, `apps/site/properties/text.ts`, `apps/site/properties/text.test.ts`, `apps/site/e2e/property-run-rules.spec.ts`, `apps/site/scripts/verify/property-run.mjs`, `apps/site/AGENTS.md`, `AGENTS.md`, `GLOSSARY.md`.
- [ ] Change: Add properties 1, 2, 13, 14, 15, and 16 of the table in "What changes" to the spec. Each one reads the visible text of the page through one function that a Bun test can call. The command prints one line `properties:` with the name of each property of the run. Add two rows to the rule table of `AGENTS.md`: the copy never says "rival", and the copy never says an internal name, each with its property as the check.
- [ ] Result: A property run checks ten properties in each state. A planted fault of each of the six gives exit 1 and names its property. The two copy rules have a check in the repo, not only a note in agent memory.
- [ ] Unit: A Bun test of each function proves one page that holds the fault and one page that does not. `property-run-rules.spec.ts` gets one temp page per property with a planted fault: the text "Score NaN", the text "another rival", the text "-3 wins", a page with two `h1`, a page at `/2026/week-13/` with the title "Week 12", and the text "TypeError: x is not a function". Each gives exit 1 and the line `violation: <property>`. One more temp page at `/` with no `h1` gives exit 0. `make check-fast` passes.
- [ ] Live:

AT-5: Three property runs of cpc with ten properties are clean
Flow: none: the test runs a command, and Bombadil picks each action at random, so no recipe of a feature drives it.
When: at the root of the PR worktree, run `bin/verify property-run --out <out>/run-1 --time 3m`. Run it two more times, with `run-2` and `run-3`. Run one at a time. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output of each run shows exit code 0, a last line that starts with `ok:`, and the line `Property run: <N> states, 0 violations`, with N of 400 or more. The line `properties:` of each output names ten properties.

AT-6: Each of the six text properties fires on its planted fault
Flow: none: the test runs a spec of the Playwright project "rules" on temp pages, not pages of the site.
When: at the root of the PR worktree, run `pnpm --dir apps/site exec playwright test --project=rules property-run-rules`.
Then: the output shows exit code 0. It lists as passed one test for each planted fault: the "NaN" text, the "rival" text, the negative record, the two `h1`, the wrong week, and the raw error text. It also lists as passed the test of `/` with no `h1`.

- [ ] Perf: Metric: the states of one 3 minute property run of cpc at 1024x768. Probe: the N of the last line of `run.log`. Baseline: measure three runs on the base branch of this PR first. The spike gave 760 to 1406. It fails when a run with ten properties gives under 400 states.

## PR-3: The four layout properties

- [ ] Depends on: PR-2
- [ ] Files: `apps/site/properties/spec.ts`, `apps/site/properties/layout.ts`, `apps/site/properties/layout.test.ts`, `apps/site/e2e/property-run-rules.spec.ts`, `apps/site/e2e/smoke.ts`, `apps/site/AGENTS.md`.
- [ ] Change: Add properties 3, 6, 7, and 8 to the spec, each in the settle form `always(eventually(...).within(3, "seconds"))`. Property 3 uses the overlap rule of `e2e/smoke.ts` and skips a text that `elementFromPoint` does not reach. Property 8 reads the center and four inset corners of each button.
- [ ] Result: A property run checks 14 properties in each state. A planted layout fault that stays gives exit 1 and names its property. A fault that ends within 3 seconds gives no violation.
- [ ] Unit: A Bun test proves the pure part of each function. `property-run-rules.spec.ts` gets one temp page per property with a planted fault: two texts at the same place, a page 2000 px wide, an `img` with a dead `src`, and a button under a fixed block. Each gives exit 1 and the line `violation: <property>`. One more temp page whose two texts overlap for 1 second, then part, gives exit 0. `make check-fast` passes.
- [ ] Live:

AT-7: Three property runs of cpc with 14 properties are clean
Flow: none: the test runs a command, and Bombadil picks each action at random, so no recipe of a feature drives it.
When: at the root of the PR worktree, run `bin/verify property-run --out <out>/run-1 --time 3m`. Run it two more times, with `run-2` and `run-3`. Run one at a time. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output of each run shows exit code 0, a last line that starts with `ok:`, and the line `Property run: <N> states, 0 violations`, with N of 400 or more. The line `properties:` of each output names 14 properties.

AT-8: Each of the four layout properties fires on its planted fault
Flow: none: the test runs a spec of the Playwright project "rules" on temp pages, not pages of the site.
When: at the root of the PR worktree, run `pnpm --dir apps/site exec playwright test --project=rules property-run-rules`.
Then: the output shows exit code 0. It lists as passed one test for each planted fault: the overlap, the wide page, the broken image, and the covered button. It also lists as passed the test of the overlap that ends after 1 second.

- [ ] Perf: Metric: the states of one 3 minute property run of cpc at 1024x768. Probe: the N of the last line of `run.log`. Baseline: measure three runs on the base branch of this PR first. The spike gave 760 to 1406. It fails when a run with 14 properties gives under 400 states.

## PR-4: The six state properties

- [ ] Depends on: PR-3
- [ ] Files: `apps/site/properties/spec.ts`, `apps/site/properties/state.ts`, `apps/site/properties/state.test.ts`, `apps/site/properties/grade.ts`, `apps/site/e2e/property-run-rules.spec.ts`, `apps/site/scripts/verify/property-run.mjs`, `apps/site/AGENTS.md`.
- [ ] Change: Add properties 4, 5, 9, 10, 11, and 12 to the spec. Property 5 reads a close click through a capture `click` listener that an extractor adds to `document`. Property 9 reads the key `cpc.your-team`, the front door chip, and `section#race-you`. Add the option `--grade`: its run adds one action that fills a two-team trade by the recipe of the feature "Analyzer" in `.claude/plugin/skills/verify/features/analyzer.md` and presses "Grade the Trade".
- [ ] Result: A property run checks 20 properties in each state. A planted state fault gives exit 1 and names its property. A run with `--grade` grades a trade, so property 4 sees the Grade button.
- [ ] Unit: A Bun test proves the pure part of each function. `property-run-rules.spec.ts` gets one temp site per property with a planted fault: a button that keeps `aria-busy="true"`, a dialog whose "Close" does nothing, a page that shows a team other than the kept team, a page that drops the kept team on a reload, two open dialogs, and a link whose page replaces the history entry. Each gives exit 1 and the line `violation: <property>`. `make check-fast` passes.
- [ ] Live:

AT-9: Three property runs of cpc with 20 properties are clean
Flow: none: the test runs a command, and Bombadil picks each action at random, so no recipe of a feature drives it.
When: at the root of the PR worktree, run `bin/verify property-run --out <out>/run-1 --time 3m`. Run it two more times, with `run-2` and `run-3`. Run one at a time. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output of each run shows exit code 0, a last line that starts with `ok:`, and the line `Property run: <N> states, 0 violations`, with N of 400 or more. The line `properties:` of each output names 20 properties.

AT-10: A property run of norcal grades a trade, and the Grade button leaves its busy state
Flow: none: the test runs a command. The action of `--grade` follows the recipe of the feature "Analyzer", and the other actions are random.
When: at the root of the PR worktree, run `bin/verify property-run --out <out>/run-grade --time 3m --client norcal --start /analyze/ --build-now 2026-11-21T09:55:00-05:00 --grade`. Then run `grep -c "POST /clients/norcal/analyze" <out>/run-grade/api.log`, then `grep -c "POST https://api.anthropic" <out>/run-grade/api.log`. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Do not commit it.
Then: the output of the run shows exit code 0 and the line `Property run: <N> states, 0 violations`. The output of the first `grep` shows a count of 1 or more. The output of the second `grep` shows the count 0.

AT-11: Each of the six state properties fires on its planted fault
Flow: none: the test runs a spec of the Playwright project "rules" on temp pages, not pages of the site.
When: at the root of the PR worktree, run `pnpm --dir apps/site exec playwright test --project=rules property-run-rules`.
Then: the output shows exit code 0. It lists as passed one test for each planted fault: the busy button, the sheet that stays open, the wrong team, the team lost on a reload, the two dialogs, and the Back that does not return.

- [ ] Perf: Metric: the states of one 3 minute property run of cpc at 1024x768. Probe: the N of the last line of `run.log`. Baseline: measure three runs on the base branch of this PR first. The spike gave 760 to 1406. It fails when a run with 20 properties gives under 400 states.

## What stays unproven

1. A clean run each time, over many runs. The spike gave nine runs of 3 minutes, each clean but for the `h1` property before its exemption. That is too few to make a property run a PR gate. A later plan decides the gate, from the runs of real PRs.
2. A real UI bug that a property run finds. Each spike run of the clean tree was clean. Only planted faults fired.
3. The Linux binary and the Chromium of Playwright in CI. Fact 18 ran on macOS. The first CI run of PR-1 shows it, because the project "rules" runs `property-run-rules.spec.ts`.
4. An API response of 4xx or 5xx. No property reads it. Brian cut that property, because Bombadil reads status 0 for some responses (fact 28). The smoke run fails on each such response of its flows.
5. WebKit, touch, and a real phone. Bombadil drives Chromium with a mouse only. The 390x660 run of AT-2 sets a size, not a device.
6. The answer states of the front door and of the grade. A run with no key sees only the wait state and the error state of each.
7. norcal after its Lock of 2026-12-15. AT-10 sets `--build-now` before the Lock, as `check:grade-bar` does.
8. The text properties on each old week. A run opens the pages that random clicks reach, not each page.
9. A title for the team pick of the front door. Property 14 exempts `/`. A title there is a separate `4ag:fix`, if Brian wants it.
10. Each planted fault of PR-4 in a temp site. The spike proved each state property only on the clean tree.
11. The evidence holds no trace. A trace is 20 to 30 MB, so each test keeps it outside the repo. A violation in a later run needs its trace kept by hand.

## Comments
