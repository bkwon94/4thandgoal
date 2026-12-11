# Verify feature map

Status: in-progress
Outcome: The repo has the skill `4ag:verify`, built to the pstack skill `create-verification-skill`, with a feature map and one CLI that drives the app with one command per user action, so that an agent can prove each feature the way a person uses it, with no doubt about how to drive the app.

## What changes

Today the skill `verify` has a flow list and a smoke run. It has no feature map, no Doctor, and no way to drive one user action. Each smoke run and each evidence run builds the client again.

Three parts change:

1. **The CLI.** `bin/verify` is the one CLI of the skill. `verify launch` builds one client and keeps a site server and a local API alive. `verify doctor` checks that instance and changes nothing. `verify browser <action>` sends one user action to a page that stays open between calls. `verify run` records a terminal command. `verify cleanup` stops only what the CLI started.
2. **The skill and the feature map.** The skill moves to `.claude/plugin/skills/verify/`, so its name is `4ag:verify`. It gets the sections Launch, Doctor, Drive, Evidence, Cleanup, and Helpers. The folder `features/` holds the feature map: `README.md` and one file per feature, in the exact shape of `<pstack>/skills/create-verification-skill/references/feature-map-example/`. `verify map check` fails on a break of that shape. `verify map drive <feature>` runs each command of a recipe in order, with no agent.
3. **The smoke run.** The map becomes the one source of each journey. The smoke run drives the recipe of each feature that the diff picks, at each smoke size, with the failure causes that it has today. The flow list loses its steps and becomes the pick list `pick.json`: the name of each feature, its globs, and the flags `claude` and `layout`. The smoke run stays the automatic gate of `4ag:build` and `4ag:fix`, before each PR.
4. **The flow.** `4ag:build` and `4ag:fix` call the smoke run, the pick, and the evidence run through the CLI. A run uses the live instance when Doctor is green, so it builds nothing. A PR that changes a feature changes its feature file in the same PR.
5. **The evidence.** The drive of the agent is the proof, as `create-verification-skill` says. The builder drives each site test with `bin/verify browser` commands, one per user action, and the CLI records the session. The record and its proof files are the evidence that the Judge reads. The evidence run with its `steps.json` files goes away.

The evidence follows the proof standards of `create-verification-skill` and of its feature map example:

- It shows the real user path, and each action with the state after it, not only the last screen.
- A proof of the site has an ARIA snapshot and a shot that shows the name of the league.
- A proof of a terminal command has the command, the stdout, the stderr, and the exit code.
- Each record names the sub-feature id and the entry point that it used.
- A path that the data cannot reach gets a record with the tried command and the unmet precondition. It is never a pass through a different path.
- Cleanup never removes a proof file.

The CLI makes each next step clear, in these ways:

- Each command and each subcommand has `--help` with one real example of this repo.
- An unknown command or flag exits 2, and prints the nearest name and the usage line.
- A failed browser action exits 1 in 5 s or less, and prints the error and the ARIA snapshot of the page, so the agent sees each handle it can use.
- A command with a missing precondition exits 2, and its last line names the command that fixes it, such as `next: bin/verify launch`.
- The last line of each command starts with `ok:` or `fail:`.
- A handle is a role and an accessible name. `--selector` takes a Playwright selector when no role fits.

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The CLI `verify` drives a live instance | none | Brian reads it: the CLI sets how each later proof runs |
| PR-2 | The skill `4ag:verify` and its feature map | PR-1 | Brian reads it: the map is the source of each later proof |
| PR-3 | The smoke run drives the map | PR-2 | Brian reads it: it changes the gate of `4ag:build` and `4ag:fix` |
| PR-4 | The drive of the agent is the evidence | PR-3 | Brian reads it: it changes what the Judge reads |

## Proven before this plan

A throwaway prototype ran in the worktree, on the code of `main` at b79df4e4, with Node 24.13.1 and `@playwright/test` 1.64.1. Each file of it is deleted. Its notes and evidence are in the scratchpad of the plan session.

1. Baseline: the smoke run of the one flow "Power rankings" takes 25.9 s. Run: `pnpm --dir apps/site smoke --out <dir> "Power rankings"`. Its log says `build cpc: 11.6 s` and `Smoke run: 1 flow, 1 passed, 0 failed`. Each smoke run does one build.
2. An instance stays alive after its command exits. Run: a launch script built `cpc`, then started the site server and the API of `make -C apps/api api-evidence` as detached processes, each on a free port. Launch took 6.5 s to 9.3 s with a warm `.next`. Three drives of "Power rankings" in WebKit at 390x660 took 4.4 s, 4.3 s, and 3.9 s, with no build.
3. A read-only Doctor sees a dead instance. Run: 7 of 7 checks passed on the live instance. After a kill of the API process group, Doctor exited 1 with 3 FAIL lines.
4. A second launch in the same checkout breaks the first instance, and that Doctor did not see it. Both builds write the one `apps/site/out/`. After the second launch, the first server served a build that calls the API of the second. So the CLI serves a copy of `out/` in the instance folder, Doctor checks that the served code holds the API URL of the instance, and one checkout has one instance.
5. Cleanup keeps the evidence. Run: cleanup took 0.75 s, both ports were free, both processes were gone, and each evidence file still existed.
6. A plain Node 24 script can call the code of `apps/site/e2e/smoke.ts` and `evidence.ts` with a resolve hook of about 15 lines, loaded with `node --import`. With no hook, the import fails with `ERR_MODULE_NOT_FOUND` for `e2e/evidence`, because the imports have no file extension. The hook needs no change to a file of `e2e/`, and no new package.
7. `ariaSnapshot` of Playwright works in WebKit and in Chromium. The snapshot of the power rankings page has 66 lines, with `heading "The Ladder" [level=2]` and `tab "Week 13" [selected]`.
8. Baseline: one evidence run of one test on `main` takes 32.6 s, with one build of 13.7 s. Run: `pnpm --dir apps/site evidence <slug> AT-1` with one `expect` step on `/rankings/` at 375 px. Its log says `build cpc: 13.7 s` and `1 shot in 3.0 s`. The temp folder of the run is deleted.
9. A page keeps its state between CLI calls. Run: a detached process held one WebKit page at 390x660 and took one action per call on a local port. The five steps of the flow "Passphrase" passed, one call per step, and the focus check of the last step passed. The same run passed in Chromium. A call takes 0.35 s to 0.56 s. A call with no open session exits 2.
10. Three faults of the prototype that the CLI must not have: a failed action waited 10.4 s before it printed the snapshot, the browser process stayed alive after the cleanup of the instance, and the click on Skip of the Tour took 2.2 s.

## PR-1: The CLI `verify` drives a live instance

- [ ] Depends on: none
- [ ] Files: `bin/verify`, `apps/site/scripts/verify.mjs`, new files under `apps/site/scripts/verify/`, `apps/site/e2e/verify-rules.spec.ts`, `apps/site/playwright.config.ts`, `apps/site/AGENTS.md`, `.gitignore`.
- [ ] Change: Add the CLI with the commands `launch`, `doctor`, `browser`, `run`, `cleanup`, and `help`. `browser` has the actions `open`, `click`, `fill`, `press`, `scroll`, `expect`, `snapshot`, `screenshot`, and `close`. The instance folder is `.verify/` at the root of the checkout, and git ignores it. The CLI reuses the code of `e2e/smoke.ts`, `e2e/evidence.ts`, `e2e/serve.ts`, and `e2e/local-api.ts`. `run` writes the command, the stdout, the stderr, and the exit code to `output.txt`. It does not replace the smoke run or the evidence run.
- [ ] Result: An agent launches `cpc` one time, then sends one user action per command to a page that stays open, and each failed command says what to run next.
- [ ] Unit: Bun tests of the argument parse, the nearest-name message, the instance file, and each Doctor check. Tests in the Playwright project `rules` of the launch, a browser session in WebKit and in Chromium, a failed action, a second launch, and the cleanup. `make check-fast` passes.
- [ ] Live:

AT-1: A launch gives a live instance of cpc, and Doctor is green
Flow: none: the test drives the CLI, not a flow of the smoke run.
When: in the PR worktree, run `bin/verify launch --client cpc`, then `bin/verify doctor`.
Then: the last line of the launch starts with `ok:` and names the site URL and the API URL. Doctor prints one line per check, for the site process, the API process, the owner of each port, a cpc page of the site, the health of the API, the API URL in the served code, and the source of the build. Each line starts with `ok`, and the exit code is 0.

AT-2: One command per step drives the passphrase sheet of cpc on a phone
Flow: Front door
When: with the instance of AT-1, run `bin/verify browser open / --size phone`. Then send each of the five steps of the flow "Passphrase" as one `bin/verify browser click` or `bin/verify browser expect` command, by role and name. Then run `bin/verify browser snapshot --aria --path <evidence>/sheet.aria.txt` and `bin/verify browser screenshot --path <evidence>/sheet.png`.
Then: each command exits 0, and its last line starts with `ok:`. The snapshot file holds the dialog "What is the league passphrase?" and the textbox "League passphrase". The shot is 390 px wide and shows the sheet with that field.

AT-3: A failed action says what the page holds, and a missing session names the next command
Flow: none: the test drives the CLI, not a flow of the smoke run.
When: with the open page of AT-2, run `bin/verify browser click --role button --name "No such button"`, with `time` before it. Then run `bin/verify browser close`, then `bin/verify browser expect --role dialog`. Then run `bin/verify brwser open /`.
Then: the failed click exits 1 in 5 s or less, its output holds the ARIA snapshot of the page with the dialog "What is the league passphrase?", and its last line starts with `fail:`. The expect after the close exits 2, and its last line is `next: bin/verify browser open <route>`. The misspelled command exits 2 and names `browser`.

AT-4: Doctor is red on a dead API and on a changed source, and a second launch stops
Flow: none: the test drives the CLI, not a flow of the smoke run.
When: with the instance of AT-1, run `bin/verify launch --client cpc` again. Then add one blank line to `apps/site/src/app/page.tsx`, run `bin/verify doctor`, and restore the file. Then stop the API process group that `.verify/instance.json` names, and run `bin/verify doctor`.
Then: the second launch exits 2, starts no build, and names `bin/verify cleanup`. The first Doctor exits 1 with a `fail` line for the source of the build. The second Doctor exits 1 with a `fail` line for the API process and for its port.

AT-5: Cleanup stops each process of the instance and keeps the evidence
Flow: none: the test drives the CLI, not a flow of the smoke run.
When: launch again, open a page with `bin/verify browser open /rankings/`, write a shot to `<evidence>/ladder.png`, then run `bin/verify cleanup`. Then run `bin/verify doctor` and `ls <evidence>`.
Then: the cleanup prints one line per stopped process, for the site, the API, and the browser, and one line per port that says `free`. Doctor exits 2 with `next: bin/verify launch`. `ladder.png` still exists.

AT-6: A terminal command becomes an evidence file
Flow: none: the test drives the CLI, not a flow of the smoke run.
When: run `bin/verify run --out <evidence>/help -- make -C apps/pipeline help`. Then run `bin/verify run --out <evidence>/false -- false`.
Then: `<evidence>/help/output.txt` starts with the line `$ make -C apps/pipeline help`, holds the line of the target `page-json`, and ends with `exit code: 0`. The second command exits 1, and its `output.txt` ends with `exit code: 1`.

- [ ] Perf: Metric: the count of builds for three drives of one page. Probe: a test of the project `rules` launches one instance, opens and closes a browser session three times, and counts the build lines of the launch log. Baseline on `main`: 3 builds, one per smoke run, each 11.6 s. It fails above 1.

## PR-2: The skill `4ag:verify` and its feature map

- [ ] Depends on: PR-1
- [ ] Files: `.claude/plugin/skills/verify/SKILL.md`, `.claude/plugin/skills/verify/flows.json`, `.claude/plugin/skills/verify/features/README.md` and one file per feature, `apps/site/scripts/verify/` for `map check`, `map drive`, and `features`, each file that names the old path `.claude/skills/verify/` (`apps/site/e2e/smoke.spec.ts`, `apps/site/e2e/smoke-rules.spec.ts`, `apps/site/scripts/flow-pick.mjs` and its test, `scripts/plan_file_rule.py` and its test, `scripts/test_select_rule.py`, `.claude/plugin/skills/plan/SKILL.md`, `.claude/plugin/skills/build/SKILL.md`, `docs/agents/issue-tracker.md`, `apps/site/AGENTS.md`), `AGENTS.md`, `GLOSSARY.md`, `docs/adr/0043-*.md`. Delete `.claude/skills/verify/` and the link `.agents/skills/verify`.
- [ ] Change: Write the skill with the sections Launch, Doctor, Drive, Evidence, Cleanup, and Helpers, each with the real commands of PR-1 and the proof standards of `create-verification-skill`. Seed the feature map with eight features: the front door, the week report, the managers, the analyzer, the power rankings, the midseason report, The Race, and the weekly build of the pipeline. Each file follows the feature entry contract exactly: the H1, one paragraph, then the four H2s `Sub-features`, `How to get to it (user POV)`, `Driving it with verify`, and `Gotchas`, in that order. The README has the sections `Baseline preconditions`, `Driving conventions`, `Proof and skip reporting`, `Feature entry contract`, and `Features`. Run each recipe on the live app before you write it down. A journey that the data cannot reach goes in `Gotchas` with its reason, and stays as written. Add `verify map check`, `verify map drive`, and `verify features`. `map drive <feature>` reads each bullet of the recipe, runs its `bin/verify` commands in order on the live instance, and stops at the first failed command with the label of its bullet. A bullet is for a script and for an agent, so it holds no step that needs judgment. A label can end with one condition, `(Trades open)` or `(Trades closed)`. `map drive` skips a bullet whose condition differs from the build of the instance, and prints one `skipped:` line with the condition. `map check` rejects a bullet that `map drive` cannot run. Add the rule and its check to the table of `AGENTS.md`. The skill names `/pstack:maintain-verification-skill` as its upkeep.
- [ ] Result: An agent that reads only `4ag:verify` and one feature file can launch the app, drive that feature from each entry point, and show the proof.
- [ ] Unit: Bun tests of `map check` on fixture maps, one per offense: a missing H2, a wrong order of the H2s, an extra H2, no `Preconditions:`, a bullet with no `verify` command, a command or a flag that the CLI does not have, a README link to no file, a feature file with no README entry, and a flow of `flows.json` that no feature file names. Tests of `map drive` in the project `rules`, on a fixture map: a green recipe, a failed bullet, and a skipped bullet. One test runs `map check` on the real map. The tests of the flow pick and of `plan_file_rule.py` pass at the new path. `make check-fast` passes.
- [ ] Live:

AT-7: The check of the map passes on the real map and fails on a broken copy
Flow: none: the test drives the CLI, not a flow of the smoke run.
When: in the PR worktree, run `bin/verify map check`, then `bin/verify features`. Then copy the skill folder to a temp folder, delete the heading `## Gotchas` of `features/power-rankings.md` in the copy, and run `bin/verify map check --map <copy>/features`.
Then: the first check prints `ok: 8 features, 0 offenses` and exits 0. `features` lists eight features, each with its file and its sub-feature ids. The check of the copy exits 1 and names `power-rankings.md` and the missing heading `Gotchas`.

AT-8: A fresh session with only the skill proves the power rankings of cpc
Flow: Power rankings
When: in the PR worktree, with no live instance, run `env -u ANTHROPIC_API_KEY claude -p --plugin-dir .claude/plugin "/4ag:verify Prove the feature power-rankings of cpc. Put the proof in <evidence>."` and save its output as `session.txt`. Then run `bin/verify doctor` and `ls -R <evidence>`.
Then: `session.txt` shows a launch, a green Doctor, each bullet of the recipe of `features/power-rankings.md`, and a cleanup. The proof holds an ARIA snapshot with `heading "The Ladder"` and a tab `Week 13` that is selected, and a shot of that page at 390 px. After the session, Doctor exits 2 with `next: bin/verify launch`, and the proof files still exist.

AT-9: A script runs the recipe of each site feature on cpc as written
Flow: Front door
When: source `~/.secrets`, print no key, and launch cpc. For each of the seven site features, run `bin/verify map drive <feature> --out <evidence>/<feature>`, and save its output as `<evidence>/<feature>/session.txt`.
Then: each of the seven `session.txt` files has one `ok:` or `skipped:` line per bullet, no `fail:` line, and a last line that starts with `ok:`. The analyzer file shows `skipped:` lines with `Trades open`, and its proof shows "The trade deadline has passed. Trades open again next season.". The front door proof shows one answer marked Checked.

AT-10: The recipe of the weekly build rebuilds the page data of cpc week 13
Flow: none: the test runs commands of the pipeline, not a page of the site.
When: run `bin/verify map drive weekly-build --out <evidence>`. Its recipe rebuilds cpc week 13 with `bin/verify run -- make -C apps/pipeline facts CLIENT=cpc WEEK=13`, then `page-json`. Do not commit the output. Then run `git checkout -- clients/`.
Then: each `output.txt` ends with `exit code: 0`, and the proof names `clients/cpc/build/2026/week-13/page.json` and its week number 13.

AT-11: The plan rule and the flow pick read the flow list at its new path
Flow: none: the test runs two scripts, not a page of the site.
When: run `python3 scripts/plan_file_rule.py`, then `pnpm --dir apps/site pick apps/site/src/app/_routes/rankings/page.tsx`, then `ls .claude/skills/verify .agents/skills/verify`.
Then: the rule prints nothing and exits 0. The pick prints `Power rankings`. `ls` says that neither path exists.

- [ ] Perf: n/a: the PR adds text and one check that reads nine markdown files and one JSON file.

## PR-3: The smoke run drives the map

- [ ] Depends on: PR-2
- [ ] Files: `apps/site/scripts/verify.mjs` and `apps/site/scripts/verify/`, `apps/site/scripts/smoke.mjs`, `apps/site/scripts/flow-pick.mjs` and its test, `apps/site/e2e/smoke.ts`, `apps/site/e2e/smoke.spec.ts`, `apps/site/e2e/smoke-rules.spec.ts`, `apps/site/package.json`, `.claude/plugin/skills/verify/pick.json` in place of `flows.json`, `.claude/plugin/skills/verify/SKILL.md`, each feature file that needs a bullet of a deleted step, `scripts/plan_file_rule.py` and its test, `.claude/plugin/skills/plan/SKILL.md`, `.claude/plugin/skills/build/SKILL.md`, `.claude/plugin/skills/build/fix-round.md`, `.claude/plugin/skills/fix/SKILL.md`, `scripts/test_skill_smoke.py`, `docs/agents/issue-tracker.md`, `GLOSSARY.md`, `apps/site/AGENTS.md`.
- [ ] Change: Add the commands `verify pick` and `verify smoke`, and remove the pnpm scripts `pick` and `smoke`. The smoke run drives the recipe of each picked feature with the code of `map drive`, at each smoke size of today, and it keeps each failure cause of today: a console error, an API response of 4xx or 5xx, an overlap, and a foreign local call. Replace `flows.json` with `pick.json`, which holds no steps. Before you delete a step list, check that a bullet of the feature file covers each of its steps. Remove `--steps` and `closedSteps`: a change adds a bullet to the feature file, and a condition of a label replaces `closedSteps`. The `Flow:` line of a plan test names a feature of `pick.json`. The names "Front door", "Week report", and "Power rankings" stay, because tracked plan files name them. A smoke run uses the live instance when Doctor is green for its client. Otherwise it launches its own instance and stops it at the end. Add one step to the builder brief of `4ag:build`: change the feature file of each feature that the section changes. Change the smoke steps of `4ag:build` and `4ag:fix` to the CLI.
- [ ] Result: The map is the one source of each journey. Each build and each fix drives the recipes of the features that its diff picks, with no agent, before the PR. A second run on a live instance starts no build.
- [ ] Unit: Change the tests of `smoke-rules.spec.ts` to recipes: each failure cause, each size, a flow that calls Claude runs one time, and a skipped bullet. A test fails on a key `steps` in `pick.json`, and on a feature of `pick.json` with no feature file. Change `scripts/test_skill_smoke.py` and the tests of `plan_file_rule.py` and of the pick. Add a test that no skill file and no AGENTS.md names `pnpm --dir apps/site smoke` or `pick`. Tests of the project `rules`: a run with a green instance starts no build, and a run with a red Doctor launches its own instance and leaves the red one alone. `make check-fast` passes.
- [ ] Live:

AT-12: The smoke run drives the recipe of the power rankings at each size
Flow: Power rankings
When: in the PR worktree, with no live instance, run `bin/verify pick apps/site/src/app/_routes/rankings/page.tsx`, then `bin/verify smoke --out <evidence>/smoke "Power rankings"`, then `bin/verify doctor`.
Then: the pick prints `Power rankings`. `smoke.log` has one line per bullet of `features/power-rankings.md` for WebKit at 390x660 and for Chromium at 1280x800, each with the label of the bullet. Its last line is `Smoke run: 1 feature, 1 passed, 0 failed`, and the folder holds the shots at 390 px and 1280 px. Doctor exits 2, because the run stopped its own instance.

AT-13: A run on a live instance starts no build
Flow: Power rankings
When: run `bin/verify launch --client cpc`. Then run `bin/verify smoke --out <evidence>/smoke-live "Power rankings"` two times, and save the output of each run. Then run `bin/verify doctor` and `bin/verify cleanup`.
Then: each output says that the run uses the live instance and holds no line `build cpc:`. Each run ends with `Smoke run: 1 feature, 1 passed, 0 failed`. Doctor is green after both runs.

AT-14: The smoke steps of the build and the fix name the CLI
Flow: none: the test reads skill text, not a page of the site.
When: run `rg -n "pnpm (--dir apps/site )?(smoke|pick)\b" .claude apps/site/AGENTS.md AGENTS.md docs/agents`, then `python3 -m unittest scripts/test_skill_smoke.py` from the root, then `rg -n "bin/verify (pick|smoke)" .claude/plugin/skills/build/SKILL.md .claude/plugin/skills/fix/SKILL.md`.
Then: the first search finds no line. The tests pass. The last search shows `bin/verify pick` and `bin/verify smoke` in both skills.

AT-15: The map is the one source of the steps, and a condition skips a bullet
Flow: none: the test reads the pick list and one log, and its smoke run has its own command.
When: run `ls .claude/plugin/skills/verify`, then `rg -n '"steps"|closedSteps' .claude/plugin/skills/verify apps/site/scripts apps/site/e2e/smoke.ts`. Then run `bin/verify smoke --out <evidence>/analyzer Analyzer` on cpc, where Trades are closed.
Then: the folder holds `pick.json` and no `flows.json`. The search finds no line. `smoke.log` has a `skipped:` line with `Trades open` for each bullet of the grade, an `ok:` line for the bullet that expects "The trade deadline has passed. Trades open again next season.", and the last line `Smoke run: 1 feature, 1 passed, 0 failed`.

AT-16: A recipe that the app does not match makes the smoke run red
Flow: none: the test runs the smoke run on a broken copy of the map.
When: copy the skill folder to a temp folder. In `features/power-rankings.md` of the copy, change the name "The Ladder" to "The Stairs" in one command. Run `bin/verify smoke --map <copy>/features --out <evidence>/red "Power rankings"`.
Then: the run exits 1. `smoke.log` names the feature, the label of the bullet, and the size, and holds the ARIA snapshot of the page with `heading "The Ladder"`. Its last line is `Smoke run: 1 feature, 0 passed, 1 failed`.

- [ ] Perf: Metric: the count of builds of a smoke run of "Power rankings" on a green instance. Probe: a test of the project `rules` launches one instance, runs the smoke run, and counts the build lines of its output. Baseline on `main`: 1 build per run, 11.6 s of a run of 25.9 s. It fails above 0.

## PR-4: The drive of the agent is the evidence

- [ ] Depends on: PR-3
- [ ] Files: `apps/site/scripts/verify/`, `apps/site/e2e/verify-rules.spec.ts`, `apps/site/e2e/evidence.ts`, `apps/site/e2e/evidence-rules.spec.ts`, `apps/site/package.json`, `apps/site/playwright.config.ts`, `apps/site/scripts/flow-pick.mjs`, `.claude/plugin/skills/verify/SKILL.md`, `.claude/plugin/skills/verify/features/README.md`, `.claude/plugin/skills/build/SKILL.md`, `.claude/plugin/skills/build/fix-round.md`, `.claude/plugin/skills/babysit/SKILL.md`, `.claude/plugin/skills/plan/SKILL.md`, `scripts/test_skill_smoke.py`, `docs/agents/issue-tracker.md`, `GLOSSARY.md`, `apps/site/AGENTS.md`. Delete `apps/site/scripts/evidence.mjs` and `apps/site/e2e/evidence.spec.ts`.
- [ ] Change: Add the options `--record <folder>`, `--feature <sub-feature id>`, `--entry <entry point>`, and `--theme` to `verify browser open`, and `--full` to `verify browser screenshot`. A recorded session writes `session.txt` in the folder. Its first line is the open command, then the sub-feature id and the entry point. Each later command adds its `$` line and its result line. A failed command adds the ARIA snapshot of the page. Add `verify browser note --unreachable <unmet precondition>`, which adds one `unreachable:` line after a failed command. `map check` gives the valid sub-feature ids. Remove the evidence run: the pnpm script `evidence`, its spec, and the code of `e2e/evidence.ts` that only a round used. Keep the shot code. Change the builder brief of `4ag:build` and the fix round: launch one time, find each handle with `bin/verify browser snapshot`, drive each site test with a recorded session, write an ARIA snapshot and a shot for each value of the Then line, record a `Flow: none` test with `bin/verify run`, and run `bin/verify cleanup` at the end. Change the Judge brief: it reads `session.txt` and the proof files, and it gives BLOCKED to a test whose record has an `unreachable:` line. Write the proof standards in the Evidence section of the skill and in `Proof and skip reporting` of the README of the map. Change the plan skill: a site test names a feature and a size.
- [ ] Result: The Judge reads the commands that the agent ran, each with the state after it, in the form that the pstack skill sets. No test has a `steps.json` file.
- [ ] Unit: Tests in the project `rules`: a recorded session writes each line of `session.txt`, a failed command writes the snapshot, the note writes the `unreachable:` line, an unknown sub-feature id exits 2 and lists the ids of the feature, and `--full` gives a shot of the whole page. Change `scripts/test_skill_smoke.py`: the builder brief names `--record`, the Judge brief names `session.txt` and the BLOCKED rule, and no skill names `steps.json`. `make check-fast` passes.
- [ ] Live:

AT-17: A recorded drive of the power rankings of cpc is a full proof
Flow: Power rankings
When: in the PR worktree, launch cpc. Run `bin/verify browser open /rankings/ --size phone --record <evidence> --feature <id> --entry "the route /rankings/"`, with a sub-feature id of `features/power-rankings.md`. Then click the tab "Week 12" by role and name, run an `expect` on the tab panel "Week 12", write `week-12.aria.txt` and `week-12.png`, and close the session.
Then: the first line of `session.txt` starts with `$ bin/verify browser open /rankings/`. The file names the sub-feature id and the entry point. It has one `$` line per command, each with an `ok:` line after it. `week-12.aria.txt` holds `tab "Week 12" [selected]`. `week-12.aria.txt` holds the name "Cornerstone Fantasy Football League". The shot is at the phone size, 1170 pixels wide, and shows the logo of the league in the banner and the ladder of week 12.

AT-18: A session takes a full-page shot of the week 13 report of cpc at the desktop size in the dark theme
Flow: Week report
When: with the instance of AT-17, run `bin/verify browser open /2026/week-13/ --size desktop --theme dark --record <evidence> --feature <id> --entry "the route of the week"`, with a sub-feature id of the week report. Then run `bin/verify browser screenshot --full --path <evidence>/week-13.png`, and close the session.
Then: `week-13.png` is 1280 px wide and more than 800 px tall. It shows the dark theme, the title "Week 13", and the Standings chapter.

AT-19: A path that the data cannot reach gets an unreachable record, not a pass
Flow: Analyzer
When: with the instance of AT-17, where Trades are closed in cpc, open a recorded session on `/analyze/` with the sub-feature id of the grade. Run `bin/verify browser click --role button --name "Grade the Trade"`. Then run `bin/verify browser note --unreachable "Trades are closed in cpc"`, and close the session.
Then: the click exits 1. `session.txt` holds the failed command, the ARIA snapshot with "The trade deadline has passed. Trades open again next season.", and the line `unreachable: Trades are closed in cpc`. The file has no `ok:` line for the click.

AT-20: The evidence run is gone, and the skills name the recorded session
Flow: none: the test reads skill text and file names, not a page of the site.
When: run `ls apps/site/scripts/evidence.mjs apps/site/e2e/evidence.spec.ts`, then `rg -n "steps\.json|pnpm (--dir apps/site )?evidence" .claude/plugin apps/site/AGENTS.md AGENTS.md docs/agents/issue-tracker.md`, then `python3 -m unittest scripts/test_skill_smoke.py` from the root, then `rg -n "session.txt|--record|unreachable" .claude/plugin/skills/build/SKILL.md`.
Then: `ls` says that neither file exists. The first search finds no line. The tests pass. The last search shows `--record` in the builder brief, and `session.txt` and the BLOCKED rule of `unreachable:` in the Judge brief.

- [ ] Perf: Metric: the count of builds for the evidence of two site tests. Probe: a test of the project `rules` launches one instance, records two sessions, and counts the build lines of the launch log. Baseline on `main`: 2 builds, one per evidence run, each 13.7 s of a run of 32.6 s. It fails above 1.

## What stays unproven

1. A full pass of `/pstack:maintain-verification-skill` on the map. AT-8 and AT-9 drive each site feature one time. The upkeep pass runs after the merge.
2. A real iPhone. The CLI drives iPhone WebKit at 390x660, not a real phone.
3. Two instances in two worktrees at the same time. The prototype used free ports only, and it ran one worktree.
4. A browser session that stays idle for a long time. The prototype held a page for some minutes.
5. The full weekly build with the live fetch and the writer. AT-10 rebuilds a saved week, with no call to Sleeper or to Claude.
6. The API alone. The map covers each API route through the site feature that calls it.
7. The first real `4ag:build` on the new builder brief. AT-14 checks the text, and the next plan feature gives the run.
8. The time of a full smoke run on recipes. A recipe has more commands than a step list of today. No run measured all features at all sizes.
9. One recipe at four sizes. A bullet by role and name can differ between a phone and a desktop. The build finds each such bullet, and AT-12 covers one feature.
10. The first real Judge on a session record. AT-20 checks the text of the Judge brief. The next plan feature gives the run.
11. The scroll pass of the evidence run of today, which shows each revealed section before a shot. `--full` must give the same shot. AT-18 covers one page.
12. The old evidence folders under `.scratch/`. They keep their `steps.json` files as records, and no command reads them after PR-4.

## Comments
