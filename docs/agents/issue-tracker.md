# Issue tracker: Local Markdown

The work of both apps lives as markdown files in the root `.scratch/`. The notes name league
managers and the repo is public, so the tracker is not GitHub Issues (ADR 0021).

## The conventions

- One feature per directory: `.scratch/<feature-slug>/`.
- Triage state is a `Status:` line near the top of each file. `triage-labels.md` holds the role strings.
- Comments append to the bottom of the file under a `## Comments` heading.

## The plan feature

A new feature is a plan feature: `.scratch/<feature-slug>/PLAN.md` (ADR 0042). `4ag:plan` writes the plan file.
The folder also holds `evidence/AT-<n>/` and `VERDICTS.md`, and no `EVIDENCE.md`.
The evidence of a site test is the session record `session.txt` of `bin/verify` and its proof files. A test with `Flow: none` has `output.txt`.

The plan file starts with its title and two lines, and ends with the comments:

```markdown
# <Title>

Status: in-progress
Outcome: <what the feature does>, so that <the goal it serves>.

## What changes

...

## What stays unproven

...

## Comments
```

Each PR is one section `## PR-<n>: <title>` between them. Each section has seven boxes, one line each:
`- [ ] <Box>: <text>`. The boxes are Depends on, Files, Change, Result, Unit, Live, and Perf.

The Live box holds the tests of the PR. Each test is a block at the start of the line, after a blank line:

```markdown
- [ ] Live:

AT-1: The power rankings show five leaders
Flow: Power rankings
When: the reader opens the power rankings page.
Then: each position shows five leaders.

- [ ] Perf: n/a: the cut adds no work.
```

- The Flow line names a feature of `.claude/plugin/skills/verify/pick.json`.
- A test with no site feature, such as a pipeline test, has the line `Flow: none: <reason>`.
- A test id is unique in the plan file. A test whose title holds the word Retired needs no other line.
- A box with no test says `n/a: <reason>`.

A plan with more than one section builds section `PR-<n>` on the branch `<feature>-pr-<n>`. Its run folder is
`.scratch/<feature>/pr-<n>/`, which holds the `evidence/AT-<n>/` and the `VERDICTS.md` of that section. A plan with one
section uses `.scratch/<feature>/` as its run folder.

`scripts/plan_file_rule.py` checks the format. The check `verdict` reads the tests of `PLAN.md` when the
folder has no `ACCEPTANCE.md`. Then `VERDICTS.md` names only the line `PLAN.md: <blob SHA>`.

## Old features

Old features keep their shape. The rule tests still read these files:

- `PRD.md`: the spec. `issues/<NN>-<slug>.md`: the tickets, each with a `Status:` line.
- `MAP.md` and `decisions/<NN>-<kind>-<slug>.md`: the map and the decision tickets, which `scripts/map_rule.py` checks.
- `ACCEPTANCE.md` and `EVIDENCE.md`: the acceptance tests and their evidence, which the check `verdict` reads.
- A shared feature keeps a `site/` and a `pipeline/` subfolder, each with its own PRD and `issues/`. A relative ref in a
  ticket, such as "Blocked by: 04", names a ticket in its own subfolder.
- `.scratch/bugs/` and `.scratch/quick-wins/` hold the quick files of old runs.

## The queue

The queue is the private Todoist project `4thandgoal`. It is the intake of new work. The tracker in
`.scratch/` stays the record (ADR 0032, which amends ADR 0021).

**The shape.** Brian files a new task in the section `Bugs`, `Quick Wins`, or `Ideas`. `4ag:fix` takes a task of
`Bugs` or `Quick Wins`. A wait task marks one step that waits on Brian, such as a PR to merge.

**The key line.** The first line of the task description is `4ag: <key>`. A task that `4ag:fix` takes uses
`<folder>/pr/<n>`. A wait task uses `<feature>/wait/<kind>`. The Merge sweep finds the task by this line. Git holds no Todoist ID.

**The script.** `scripts/queue.py` is the only code that calls `td`. It has the subcommands `wait`, `sweep`,
`take`, `add`, and `pull`. `add <section> <title> --description <text>` files one new task in `Bugs`, `Quick Wins`,
or `Ideas`, with the label `needs-triage` and no key line. A skill runs it as `python3 scripts/queue.py <subcommand>`.
A failed `td` call prints one warning and exits 0. CI never calls `td`.

## The state file

`docs/agents/state.md` has one row for each old feature with an open ticket. The columns are Feature, App, Next
ticket, Blocked by, and Hold. App is `site`, `pipeline`, or `both`.

- An open ticket is a file under `issues/` whose Status is not `done` and not `wontfix`.
- A shared feature gets one row for each subfolder with an open ticket. The App of the row names the subfolder.
- A feature with no open ticket leaves the file. A plan feature gets no row.

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/`. Create the directory if it does not exist.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user normally passes the path or the issue number directly.
