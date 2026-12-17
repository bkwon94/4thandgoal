---
name: verify
description: Launch the 4thandgoal site and its own local API, drive each user-facing feature of the feature map with one bin/verify command per user action, and capture the proof. Also covers the smoke run of the recipes of the features that a diff picks. Use to prove that a change works in the running app, before the Judge of a plan or a fix, or when Brian asks to see a feature work.
argument-hint: '[<request>]'
---

# Verify

This skill drives the real app of this repo the way a user does, and captures the proof. It follows the pstack skill
`create-verification-skill`, pstack 0.15.51, at `<pstack>/skills/create-verification-skill/SKILL.md`. `<pstack>` is
`~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51`. ADR 0043 records the choice.

The surface is the static site of one client, served with its own local API, and the commands of the pipeline. The
harness is the CLI `bin/verify` at the repo root. The feature map in `verify-map/features/` at the repo root holds one recipe
per feature. Read `verify-map/features/README.md` first, then the file of the feature that you prove.

Run each command at the root of the checkout. Put Node 24 or later first on PATH. On a Mac where `node` is a lazy zsh
function, run `unset -f node` first. Run `bin/verify help`, or `bin/verify <command> --help`, for the usage and one
real example of each command.

## Launch

1. A recipe that calls Claude needs `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY`. Source `~/.secrets` in the same shell first. Never print a key.
2. Run `bin/verify launch --client cpc`. It builds the client against its own local API on a free port, copies the export into `.verify/`, and starts a site server on another free port.
3. Read the last line. `ok: cpc is live in <n> s. Site http://127.0.0.1:<port>, API http://127.0.0.1:<port>` is a usable instance. The line before it says `build cpc: Trades closed` or `build cpc: Trades open`.

### Season states

A test of a second season or a past season launches on a season state. Run `bin/verify launch --client cpc --season-state <state>`.
The launch makes a temp root with a copy of the client, its schemas, and `data/nfl`. The build reads it through
`CLIENT_ROOT`, and the local API reads it through `CORNERSTONE_REPO`. No file under `clients/` changes. The season is the
newest season table of `client.toml`, such as 2026.

| State | What the temp root holds |
| --- | --- |
| `table-only` | the table of the next season, a copy of the table of the season, and an empty `published/<next>/` |
| `two-seasons` | that table, with weeks 06 and 07, `managers.json`, `rankings.json`, and `league.json` of the season copied as the next season |
| `past-season` | each season folder, the season table, and each `season` value named as the season before, such as 2025 |
| `playoff-15`, `playoff-16`, `playoff-17` | cpc only, with the season 2025 alone as the current season: the fixture `playoffs-2025` of the pipeline through that week in `data/2025/`, with `league.json`. The pipeline builds weeks 14 to that week with no Claude call, so each text is the fallback text. `published/2025/` holds each week from 14 with its `page.json` and `topics.json`, and `rankings.json` and `managers.json` of week 14, as a real weekly build and its publish leave them |

The launch log names the root on the line `season state <state>: <root>`. `bin/verify cleanup` removes the root. Run
`bin/verify season-root --state <state>` to make a root with no launch. It prints the path, and the caller removes the root.

The launch takes about 12 s with a warm `.next`. The site server and the API stay alive after the command ends. One
checkout has one instance: a second launch exits 2 and names `bin/verify cleanup`. Two checkouts can each have one
instance, because each one takes free ports. The API runs in its own env, `.venv-api-evidence/` at the root,
and the build of a playoff state in `.venv-season-state/`.

## Doctor

Run `bin/verify doctor` before the first drive, after a failed drive, and each time a page acts in a way that you do not
expect. It changes nothing. It prints one line per check: the site process, the API process, the owner of each port, a
page of the site, the health of the API, the API URL in the served code, and the source of the build. The last line
`ok: 8 of 8 checks pass` is a green instance.

- A `fail` line for the source of the build means that the code changed after the launch. Run `bin/verify cleanup`, then launch again.
- A `fail` line for a process or a port means that the instance died. Run `bin/verify cleanup`, then launch again.
- Exit 2 with `next: bin/verify launch` means that no instance is live.

## Drive

Drive one feature with its recipe in `verify-map/features/<feature>.md`. Run the commands of each bullet in order, as written, and
replace `<proof>` with your proof folder. Each command ends with a line that starts with `ok:` or `fail:`.

- `bin/verify browser open <route> --size phone` opens a page in a session that stays open between calls. `phone` is 390x660 in WebKit, `tablet` is 810x980 and `tablet-wide` is 1080x740 in WebKit, and `desktop` is 1280x800 in Chromium. Add `--theme dark` for the dark theme. The default is light.
- `bin/verify browser click`, `fill`, `press`, `scroll`, and `expect` take one handle: `--role <role> --name <name>`, `--text <text>`, or `--selector <Playwright selector>`. Prefer a role and an accessible name.
- `bin/verify browser expect` waits 3 s. Add `--wait <seconds>` for an answer of Claude, such as `--wait 120`.
- `bin/verify browser snapshot` prints the ARIA snapshot of the page: each role and name that a handle can use. Run it to find a handle that the map does not name.
- A failed action exits 1 in 5 s or less. It prints the `error:` line, one `log:` line per line of the Playwright call log, and the ARIA snapshot. The `log:` lines say why the action did not finish, such as `<div> intercepts pointer events`. Read the snapshot, then fix the handle, not the journey.
- `bin/verify browser close` ends the session. The instance stays live.
- `bin/verify run --out <proof>/<step> -- <command>` runs a terminal command and records it.

`bin/verify map drive <feature> --out <proof folder>` runs each command of a recipe in order with no agent. It prints the
output of each command, then one `ok:` or `skipped:` line per bullet. It stops at the first failed command with a
`fail:` line that names the label of the bullet. A bullet with the condition `(Trades open)` or `(Trades closed)` runs
only on a build in that state. A bullet with a list of sizes, such as `(phone, tablet)`, runs only on a session of one of
those sizes. Otherwise it prints `skipped:` with the reason.

`bin/verify features` lists each feature with its file and its sub-feature ids. `bin/verify map check` checks the map.

## Evidence

The drive is the proof. Put each proof file in the folder that the task names, such as
`.scratch/<run>/evidence/AT-<k>/`. A Judge with no build context reads only that folder.

1. Launch one time, and run `bin/verify doctor`. Each test of the run uses that one instance, so the run does one build.
2. Open one recorded session per site test: `bin/verify browser open <route> --size <size> --record <folder> --feature <sub-feature id> --entry "<entry point>"`. The sub-feature id is one id of `bin/verify features`. An unknown id exits 2 and lists the ids of its feature.
3. Send one `bin/verify browser` command per user action. The session writes `session.txt` in the folder. Its first line is the open command, then the sub-feature id and the entry point. Each later command adds its `$` line, its result line, and the ARIA snapshot of the page after a click, a fill, a press, or a scroll. A failed command adds its error, its `log:` lines, and the ARIA snapshot of the page.
4. Write an ARIA snapshot, `bin/verify browser snapshot --aria --path <folder>/<name>.aria.txt`, and a shot, `bin/verify browser screenshot --path <folder>/<name>.png`, for each value that the proof shows. Add `--full` for the whole page. It scrolls the page first, so each section that reveals on scroll shows.
5. If the data cannot reach a path, run `bin/verify browser note --unreachable "<unmet precondition>"` right after the failed command. It adds the line `unreachable: <unmet precondition>` to `session.txt`. A Judge gives BLOCKED to such a test, unless its Then line asks for that line.
6. Close the session with `bin/verify browser close`. Record a terminal command with `bin/verify run --out <folder>/<step> -- <command>`.

Hold each proof to these standards:

- Drive the real user path from an entry point that the feature file lists. Never use an internal setter, a test-only route, or a mock.
- Capture each action and the state after it, not only the last screen. `session.txt` holds each command with the state after it.
- A site proof has an ARIA snapshot and a shot. The shot shows the logo of the league in the banner, and the snapshot holds its name.
- A terminal proof has the command, the stdout, the stderr, and the exit code. `bin/verify run` writes them to `output.txt`.
- Check a side effect beside the screen: read back a written file with a second command.
- Name the sub-feature id and the entry point with each proof. `--feature` and `--entry` put them in `session.txt`.
- A path that the data cannot reach gets a record with the tried command and the unmet precondition. Never report it as a pass through a different path, and never weaken the journey to make it pass.
- Keep each key out of each proof file. The cleanup never removes a proof file.

## The report

The last message of the session is the report of the proof. A reader with no other context must see the whole run in
it. List the run in order, and copy each line as the command printed it:

1. The `bin/verify launch` command and its last line.
2. The `bin/verify doctor` command and each of its check lines.
3. Each bullet of the recipe by its label, each command that it ran, and the `ok:`, `fail:`, or `skipped:` line of that command.
4. Each proof file with its path.
5. The `bin/verify cleanup` command and each of its lines.

A table of results or a count of commands does not replace these lines.

## Cleanup

Run `bin/verify cleanup` after the last drive, and after each failed attempt. It stops the browser session, the site
server, and the API that the launch started, by their pids, and it prints one line per stopped process and one line per
port that says `free`. It never stops a process by its name, and it never removes a proof file. Then `bin/verify doctor`
exits 2 with `next: bin/verify launch`.

## Helpers

- `bin/verify` is the one helper. It is executable, and `bin/verify help` lists each command. The code is `apps/site/scripts/verify.mjs` and `apps/site/scripts/verify/`.
- `verify-map/pick.json` is the pick list of the smoke run below. Each feature names the code it covers, so a diff picks its features.

## The smoke run

The smoke run drives the recipe of each picked feature with no agent, the way `map drive` does, at each smoke size: in
WebKit at 390x660 and in Chromium at 1280x800, in the light theme. A layout feature adds the iPad sizes 810x980 and
1080x740 in WebKit. A feature that calls Claude runs once, in WebKit at 390x660. Each size starts a fresh page, so it has
no kept team and no kept passphrase. It is the automatic gate of `4ag:build` and `4ag:fix` before each PR. A red run is
a red check: one fix round, then a stop.

1. Run `bin/verify pick --base main`. Use the branch of the parent section as the base of a stacked section. It prints one feature name per line, or why it picks no feature.
2. Source `~/.secrets` in the same shell for a feature that calls Claude. Never print a key.
3. Run `bin/verify smoke --out <smoke folder> <feature> ...`. A name is a name of `pick.json`. No name drives each feature.
4. Read the last line of `smoke.log`. "Smoke run: N features, N passed, 0 failed" is a green run.

The smoke run uses the live instance when Doctor is green for its client, so a second run starts no build. Otherwise it
launches its own instance in a temp folder, drives the recipes, and stops that instance at the end. It never stops or
changes the live instance. Add `--client <slug>` for a client other than `cpc`, and `--map <features folder>` for a
copy of the map.

`pick.json` holds the name of each feature, its globs, and the flags `claude` and `layout`. The name is the H1 title of
its feature file, and the `Flow:` line of a plan test names it. A change to a shared part picks each feature:
`SHARED_GLOBS` in `apps/site/scripts/flow-pick.mjs` lists them. A diff of the pipeline only picks no feature, because the
base and head rebuild covers it. To cover a change, add a bullet to the recipe of its feature file.

`smoke.log` has one line per bullet and size: `ok:` for a pass, with the route of the page after the bullet, and
`skipped:` with the reason for a bullet whose condition or sizes do not hold. A recipe writes `<season>` for the current
season, and the smoke run and `map drive` put the season of the instance in its place. A size fails on a failed command, a page error or a console error, an API response of 4xx
or 5xx, an overlap of two visible texts, and a call to a foreign local server. A failed command logs its error and the
ARIA snapshot of the page, and stops the recipe at that size. Each `FAIL` line names the feature, the size, and the
cause, with the label of the bullet. A failed size gets `fail-<width>-light.png`. The proof files of each size go in
`<smoke folder>/<feature>/<size>/`.

## Property run

A property run lets Bombadil explore the site with random actions, and checks each property of
`apps/site/properties/spec.ts` in each state. It adds to the smoke run, and does not replace it: Bombadil drives
Chromium only. Step 5 of `4ag:build` and step 3 of `4ag:fix` run it after the smoke run, at the desktop size and
at 390x660, when the diff changes the site or the API. A red run stops the section. No CI job runs it (ADR 0049).

1. Run `bin/verify property-run --out <out> --time 3m`. Use a temp folder outside the repo as `<out>`, because one trace is 20 to 30 MB. Never commit a trace.
2. Read the last lines. `Property run: <N> states, 0 violations`, then a last line that starts with `ok:`, is a clean run.
3. Read each `violation: <property> at <URL>` line of a red run. Run `bombadil browser inspect <out>/run.trace` from `apps/site` to see the states before it.

The command launches its own instance in a temp folder and stops it at the end. It never uses the live instance, because
that API can hold the keys. It removes `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY` from its env before the launch, so a
run calls no model and costs nothing. Run one property run at a time. Add `--width 390 --height 660` for the phone
size, `--client` and `--start` for another client or route, and `--build-now` to set `BUILD_NOW` of the build.

A violation becomes one fixed test or one check, with the trace as the evidence. Then the fix goes in through `4ag:fix`.

## Upkeep

A PR that changes a feature changes its feature file in the same PR. Run `bin/verify map check` after each change of
the map. For a full pass over the map, run `/pstack:maintain-verification-skill` on this skill.

`bin/verify map stale [--ref <ref>]` counts, for each feature of `pick.json`, the commits on its globs after the last
commit of its feature file. It prints `stale: <feature>: <n> commits` or `fresh: <feature>`, then `no globs: <feature>`
for a feature file with no entry in `pick.json`, and a last line `ok: <N> features, <M> stale`. The upkeep job of
`scripts/upkeep.mjs` reads it each day, and runs the full pass on a stale map (ADR 0046).
