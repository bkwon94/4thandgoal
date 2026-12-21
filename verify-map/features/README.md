# 4thandgoal verification map

This folder is the maintained source to prove each user-facing feature of the 4thandgoal site and the pipeline. Read this index before you drive the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Run each command at the root of the checkout, with Node 24 or later first on PATH.
- Launch one instance of the client `cpc` with `bin/verify launch --client cpc`. A recipe that calls Claude needs `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY` in the shell of the launch, so source `~/.secrets` first. Never print a key.
- Run `bin/verify doctor`. Each line starts with `ok`, and the last line is `ok: 8 of 8 checks pass`.
- Open no browser session before a recipe. `bin/verify browser close` closes one.
- The data of `cpc` is the latest published week of the current season, with Trades closed. A publish changes the names and the counts in the recipes. The week placeholders follow it.
- Never drive an instance that this checkout did not launch. One checkout has one instance.

## Driving conventions

- Start each recipe from the baseline state, with no browser session open.
- Run the commands of a bullet in order, as written. Keep each quoted name and each flag.
- Replace `<proof>` with the proof folder of the run. `bin/verify map drive <feature> --out <folder>` does it for you.
- Write `<season>` for the season in a route or a path, never a year. `<season>` is the current season of the instance, or of `cpc` with no instance (ADR 0045). `map drive` and the smoke run put it in its place, so a new season needs no edit of a recipe. `scripts/season_year_rule.py` fails on a year in this folder.
- Write `<week>` for the latest published week of that season, never a number. Write `<week-1>` for the week before it, and `<week-2>` for the week before that. `<week>` is the newest published week, also in the playoffs. The ladder of the power rankings ends with the regular season, so its recipe picks a tab by its place, not by `<week>`. Each placeholder gives the number with no leading zero, such as `WEEK=<week-1>`. Add `:02` for two digits, such as `<week-1:02>`: a route `/<season>/week-<week:02>/` and a folder `week-<week-1:02>` need it. `map drive` and the smoke run put each in its place from the published week folders. `bin/verify map check` fails on a week number in this folder.
- Run each browser action through `bin/verify browser`, and each terminal command through `bin/verify run --out <proof>/<step> -- <command>`.
- Prefer a role and an accessible name. A `--selector` handle appears only where the name holds data that changes each week, such as a team name.
- A label that ends with `(Trades open)` or `(Trades closed)` applies only to a build in that state. `map drive` skips it on the other build and prints a `skipped:` line.
- A label that ends with a list of sizes, such as `(phone, tablet)`, applies only to a page of one of those sizes. The smoke run drives each recipe at each size of its feature. Write a bullet for each size where the page differs, such as the menu sheet of a phone and the site menu of a desktop.
- Find the handles of a page with `bin/verify browser snapshot`. A failed action prints the same snapshot.
- Restore each file that a recipe rewrites. Do not remove a proof file during the cleanup.

## Proof and skip reporting

- Capture the user action and the state after it, not only the last screen. A recorded session, `bin/verify browser open <route> --record <folder> --feature <sub-feature id> --entry "<entry point>"`, writes each command and the state after it to `session.txt`.
- A site proof has an ARIA snapshot and a shot. The shot shows the logo of the league in the banner. The snapshot holds the name of the league, the link "Cornerstone Fantasy Football League". A phone shows the logo with no text, so the snapshot carries the name.
- A terminal proof has the command, the stdout, the stderr, and the exit code. `bin/verify run` writes them to `output.txt`.
- A proof of a rewritten file has a second, read-only view of the stored value.
- Record the sub-feature id and the entry point with each proof. `--feature` takes a sub-feature id of this map, and `--entry` names one entry point of `How to get to it (user POV)`.
- Report a path that the data cannot reach with the tried command and the unmet precondition: run `bin/verify browser note --unreachable "<unmet precondition>"` after the failed command.
- Do not report a skipped entry point as proven through a different path.
- The cleanup never removes a proof file.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph about the behavior that a user sees. It then has exactly four H2 sections in this order.

1. `Sub-features` lists short ids in backticks, with one line for each behavior.
2. `How to get to it (user POV)` lists each entry point of a user.
3. `Driving it with verify` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact `bin/verify` command and an observable result.
4. `Gotchas` lists the traps that can waste or spoil a proof.

Keep the details of the code out of the map. Name only the user paths, the stable handles, the needed state, the commands, and the proof. Each feature of `pick.json` beside this folder has a feature file with its name as the H1 title. `bin/verify map check` fails on a break of this contract.

## Features

- [Front door](./front-door.md) covers the team pick, the Tour, the passphrase sheet, one answer of Claude, and the decks of Wrapped over the home page.
- [Week report](./week-report.md) covers the report of the latest week, the chapters, and the past weeks.
- [Season page](./season-page.md) covers the season page of one season, its pages, and its weeks.
- [Managers](./managers.md) covers the managers index, the card of one team, and the manager page.
- [Analyzer](./analyzer.md) covers the trade analyzer, and the closed page when Trades are closed.
- [Power rankings](./power-rankings.md) covers the ladder, the week tabs, and the details of a row.
- [Midseason report](./midseason-report.md) covers the three acts of the report and its season sim.
- [The Race](./the-race.md) covers the team pick, the odds of one team, and the sim of the next week.
- [Weekly build](./weekly-build.md) covers the rebuild of the facts and the page data of a saved week of the pipeline.
- [Wrapped decks](./wrapped-decks.md) covers the text of each deck of Wrapped, the review file, the refusal of a season in progress, and the publish.
- [Wrapped facts](./wrapped-facts.md) covers the live read of one season and the facts of the league deck and of the deck of each manager of Wrapped.
