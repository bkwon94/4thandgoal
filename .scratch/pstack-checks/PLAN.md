# pstack checks

Status: in-progress
Outcome: The repo gets the checks that the pstack draft left open, a comment step in each build, and shorter agent text, so that checks in code hold the rules and not agent text.

## What changes

The draft `.scratch/pstack/DRAFT.md` has open work in its steps 6, 7, and 8, and in its goal 3. Step 9, the formal verification spike, is out of this plan by the word of Brian on 2026-12-12. Step 10 is done.

Eight PRs do the repo work. Each one is independent and branches from `main`. The lint on comments merged before this plan, in #202 and #203, so no PR here adds one.

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | Pyright checks the whole source of each Python member | none | none: it widens a check that exists, and changes no output |
| PR-2 | A dead code check of the Python source with vulture | none | none: it adds one check and deletes 3 unused names |
| PR-3 | A dead code check of the site with knip | none | Brian reads it before the merge: it deletes files and exports of the site |
| PR-4 | The lint stops a site package that imports another package or the app | none | none: it widens a lint rule that exists, with no offense on `main` |
| PR-5 | A mutation command for the grade and the season sim | none | none: the command is in no check and no hook |
| PR-6 | A comment step in `4ag:build` and `4ag:fix` | none | Brian reads it before the merge: it sets how each later build runs |
| PR-7 | The agent text loses each claim that a check holds | none | Brian reads it before the merge: it changes the text that each session loads |
| PR-8 | A property run is a required step of `4ag:build` and `4ag:fix` | none | Brian reads it before the merge: it sets how each later build runs |

Rules for each PR:

- Brian said on 2026-12-12 to avoid Python for new tooling. A new script or a new test of a script is a `.mjs` file with a `bun:test` file beside it. The Bun lane `bun test ./scripts` runs its test. `scripts/python-rule.mjs` fails on a new Python script.
- A change to a file that exists, such as `scripts/test_skill_smoke.py` or a `pyproject.toml`, stays in its language.
- No PR changes the output of the pipeline. A PR that would change a page file stops.

Steps by hand, outside the repo. They get no PR section, because their files are in the dotfiles of Brian.

1. Brian types `/pstack:automate-me`. The skill asks Brian questions, reads the session logs of this workspace, and writes one mode skill. It cannot run with no person.
2. After the mode skill exists, delete each line of `~/.claude/CLAUDE.md` that the mode skill holds.
3. After PR-7 merges, run steps 1 and 2 of `/pstack:no-prose` on `~/.claude/CLAUDE.md`. It has 5544 bytes now. Its comment rule lines stay until PR-6 merges.

## Proven before this plan

Facts 1, 3, 4, 9, 10, 11, and 12 are from `main` at `e9f26ae56`, on 2026-12-16, after the comment clean. Fact 6 and the grade numbers of fact 8 are from `35fb5012`, on the same day. The other runs were at `dbece6b2`, on 2026-12-12. Each run restored its files.

1. **Pyright on the whole `src` of each member gives 189 errors in 8 of 11 members.** Run: `pyright src --outputjson` in each member. analyzer 26, facts 45, league 13, managers 4, waiver 9, week 69, `apps/api` 6, `apps/pipeline` 17. midseason, rankings, and sim give 0. 142 of the 189 are `reportArgumentType`. The slowest member takes 4.4 s. On 2026-12-12 the count was 152.
2. **The Pyright baseline is 0 errors on the listed modules.** Run: `pyright --outputjson` in each member. The slowest member, `apps/api`, takes 3.5 s. The sum is 20.5 s.
3. **vulture 2.16 gives 3 findings at 80% confidence and 109 at 60%.** Run: `uvx vulture packages/*/python/src apps/api/src apps/pipeline/src --min-confidence 80`. It takes 1.4 s. The 3 are the unused variable `mtime_ns`: two in `analyzer/trade_splits.py`, one in `league/nflverse.py`. At 60%, most are "unused variable", which is the usual false alarm on a model field. So the check runs at 80%.
4. **knip 6.55.0 with no config is not usable, and it is fast.** Run: `pnpm dlx knip@6.55.0 --no-progress` in `apps/site`, 1.6 s. It gives 192 unused files, 95 unused exports, 16 unused types, and 8 unused dependencies. Most of the 192 are entry files that knip does not know: test files, `scripts/*.mjs`, `properties/`, and `e2e/`. With no client build, it also gives an unresolved import for each `@/generated/*` path. So PR-3 starts with a config, and the true count comes after it.
5. **The Python side already has its import-boundary check.** `apps/pipeline/tests/test_layers.py` reads each import with `ast` against the layer map of ADR 0010. `tests/test_imports.py` of each package imports each module in an env that holds only its allowed packages. So this plan adds no Python boundary check.
6. **The site side has two gaps.** A test of `component-rule.test.ts` fails on an import of the app through `@/` in each package file. The lint stops a relative import of the app in package test files only. No check stops one site package from an import of another. Run on 2026-12-16: a planted file in `packages/week/site/chapters/` imported `@cpc/sim/x`, `../../../sim/site/x`, and app code by a relative path, and the lint passed. With wider patterns in `no-restricted-imports` of `.oxlintrc.json`, the lint failed on each of the three, and passed an import of `@cpc/design` and of a fixture JSON file. With the planted file gone, the whole site had 0 offenses. The regex of oxlint has no look-ahead, so the relative pattern names each package.
7. **mutmut 3 runs here, with named test files only.** Run: `uv run --exact --package cpc-sim --with mutmut mutmut run` with `[tool.mutmut]` in the `pyproject.toml`. With the whole `tests/` folder it fails: the rule tests find their modules through a fixed path in `conftest.py`, and the copy under `mutants/` is one level deeper. With one named test file it passes.
8. **The mutation numbers.** `clinch.py`, `goals.py`, and `percent.py` of sim with `tests/test_clinch.py`: 498 mutants in 69 s, 397 killed, 99 survived, 2 timed out. `managers/grade.py` with `tests/test_properties_grade.py`: 414 mutants in 7 s, 40 killed, 20 survived, and 354 that no test of the package reaches. `sim/season.py` with `tests/test_season.py`: 1535 mutants, and 159 ran in 200 s, so the whole file needs about 32 minutes. So a mutation run is a command on request, never a hook step or a PR gate.
9. **The comment agent finds what the lints pass.** The lint `landmines/no-comments` holds the site code and the root `.mjs` scripts. `apps/pipeline/tests/test_rule_comments.py` holds the Python code. No check reads a comment of a Makefile, a workflow, a CSS file, or a TOML file, and the lint passes each `// WARNING:` line, also a false one. Run: the agent `pstack:comment-sicko`, headless with no API key, on the two planted files of AT-13. It removed the false `// WARNING:` line and the Makefile comment, and it kept the license header. It took 17 s and 26 s in two runs. The lint passed both files before the agent ran.
10. **`/pstack:no-prose` has a part that cannot run here.** Its step 3 needs a judge model from another vendor, and this setup has only Claude models. Its steps 1 and 2 need no model from another vendor. The three `AGENTS.md` files have 22966 bytes: the root 6660, the pipeline 2720, the site 13586.
11. **A headless session answers the flow question from the text of today.** Run: the When command of AT-16. It took 6 s. The answer named `4ag:plan`, `4ag:build`, the merge by Brian, and `make check-fast`.
12. **A property run of cpc is clean at both sizes.** Run: the two commands of AT-19 with no model key. The desktop size gave 1133 states and 0 violations in 197 s. The phone size gave 1865 states and 0 violations in 188 s. The desktop `run.log` has 80 KB, and its trace has 30 MB.

## PR-1: Pyright checks the whole source of each Python member

- [ ] Depends on: none
- [ ] Files: the `pyproject.toml` of each of the 11 Python members, and each module under `src/` of analyzer, facts, league, managers, waiver, week, `apps/api`, and `apps/pipeline` that has a type error.
- [ ] Change: The `include` list of `[tool.pyright]` in each member names `src`, not single modules. Each test path of the list stays as it is. Fix each of the 189 errors with a type, a narrow check that the data already passes, or a cast. Add no `# type: ignore` and no `# pyright: ignore`. Change no behavior.
- [ ] Result: A type error in each module of each member fails `make typecheck`, the hook, and CI.
- [ ] Unit: `make check-fast BASE=main` passes. The tests of each member pass with no change to a test.
- [ ] Live:

AT-1: Pyright reads the whole source of each member and finds no error
Flow: none: the test runs a command of each Python member.
When: at the root of the PR worktree, run `make typecheck` in each of these 11 folders, one at a time: `apps/api`, `apps/pipeline`, and `packages/<name>/python` for analyzer, facts, league, managers, midseason, rankings, sim, waiver, and week. Then run `rg -n -A4 '^include' <folder>/pyproject.toml` for each folder.
Then: each of the 11 outputs of `make typecheck` ends with the line `0 errors, 0 warnings, 0 informations`. Each `include` list holds the entry `"src"` and no entry that starts with `"src/`.

AT-2: A type error in a module that the old list did not name fails the check
Flow: none: the test runs a command of the week package.
When: in the PR worktree, add the line `BROKEN: int = "text"` at the end of `packages/week/python/src/week/facts_league.py`. Run `make typecheck` in `packages/week/python`. Then run `git checkout packages/week/python/src/week/facts_league.py`. Do not commit the line.
Then: the output names `facts_league.py` with an error of the rule `reportAssignmentType`, and ends with `1 error, 0 warnings, 0 informations`. `git status --short` shows no change after the restore.

AT-3: The PR adds no suppression
Flow: none: the test reads the diff of the PR.
When: at the root of the PR worktree, run `git diff main...HEAD -- apps packages | rg -c '^\+.*(type: ignore|pyright: ignore)'`.
Then: the command prints no count and its exit code is 1.

- [ ] Perf: Metric: the seconds of Pyright for each member. Probe: `timeInSec` of `pyright --outputjson` in each member. Baseline, measured on `main`: 3.5 s for the slowest member and 20.5 s for the sum of the 11. It fails when one member takes more than 10 s on the Mac with no other heavy run. No test in CI holds this limit.

## PR-2: A dead code check of the Python source with vulture

- [ ] Depends on: none
- [ ] Files: `Makefile`, `pyproject.toml` at the root, `uv.lock`, `.github/workflows/check.yml`, `packages/analyzer/python/src/analyzer/trade_splits.py`, `packages/league/python/src/league/nflverse.py`.
- [ ] Change: Add vulture at one exact version. Add one root target `dead-code` that runs it on the `src` folder of each Python member at `--min-confidence 80`. The scripts lane of `check-fast` and the CI job of the root scripts call the target. Remove the 3 unused `mtime_ns` variables. If a name must stay, the builder changes the code so that the name has a use. Add no allow list.
- [ ] Result: An unused import, an unused argument, or code after a `return` in the source of a Python member fails the hook and CI. A plain unused variable has 60% confidence in vulture, so it does not fail.
- [ ] Unit: `make check-fast BASE=main` passes. The tests of analyzer and league pass with no change to a test.
- [ ] Live:

AT-4: The dead code check passes on the Python source
Flow: none: the test runs a root command.
When: at the root of the PR worktree, run `make dead-code`, then `echo "exit: $?"`.
Then: the output names no file with an unused name, and it ends with `exit: 0`.

AT-5: Code after a return fails the dead code check
Flow: none: the test runs a root command.
When: in the PR worktree, add these three lines at the end of `packages/sim/python/src/sim/percent.py`: `def planted():`, then `    return 1`, then `    never = 2`. Run `make dead-code`, then `echo "exit: $?"`. Then run `git checkout packages/sim/python/src/sim/percent.py`. Do not commit the lines.
Then: the output names `percent.py` with the text `unreachable code after 'return'`, and it ends with an exit code that is not 0. `git status --short` shows no change after the restore.

- [ ] Perf: Metric: the seconds of `make dead-code`. Probe: `time make dead-code`. Baseline, measured on `main` with `uvx vulture`: 1.4 s. It fails when the target takes more than 5 s.

## PR-3: A dead code check of the site with knip

- [ ] Depends on: none
- [ ] Files: a new `knip.json` at the root, `apps/site/package.json`, `pnpm-lock.yaml`, the site lane of `Makefile` or the script `check:fast` of the site, and each site file that knip names after the config.
- [ ] Change: Add knip at one exact version as a dev dependency of the site. The config names the workspaces `apps/site` and `packages/*/site`, and the entry files that knip does not know: the test files, `scripts/*.mjs`, `properties/`, `e2e/`, and each config file. It ignores the generated folder `src/generated/`. Then delete each unused file, export, type, and dependency that stays in the report. The site script `check:fast` runs knip. A name that a test alone uses is not dead. Keep the ignore list to generated paths only.
- [ ] Result: An unused file, export, or dependency of the site fails the hook and CI.
- [ ] Unit: `make check-fast BASE=main` passes. The site tests pass. A deleted file takes its own test file with it, and no other test changes.
- [ ] Live:

AT-6: knip passes on the site and its packages
Flow: none: the test runs a command of the site app.
When: at the root of the PR worktree, run `pnpm --dir apps/site exec knip --no-progress`, then `echo "exit: $?"`.
Then: the output holds no line that starts with `Unused`, `Unlisted`, or `Unresolved`, and it ends with `exit: 0`.

AT-7: An unused export fails knip
Flow: none: the test runs a command of the site app.
When: in the PR worktree, add the line `export const plantedUnused = 1;` at the end of `apps/site/src/app/site-pages.ts`. Run `pnpm --dir apps/site exec knip --no-progress`, then `echo "exit: $?"`. Then run `git checkout apps/site/src/app/site-pages.ts`. Do not commit the line.
Then: the output holds a line `Unused exports (1)` and a line that names `plantedUnused` and `site-pages.ts`. It ends with an exit code that is not 0.

AT-8: The power rankings page still works after the deletes
Flow: Power rankings
When: the reader opens the power rankings page of cpc at the size `phone`, by the recipe of the feature file `power-rankings.md`.
Then: the session record shows that each `expect` command of the recipe passes, and the screenshot shows the ranked teams.

- [ ] Perf: Metric: the seconds of one knip run. Probe: `time pnpm --dir apps/site exec knip --no-progress`. Baseline, measured on `main` with no config: 1.6 s. It fails when the run takes more than 15 s.

## PR-4: The lint stops a site package that imports another package or the app

- [ ] Depends on: none
- [ ] Files: `.oxlintrc.json`, `apps/site/src/site-test-rule.test.ts` or a new test beside it, fixtures in `packages/design/lint/fixtures/`, `AGENTS.md` (one row of the rule table).
- [ ] Change: Widen `no-restricted-imports` for each file of `packages/*/site`. A site package imports only itself by a short relative path, `@cpc/design`, and `@cpc/league`. It imports no other package by name or by a relative path, and nothing of the app except `apps/site/src/fixtures/`. Keep the rule on `@ui-sdk` and the error text for package tests as they are. Write no custom rule. A test fails when `packages/` holds a site package that the relative pattern does not name. Add the row "A site package imports only the design and the league packages" to the rule table.
- [ ] Result: The site side holds the same boundary as the Python side: one feature package never imports another.
- [ ] Unit: a fixture proves one offense for each of three imports: another package by name, another package by a relative path, and app code by a relative path. It proves a pass for `@cpc/design`, `@cpc/league`, and a fixture JSON file. `make check-fast BASE=main` passes.
- [ ] Live:

AT-9: The lint passes on the site and its packages
Flow: none: the test runs the lint command of the site app.
When: at the root of the PR worktree, run `pnpm --dir apps/site lint`, then `echo "exit: $?"`.
Then: the output names no file with an error, and it ends with `exit: 0`.

AT-10: An import of another package or of app code fails the lint
Flow: none: the test runs the lint command of the site app.
When: in the PR worktree, write the file `packages/week/site/chapters/planted.ts` with three lines: `import "@cpc/sim/x";`, then `import "../../../sim/site/x";`, then `import "../../../../apps/site/src/app/site-pages";`. Run `pnpm --dir apps/site lint`, then `echo "exit: $?"`. Then delete the file. Do not commit it.
Then: the output names `planted.ts` at line 1, line 2, and line 3, each with the rule `no-restricted-imports`. It ends with an exit code that is not 0.

- [ ] Perf: n/a: more patterns in a lint rule that exists add no measured time.

## PR-5: A mutation command for the grade and the season sim

- [ ] Depends on: none
- [ ] Files: `packages/managers/python/pyproject.toml`, `packages/managers/python/Makefile`, `packages/sim/python/pyproject.toml`, `packages/sim/python/Makefile`, `uv.lock`, `.gitignore`, the README of each of the two packages, and new tests in `packages/managers/python/tests/` and `packages/sim/python/tests/`.
- [ ] Change: Add mutmut at one exact version as a dev dependency of managers and sim, with a `[tool.mutmut]` table. The managers table mutates `grade.py` only. The sim table mutates `clinch.py`, `goals.py`, and `percent.py` only. Each table names its test files one by one, and no rule test. Add the target `mutation` to each Makefile. No `check` target, no hook, and no CI job calls it. Ignore `mutants/` in git. Add tests that kill survived mutants of `grade.py`, and tests that reach its 354 mutants that no test reaches now. Each new test states a behavior of the grade, with real values and no mock. Write the measured numbers in each README.
- [ ] Result: `make mutation` shows which changes of the grade code and of the clinch code no test catches. The grade has more tests that fail on a real break.
- [ ] Unit: `make check-fast BASE=main` passes with the new tests.
- [ ] Live:

AT-11: The mutation command of the managers package runs and reaches most of the grade code
Flow: none: the test runs a command of the managers package.
When: at the root of the PR worktree, run `make -C packages/managers/python mutation`. Do not commit the folder `mutants/`.
Then: the last progress line of the output shows a total of 400 mutants or more. Its count of mutants with no test is under 100. Its count of killed mutants is 250 or more.

AT-12: The mutation command of the sim package runs on the clinch code
Flow: none: the test runs a command of the sim package.
When: at the root of the PR worktree, run `make -C packages/sim/python mutation`. Do not commit the folder `mutants/`.
Then: the last progress line of the output shows a total of 490 mutants or more, and 397 killed mutants or more. `git status --short` shows no file under `mutants/`.

- [ ] Perf: Metric: the seconds of each `make mutation`. Probe: `time make -C <package> mutation`. Baseline, measured on `main` in the spike: 7 s for managers and 69 s for sim. It fails when one takes more than 300 s.

## PR-6: A comment step in `4ag:build` and `4ag:fix`

- [ ] Depends on: none
- [ ] Files: `.claude/plugin/skills/build/SKILL.md`, `.claude/plugin/skills/fix/SKILL.md`, `scripts/test_skill_smoke.py`, `docs/adr/0048-<slug>.md` (it amends ADR 0042), `docs/adr/README.md`.
- [ ] Change: After the builder commits and before the smoke run, each skill starts the pstack agent `pstack:comment-sicko` on the diff of the branch against its base. The text of the step sits at the end of the builder step, so no step gets a new number. The orchestrator accepts or rejects each finding by the rules of the pstack skill `no-comments`. It rejects a delete of a Python docstring, and a delete of a "Use it when:" comment that the lint rule `design/use-lines` needs. A fresh builder fixes each accepted `MUST KILL` flag inside the Files box. If that fix changes code, the same builder records again the evidence of each test that the code touches. `make check-fast` runs again, and the changes go in one commit. One round only. An open flag goes in the PR body. The step asks Brian nothing. The smoke test of the skills fails when a skill does not name the agent.
- [ ] Result: Each PR of `4ag:build` and `4ag:fix` gets one comment pass on its own diff before its smoke run. The pass covers what the two comment checks do not read. No pass reads a file outside the diff.
- [ ] Unit: `scripts/test_skill_smoke.py` passes, and it fails when the line of the step is gone from one of the two skills. `make check-fast BASE=main` passes.
- [ ] Live:

AT-13: The comment step removes two planted comments and keeps a license header
Flow: none: the test runs the agent of a skill step on a temp worktree, not a page of the site.
When: in a temp worktree of the PR branch, write two files. `scripts/planted.mjs` holds `let count = 0;`, then the line `// WARNING: do not remove, the count starts at zero and goes up by one` above a function `next` that adds one to `count` and returns it. `scripts/planted.mk` holds the two lines `# Copyright (c) 2026 Planted Author.` and `# SPDX-License-Identifier: MIT`, an empty line, then the line `# print the word planted` above a target `planted` that echoes a word. Run `git add` on both files. Run `env -u ANTHROPIC_API_KEY claude -p --agent pstack:comment-sicko --permission-mode acceptEdits "The scope is the staged diff of this worktree against HEAD: scripts/planted.mjs and scripts/planted.mk. Keep each Python docstring."`. Then run `git diff` and `git status --short`. Remove the temp worktree. Do not commit the two files.
Then: the report gives a count of 2 deleted comments. The `git diff` removes the `// WARNING:` line and the line `# print the word planted`, and it removes no other line. `git status --short` names no file other than the two planted files.

AT-14: Each of the two skills names the step, and the smoke test holds it
Flow: none: the test runs a root test file.
When: at the root of the PR worktree, run `rg -n "comment-sicko" .claude/plugin/skills/build/SKILL.md .claude/plugin/skills/fix/SKILL.md`. Then run `python3 -B -m unittest scripts/test_skill_smoke.py -v`.
Then: the `rg` output shows one line or more for each of the two files. The test output ends with `OK`, and it lists a passed test whose name holds the word `comment`.

- [ ] Perf: Metric: the seconds of the agent on the diff of AT-13. Probe: the start time and the end time of the `claude` command of AT-13. Baseline, measured in the spike: 17 s and 26 s. It fails when the command takes more than 300 s. No test in CI holds this limit.

## PR-7: The agent text loses each claim that a check holds

- [ ] Depends on: none
- [ ] Files: `AGENTS.md`, `apps/site/AGENTS.md`, `apps/pipeline/AGENTS.md`, and a new check with its test for each rule that moves to code.
- [ ] Change: Run steps 1 and 2 of the pstack skill `no-prose` on the three files. Delete each claim that restates code, a script, or a check that exists. Move each rule that a script can decide to a check, show that the check fails on a real break, then delete the text. Keep each rule of operation, risk, or policy that no check holds. Step 3, the ablation eval, does not run. The PR body lists each deleted claim with the file or the check that holds it, and each kept claim with its reason.
- [ ] Result: The three files hold only what no check can hold. A fresh session still knows the flow, the commands, and the rules of the repo.
- [ ] Unit: `make check-fast BASE=main` passes, with the agent text checks and the rule table checks. Each new check has a test with one offense and one pass.
- [ ] Live:

AT-15: The three files are shorter, and each deleted claim has a holder
Flow: none: the test reads files of the repo and the PR body.
When: at the root of the PR worktree, run `wc -c AGENTS.md apps/site/AGENTS.md apps/pipeline/AGENTS.md`. Read the list of deleted claims in the PR body file `.scratch/pstack-checks/pr-7/evidence/AT-15/deleted.md`. For each line of the list, run `ls` on the path of the holder that the line names.
Then: the total of `wc -c` is under 22966. Each line of `deleted.md` names one holder path, and `ls` finds each one.

AT-16: A fresh session still answers the flow question from the shorter text
Flow: none: the test runs a headless session, not a page of the site.
When: at the root of the PR worktree, run `env -u ANTHROPIC_API_KEY claude -p "How does an idea reach main in this repo? Who merges? Which command runs before each commit?"`.
Then: the answer names `4ag:plan`, `4ag:build`, and a merge by Brian. The word "you" counts as Brian, because the session speaks to Brian. It names `make check-fast`. It names no skill that the repo does not have.

- [ ] Perf: Metric: the bytes of the three files. Probe: `wc -c AGENTS.md apps/site/AGENTS.md apps/pipeline/AGENTS.md`. Baseline, measured on `main`: 22966 bytes. It fails when the total is 22966 or more.

## PR-8: A property run is a required step of `4ag:build` and `4ag:fix`

- [ ] Depends on: none
- [ ] Files: `.claude/plugin/skills/build/SKILL.md`, `.claude/plugin/skills/fix/SKILL.md`, `.claude/plugin/skills/verify/SKILL.md`, `scripts/test_skill_smoke.py`, `docs/adr/0049-<slug>.md` (it replaces decision 3 of ADR 0044), `docs/adr/0044-a-property-run-explores-the-site-and-gates-no-pr.md` (one line that names ADR 0049), `docs/adr/README.md`, `GLOSSARY.md` (the term "Property run").
- [ ] Change: After the smoke run, step 5 of `4ag:build` and step 3 of `4ag:fix` start a property run when the diff against the base changes `apps/site/`, `packages/*/site/`, or `apps/api/`. The step runs cpc two times for 3 minutes each, one run after the other: at the desktop size, then with `--width 390 --height 660`. A red run stops the section before the Judge and the PR. The orchestrator reads the trace with `bombadil browser inspect` and follows the same actions on `main`. If the diff caused the fault, a fresh builder fixes it and adds one fixed test. A run after that fix proves the fix. If `main` has the same fault, the orchestrator files it in the queue section `Bugs` and tells Brian. A second run with no fix is never the answer to a red run. `4ag:build` commits each `run.log` in `evidence/property/`. `4ag:fix` puts the line `Property run:` and the last line of each run in the PR body, and no other line, because `run.log` holds team names. No skill commits a trace. The step stays out of CI, because a run has no seed, and a random red check would block a PR that did not cause it. The PR body states this choice. The smoke test of the skills fails when a skill loses the step.
- [ ] Result: Each PR that changes the site or the API passes two property runs before its Judge or its PR. The skill `4ag:verify`, the glossary, and the ADRs say the same.
- [ ] Unit: `scripts/test_skill_smoke.py` passes, and it fails when the property run is gone from one of the two skills. `make check-fast BASE=main` passes.
- [ ] Live:

AT-17: Each of the two skills names the two runs, and the smoke test holds them
Flow: none: the test runs a root test file.
When: at the root of the PR worktree, run `rg -n "bin/verify property-run" .claude/plugin/skills/build/SKILL.md .claude/plugin/skills/fix/SKILL.md`. Then run `python3 -B -m unittest scripts/test_skill_smoke.py -v`.
Then: for each of the two files, the `rg` output shows one command with `--width 390 --height 660` and one command without it. The test output ends with `OK`, and it lists a passed test whose name holds the word `property`.

AT-18: The smoke test fails when a skill loses the property run
Flow: none: the test runs a root test file.
When: in the PR worktree, delete each line of `.claude/plugin/skills/fix/SKILL.md` that holds `bin/verify property-run`. Run `python3 -B -m unittest scripts/test_skill_smoke.py`, then `echo "exit: $?"`. Then run `git checkout .claude/plugin/skills/fix/SKILL.md`. Do not commit the delete.
Then: the output names a failed test whose name holds the word `property`, and it ends with an exit code that is not 0. `git status --short` shows no change after the restore.

AT-19: The two runs of the step are clean on cpc
Flow: none: a property run explores the whole site, not one feature.
When: at the root of the PR worktree, run `bin/verify property-run --out <temp folder>/desktop --time 3m`. Then run `bin/verify property-run --out <temp folder>/phone --time 3m --width 390 --height 660`. Do not commit a trace.
Then: each output holds the line `Property run: <N> states, 0 violations` with N of 400 or more, and a last line that starts with `ok:`. Each exit code is 0.

- [ ] Perf: Metric: the seconds that the two runs add to one section. Probe: `time` on the two commands of AT-19. Baseline, measured on `main`: 197 s for the desktop size and 188 s for the phone size, 385 s together. It fails when the two runs take more than 600 s together. No test in CI holds this limit.

## What stays unproven

- The count of real knip findings. The run had no config, so the 95 exports and the 192 files hold false alarms. PR-3 finds the true count. If the deletes pass 60 files, the builder stops and tells Brian.
- The cost of the 189 Pyright fixes. No fix ran. An error that needs a change of behavior stops PR-1 for that module, and the builder tells Brian.
- The time and the token cost of `comment-sicko` on a large diff. AT-13 measures one small diff.
- A red property run inside a build. No run on `main` was red, so no step of that path ran in a real section.
- How many of the 354 grade mutants a package test can reach. Tests of the grade also sit in `apps/pipeline/tests`, and the spike did not run them.
- A mutation run of `sim/season.py`. It needs about 32 minutes, so PR-5 leaves it out.
- Step 3 of `no-prose`, the ablation eval. It needs a judge model from another vendor.
- The When commands of the tests of PR-1 to PR-5. The spike ran each tool, and not each When line as the plan writes it. The builder runs each one first.
- The upkeep job of 18:00 can open a PR that changes the rule table of `AGENTS.md`. PR-4 and PR-7 can then get a merge conflict. PR-6 and PR-8 both change the two skills, the smoke test, and the ADR list, so the second of them to merge needs a merge of `main`.
- The mode skill of `/pstack:automate-me`. It needs answers from Brian.

## Comments
