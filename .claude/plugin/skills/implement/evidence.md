# The evidence

Stage 3 of `4ag:implement`. Record the evidence of each acceptance test `AT-<n>` of `.scratch/<slug>/ACCEPTANCE.md`. The evidence uses real data and a real build, with no mock (ADR 0020).

The evidence states what the instrument showed. It holds no PASS, no FAIL, and no BLOCKED. Only the Judge gives a Test verdict, in stage 4 (ADR 0026).

## Before the first test

1. Start after the last commit of stage 2, so that each file shows the head commit. Write down `git rev-parse --short HEAD`.
2. Skip a test whose ticket is `blocked`, or is behind a `blocked` ticket. Its entry in `EVIDENCE.md` names the ticket.
3. Skip a test with the word `Retired` in its title.

## The background check

Run one full check for each spec (`.scratch/fast-cycle/decisions/05-grill-local-full-check.md`). It adds no wall time, because the evidence stage takes longer than the check.

1. Start it first, before the first test. Run `make check` in the Spec worktree, and run it in the background. Write the output to a log file in a scratch folder outside the repo, such as `make check > <scratch>/<slug>-check.log 2>&1`. A log in the repo is an untracked file, so the first step of stage 4 fails and the log can get into an evidence commit.
2. Write down the start time.
3. Do not start the evidence of a test until the run is live.

**One `uv run` for each checkout.** Run no other `uv run --exact --package` in the Spec worktree while the check is live. Two members share one `.venv` and break each other (`.scratch/fast-cycle/decisions/09-research-parallel-pytest.md`). If you do, a run fails at random with a broken environment.

The site evidence runner does not use `uv run`, so it runs at the same time. A pipeline test that needs `uv run` has two choices. Run it in a detached worktree of its own, or wait for the background run to end. The command `evidence-flags` uses `uv run`, so it takes the same two choices.

Before the push, read the result of the run.

- A green run needs no more work. The push does not wait on a run that is already green.
- Fix a red run before the push. Run again only the check of the failed member: `make -C apps/<app> check`. Do not run the full check again.
- If a test of the spec covers the background check, record the start time, the end time, and the last lines of the log in its evidence.

## The smoke run

Run one smoke run after the last ticket merge, before the first site test and before the Judge. Skip it only when the diff of the spec against `main` has no change to `apps/site/` or `apps/api/`. See the `verify` skill.

1. Pick the flows: `pnpm --dir apps/site pick --base main`.
2. Run the flows: `pnpm --dir apps/site smoke --out .scratch/<slug>/evidence/smoke <flow name> ...`. The run starts and stops its own local API.
3. Put the last line of `smoke.log` at the top of `EVIDENCE.md`, with the path of the smoke folder `evidence/smoke/`.

The folder `evidence/smoke/` holds `smoke.log`, `api.log`, and the shots of each flow.

A red smoke run is a red check. Fix the cause with a fix group, and run the smoke run again once. If it is still red, stop before the Judge. Tell Brian the log. Start no Judge and open no PR.

## The rebuild list

Skip this part when the spec does not change the output of the pipeline on purpose.

1. Write `.scratch/<slug>/REBUILD.md`. It lists each value that the spec changes on purpose.
2. Write one value on each line, in this shape: `- <client> <file> <JSON path>: <reason>`. The check `scripts/rebuild.py` reads these lines.
3. Run the rebuild after the last ticket merge. Save its output as `.scratch/<slug>/evidence/rebuild.log`.
4. Name `REBUILD.md` and `evidence/rebuild.log` in `EVIDENCE.md`.

The Judge reads the list and the rebuild output. It checks each reason against the test.

## A site test

The instrument is the evidence runner, a Playwright project of the site. One command takes every shot of every site test of the feature.

1. Write `.scratch/<slug>/evidence/AT-<n>/steps.json` for each site test that asks for screenshots. See "The step list" below.
2. Run the round from the Spec worktree: `pnpm --dir apps/site evidence <slug>`. Save the full output. It prints the ports, the path of `api.log`, the build of each client, the time of each test, and the total.
3. Look at each shot. Write one or two sentences of what it shows about the Then line.

Do not start an API first. The round starts its own local API, `make -C apps/api api-evidence` on a free port, and stops it at the end. It allows 600 requests a minute, so a test does not wait on the limit. It stays real, with real Sleeper data and real Claude calls. For a test that calls Claude, source `~/.secrets` in the same shell before the round.

To take the shots of only some tests again, name them: `pnpm --dir apps/site evidence <slug> AT-3 AT-7`.

The runner serves the export on a free port of `127.0.0.1`, and builds each client one time per round. The build calls the local API of the round, never the production API. A missing path gets the `404.html` of the site, as the Worker gives it. The runner opens each page with `cpc.theme` set to `light` or `dark`, and scrolls the page to the end and back before each full-page shot.

### The step list

`steps.json` holds one object with these keys:

- `route`: the path under the site root, such as `/2026/week-08/`. It is the only key you must give.
- `steps`: an optional list. Each step has one verb. See the table below.
- `widths`: optional. The default is `[375, 768, 1280]`.
- `themes`: optional. The default is `["light", "dark"]`.
- `clients`: optional. The default is `["cpc"]`. Write `["cpc", "norcal"]` for a test of each client.

Narrow `widths`, `themes`, and `clients` only to match the Evidence line of the test. Set `clients` to both only when the Evidence line says "each client" or "both", or when the acceptance file says every test covers both clients. Otherwise leave `clients` out, so the default `cpc` holds. Each extra client doubles the shots of a test.

| Step | What it does |
| --- | --- |
| `{"click": "<selector>"}` | Taps the first element that matches. |
| `{"fill": {"selector": "<selector>", "value": "<text>"}}` | Types the text into the first field that matches. |
| `{"scroll": "<selector>"}` or `{"scroll": "end"}` | Scrolls the element into view, or scrolls to the end of the page. |
| `{"wait": "<selector>"}`, `{"wait": "url"}`, or `{"wait": <ms>}` | Waits for the element to show, for the URL to change after the last click, or for a time. |
| `{"expect": "<selector>"}` | Checks that the element is visible. A missing element fails the run. |
| `{"shot": "<name>"}` | Takes a full-page shot with the name, such as `before`. |
| `{"url": true}` | Writes the URL of the page to a file. |

A selector is a Playwright selector, such as `button[aria-label="Add a team"]`, `button:has-text("Done")`, or `text=Suggested Counters`. Find each selector on the real built page.

With no `shot` step, the runner takes one shot after the last step. A step list with only `route` gives one shot for each width and theme. An unknown key or verb stops the run before the first shot. The error names the file and the step.

An analyzer test fills the passphrase sheet first: `{"fill": {"selector": "input[type=password]", "value": "localtest"}}`, then `{"click": "button[type=submit]"}`. Before a shot of a result, `wait` for text that only the result shows.

The runner writes these files beside `steps.json`:

- A shot is `<width>-<theme>.png`. A named shot is `<name>-<width>-<theme>.png`.
- The `url` step writes `url-<width>-<theme>.txt`.
- A test of more than one client puts the client first, such as `norcal-before-1280-dark.png`.

### A test that no verb covers

Use the `agent-browser` CLI for a test whose step no verb covers, such as a test with scripts off. Run `agent-browser skills get core` one time to learn its commands.

1. Build the site from the Spec worktree: `pnpm --dir apps/site build`. For an analyzer test, set `NEXT_PUBLIC_API_URL=http://127.0.0.1:<API port>`, or the site calls the production API.
2. Serve `apps/site/out` on `http://127.0.0.1:<site port>` with a server that answers a missing path with `404.html` and the status 404, as the Worker does. Run it in the background. Check each port with `lsof -i :<port>` first, because another session can hold it.
3. For an analyzer test, start the API in the background: `make -C apps/api api-evidence API_PORT=<API port> API_ORIGIN=http://127.0.0.1:<site port>`. The API allows only that origin.
4. For each width and theme that the Evidence line names:
   1. Set the viewport: `agent-browser set viewport <width> 900`.
   2. Open the page that the When line names.
   3. Set the theme. The site reads the key `cpc.theme` from local storage. Run `agent-browser eval "localStorage.setItem('cpc.theme','light')"` for light, or `setItem('cpc.theme','dark')` for dark.
   4. Run `agent-browser reload`, then `agent-browser wait 1000`.
   5. Scroll to the end and back to the top, so each section that reveals on scroll shows: `agent-browser eval "window.scrollTo(0, document.body.scrollHeight)"`, `agent-browser wait 1500`, then `agent-browser eval "window.scrollTo(0, 0)"`.
   6. Take the screenshot: `agent-browser screenshot <absolute path of .scratch/<slug>/evidence/AT-<n>>/<width>-<theme>.png --full`. Put the path before `--full`. With `--full` first, the CLI ignores the path and saves the file under `~/.agent-browser/tmp/`.
5. Write the steps you ran in `evidence/AT-<n>/steps.txt`, so a reader knows how each shot was made.
6. Stop the server and the API, and close the browser, when the last such test is done.

## A pipeline test

1. Run the command of the When line in the Spec worktree, for the real week that the Given line names.
2. Save the command and its full output as `.scratch/<slug>/evidence/AT-<n>/output.txt`. Put the command on the first line, after `$ `.
3. If the Then line names `page.json` fields, save the changed fields as `.scratch/<slug>/evidence/AT-<n>/fields.diff`. Make it with `git diff -- <the page.json path>`, or with `jq` on the named fields.
4. Put back each tracked file of the week output with `git restore`. Only `publish` commits the week output (ADR 0019).

A test of both apps gets the pipeline files and the shots of its `steps.json`.

## The Evidence flags

An Evidence flag is advice from Jev about a test. It is never a Test verdict, and the Judge never sees it (ADR 0031). The command is `uv run --exact --package cornerstone cornerstone evidence-flags <slug> [AT-<n> ...]`.

1. Run it on every site test after the runner round, once each test has its entry in `EVIDENCE.md`. Run it on each pipeline test after its `output.txt` is saved.
2. Never run it in the Spec worktree while the background check is live. Run it in a detached worktree of the head commit: `git worktree add --detach <scratch>/<slug>-flags HEAD`. Run `uv sync --all-packages` there first. Add `--root <absolute path of the Spec worktree>`, so the command reads the evidence in place. Remove the detached worktree when you are done.
3. The command writes `.scratch/<slug>/FLAGS.md`. Each entry has the heading `## AT-<n>, question (<key>)`, then `Question:`, `Probability:`, `Reason:`, and `Action: open`. With `--root`, it writes the file in the Spec worktree.
4. The command logs `Evidence flags: <tests> tests, <flags> flags, <errors> errors, <tokens> input tokens`. A missing key or a Jev error gives no flag and exit 0. Go on.

Set the `Action` of each entry to one of three values. Set the action of each entry before the evidence commit. No entry stays `open`.

- **An evidence gap.** The files do not show the Then line. Change `steps.json` or the command, record that test again, and set `Action: recorded again`.
- **A product defect.** The product is wrong. Hand it to the orchestrator as a fix group before the Judge runs. Record the test again after the fix merges. Set `Action: fix group`.
- **A false flag.** The files do show the Then line. Set `Action: disagree: <one line of why>`.

Never stop to ask Brian about a flag. A flag is advice, and the Judge is still the gate.

Each test gets one loop. After one new recording, run the command once more on that test. If the flag stays, set `Action: disagree: <one line of why>` and go on. A product defect is outside the limit. The limit starts again after its fix merges.

Put no flag and no disagreement line in `EVIDENCE.md` or in `evidence/`. The Judge reads those files.

## EVIDENCE.md

Write `.scratch/<slug>/EVIDENCE.md` in this shape:

```markdown
# <Feature title>: evidence

Spec: `.scratch/<slug>/PRD.md`. Acceptance tests: `.scratch/<slug>/ACCEPTANCE.md`.
Built from: `<short sha>`, on <date>. The agent gives no Test verdict. The Judge gives one for each test in `VERDICTS.md`.
Round time: <N> min for <M> site tests.

## AT-1: <title>

App: site
Then: <the Then line, copied>
Files: `evidence/AT-1/steps.json`, `evidence/AT-1/375-light.png`, `evidence/AT-1/375-dark.png`, `evidence/AT-1/768-light.png`, `evidence/AT-1/768-dark.png`, `evidence/AT-1/1280-light.png`, `evidence/AT-1/1280-dark.png`
Observation: <what the files show, in one or two sentences>

## AT-2: <title>

App: pipeline
Then: <the Then line, copied>
Files: `evidence/AT-2/output.txt`, `evidence/AT-2/fields.diff`
Observation: <what the output shows>
```

`Round time` is the total that the runner prints, in whole minutes, and the count of tests with a `steps.json`.

A skipped test gets `Files: none` and the reason in its Observation line, such as "ticket 02 is blocked". A screenshot test that no verb covers names its reason too, such as "scripts off", and gets its shots from `agent-browser`.

**Stop rule of stage 3.** Commit `EVIDENCE.md`, `FLAGS.md`, and `evidence/` on the Spec branch with the message `Record the evidence of <slug>`. The hook must pass. Then go to stage 4, [`judge.md`](judge.md). If a site build or a pipeline command fails, stop. Tell Brian the command and its error.
