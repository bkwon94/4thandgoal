# Agent text checks: the rules of the workflow text become Rule tests and Step scripts

Status: ready-for-agent
Date: 2026-12-08
Apps: both. The site gets lint rules for its tests and a caller for the network leak check. The pipeline gets no code change. The root gets the Rule tests, the Step scripts, the guard of `main`, the new offenses of the verdict script, and the cuts in the `AGENTS.md` files, in `docs/agents/`, and in the `4ag` skills.
Spec branch: `agent-text-checks`.
Source: the map `.scratch/agent-text-checks/MAP.md` and decision tickets 01 to 09. The audit in `.scratch/quick-wins/stale-agent-text/inventory/inv-1.md`, `inv-2.md`, and `inv-3.md`. ADRs 0016, 0019, 0021, 0026, 0033.
Tickets: 01 to 14, in `issues/`.

## Problem Statement

Each agent run loads the workflow text: the root and app `AGENTS.md` files, `docs/agents/`, and the `4ag` skills. On 2026-12-08 that text is 158,364 bytes in 29 files. The audit found that about half of it states rules that a script can hold.

A rule in prose costs Brian three ways. The agent reads it on each run and pays for it in context. The agent can skip it, and nothing fails. The prose goes stale, and the quick run of PR #109 fixed about 25 stale claims.

One rule already broke a run. The orchestrator of a quick run copies the Test verdict lines of the quick Judge into the quick file. The auto-mode classifier blocked that write for PR #109, and Brian ran the copy by hand.

Brian also plans an ablation eval of the agent text. It compares text sets, so it needs the full cut on `main` first.

## Solution

Each rule that a script can hold moves into a Rule test or a Step script. The prose of that rule then goes in full.

A Rule test fails when the repo breaks the rule. It prints each Offense with the rule and the fix, so the agent needs no prose to fix it. A Rule test leaves no line in the text.

A Step script does one sequence of steps of a skill. The skill keeps one line for it: "Run `<command>`." The reason for each rule lives in the docstring of its script.

After the spec, an agent reads only judgment calls in the workflow text. The spec records the byte count of the text before and after, so the ablation eval starts from a known size.

## User Stories

1. As Brian, I want each enforceable rule of the workflow text in a script, so that an agent cannot skip it.
2. As Brian, I want the prose of a rule deleted when its script exists, so that the text and the script never disagree.
3. As an agent, I want the workflow text to hold only judgment calls, so that I read less on each run.
4. As an agent, I want each Rule test to print the rule and the fix, so that I fix an Offense without the prose.
5. As Brian, I want a commit on `main` to fail in the hook, so that no local commit stops the fast-forward of the main checkout.
6. As Brian, I want a commit of only the three publish folders to pass on `main`, so that the weekly `publish` still works.
7. As an agent, I want the guard of `main` to tell me to make a branch and open a PR, so that I know the fix.
8. As Brian, I want no switch on the guard of `main`, so that an agent cannot open it.
9. As an agent, I want `make check-fast` to stop with a fix line when Node is older than 24, so that I do not read a confusing failure.
10. As Brian, I want a Rule test to fail on a second lock file, so that each workspace keeps one.
11. As Brian, I want a Rule test to fail a test file of the scripts lane that uses more than 1 second of CPU time, so that the hook stays under 30 seconds.
12. As Brian, I want a PR to fail the status `verdict` when its title or body names a league manager or a team, so that the public repo holds no name.
13. As an agent, I want the name check to run before the PR opens, so that a name never reaches GitHub.
14. As Brian, I want `queue.py add` to refuse text that names a manager, so that each caller gets the same guard.
15. As Brian, I want a PR to fail the status `verdict` when its head holds a ticket with `Status: in-review`, so that `main` sees only `done`.
16. As Brian, I want the verdict script to check the shape of `EVIDENCE.md`, so that an evidence file holds no verdict word and names real files.
17. As Brian, I want the verdict script to fail on an open Evidence flag, so that no flag waits when the Judge runs.
18. As Brian, I want the verdict script to fail when `VERDICTS.md` shares a commit with another file, so that the Judge record stays clean.
19. As Brian, I want the verdict script to fail on a third Judge round, so that the limit of two rounds holds.
20. As Brian, I want the verdict script to fail on an `ACCEPTANCE.md` edit with no Revision line, so that no test changes in silence.
21. As an agent, I want a Rule test to check the name of each ticket file and each `Blocked by` number, so that a bad ref fails at the commit.
22. As an agent, I want a Rule test to check that the state file names the lowest open ticket, so that the next agent starts at the right ticket.
23. As an agent, I want a Rule test to check the four headings of a map and the shape of a decision ticket, so that I need no format page.
24. As an agent, I want a Rule test to check that a done decision ticket has a decision and a line on the map, so that the map stays true.
25. As Brian, I want a Rule test to check that each acceptance test has a ticket, so that no test is left without work.
26. As an agent, I want a Rule test to check the header lines of a ticket and a spec, so that I copy no template from the skill text.
27. As an agent, I want a Rule test to check the shape of `ACCEPTANCE.md`, so that a bad test id or a missing Then line fails at the commit.
28. As an agent, I want a Rule test to check the shape of a quick file, so that a sixth item or a mixed Kind fails at the commit.
29. As an agent, I want the lint to fail on the site test traps, so that I do not need the list of traps in the site `AGENTS.md`.
30. As Brian, I want the network leak check of the site to have a caller, so that it runs.
31. As an agent, I want one preflight command at the start of each `4ag` skill, so that it names each gap and runs the Merge sweep.
32. As an agent, I want one command that makes a worktree and installs its packages, so that my first commit does not fail on a missing package.
33. As an agent, I want one command that merges a ticket into its Spec branch, so that the merge, the check, the reset on red, and the status change happen in one fixed order.
34. As an agent, I want one command that names the next ticket or the next decision ticket, so that I do not work out the blockers by hand.
35. As the quick Judge, I want to write my Test verdict lines into the quick file myself, so that the orchestrator writes no verdict word.
36. As Brian, I want a Step script to check that the Judge changed only verdict lines, so that a Judge cannot edit an item.
37. As an agent, I want one command for the GitHub steps of a review round, so that I do not build each `gh` call from prose.
38. As an agent, I want one command that finds the run of a Retro and prints its stage times, so that the Retro starts from facts.
39. As Brian, I want one doctor command for the Codex setup, so that the setup page shrinks to the steps that need a person.
40. As an agent in Codex, I want each Step script to run the same way as in Claude Code, so that one skill text serves both.
41. As Brian, I want a script over 120 lines of code to stop its ticket and ask me, so that no script grows past the rule it holds.
42. As Brian, I want the byte count of each in-scope file before and after, so that the ablation eval knows the size of the cut.
43. As Brian, I want the time of the scripts lane before and after, so that I see what the new tests cost the hook.
44. As Brian, I want no test to assert that a prose line exists, so that a test never pins text in place.
45. As Brian, I want one ADR to record the Step script and the full delete, so that a later reader knows why the text is short.

## Implementation Decisions

### The scope

- The spec covers 27 of the 30 candidates of the three inventory files, plus item 31. Decision ticket 06 holds the list.
- The work has 13 groups, and each group becomes one ticket. Decision ticket 06 holds the table with the candidates and the text that each group shrinks.
- Groups 1 to 6 add Rule tests: the root guards, the names, the PR offenses of the verdict script, the tracker refs and formats, the shape of the acceptance file and the quick file, and the site test lint.
- Groups 7 to 13 add Step scripts: the preflight, the worktree and the merge, the frontier, the Judge diff check, the review round, the Retro run, and the Codex doctor.

### The delete rule

- The ticket that adds a Rule test or a Step script also deletes the prose that it replaces, in the same merge into the Spec branch.
- A Rule test leaves no line in the text. A Step script leaves one line: "Run `<command>`."
- A ticket that deletes prose which `test_skill_smoke.py` or `test_retro_skill.py` asserts replaces that test with a test of the script.
- A judgment call stays as prose. The ticket does not rewrite it.

### The kill rule

- A script stays if it has 120 lines of code or fewer, without its tests and its docstring.
- Over the cap, the ticket stops and asks Brian. Brian splits the script, raises the cap for it, or cuts the candidate.
- A candidate leaves the spec if its script replaces a judgment call. Its prose then stays.

### Where each Rule test runs

- A Rule test that reads only tracked files runs in `make check-fast`. The hook and CI both run it.
- A Rule test that needs the PR is an offense of the verdict script, in the workflow of the status `verdict`. The ruleset `main` does not change.
- The workflow reads the verdict script from `main`, so a new offense starts to count after this spec merges.
- The guard of `main` is the one Rule test that needs the commit. It is a second entry of the prek hook config.
- The hook stays equal to `make check-fast STAGED=1`, plus the guard of `main`.
- The limit of the hook stays at 30 seconds. Each new test file of the scripts lane uses 1 second of CPU time or less, and a Rule test holds that limit.
- A test of a Step script that uses more than 1 second of CPU time moves to a folder that only the full check of the root scripts runs.
- Each new Rule test that reads `.scratch/` lives in the root scripts. The two tracker rule tests of the apps stay as they are.

### The guard of main

- The guard reads the branch and the staged paths. It fails each commit on `main`, from an agent or from Brian.
- The one exception is a commit whose staged paths all sit in the three publish folders of ADR 0019. The guard uses the same path list as the rule `publish/scope`.
- No environment variable and no flag opens the guard. The failure line says: make a branch, and open a PR.
- The comment "No hook guards main" in the Codex config changes in the same ticket.

### The names

- One script holds the manager names and the team names of each client. It has two callers: the Step script that opens a PR, and the workflow of the status `verdict`.
- `queue.py add` calls the same script and refuses text that holds a name.
- The local run is the one that keeps a name private, because GitHub keeps the edit history of a PR body.

### The quick Judge

- The quick Judge gets the path of the quick file. It edits only the `Test verdict:` line of each item in its brief.
- A Step script checks the diff of the quick file: only `Test verdict:` lines changed, only for the items in the brief, and each value is PASS, FAIL, or BLOCKED.
- On an Offense, the orchestrator restores the file and starts a fresh quick Judge. The orchestrator writes no verdict word.
- The same Step script checks the partial diff of the spec Judge on `VERDICTS.md`.

### The merges

- One preflight script serves each `4ag` skill. It checks the global skills, the `gh` login, and the files that the skill needs, and it runs the Merge sweep.
- One frontier script names the next ticket of a feature and the next decision ticket of a map.
- No script builds the fix groups of a review. That split is a judgment call.

### Decision ticket 07: the ADRs

- One new ADR, number 0040, amends ADR 0016. It records the Step script, the full delete of prose, the cap of 120 lines, the limit of 1 second of CPU time per test file, and the folder for slow tests.
- The same ADR amends ADR 0033 in one section: the quick Judge reads and writes the quick file, and reads no other file except the images that ADR 0033 already allows.
- The same ADR amends ADR 0019 in one line: the guard of `main` stops each local commit, from an agent or from Brian.
- The ticket of the root guards writes the ADR, because it lands the first Rule test of the spec. The ADR index and its Rule test change in the same ticket.

### Decision ticket 08: both harnesses

- Each Step script uses only the Python standard library, as the verdict script does.
- Each skill calls it as `python3 scripts/<name>.py <arguments>`, from the root of the checkout or the worktree. The line is the same in Claude Code and in Codex.
- A Step script starts no subagent and calls no harness tool. A step that needs a harness tool stays in the skill, in the neutral words of the harness table.
- Exit code 0 means done. Exit code 1 means an Offense or a gap, and the output gives the fix. A Step script that calls `td` keeps the rule of the queue: a failed `td` call prints a warning and exits 0.
- The Codex doctor is the one Step script for one harness. It runs in any shell.

### Decision ticket 09: the size record

- The measure is the byte count of each in-scope file, from `wc -c` on the tracked files.
- The in-scope files are the root `AGENTS.md`, the two app `AGENTS.md` files, the Codex config, each file of `docs/agents/`, each `.md` file of the `4ag` skills, and the two files of the skill `verify`.
- The start count is 158,364 bytes in 29 files, at commit `f850659e` on 2026-12-08. The table is under Further Notes.
- An acceptance test records the end count of each file and the total, in the same table shape. A file that the spec adds to the scope list counts in the end total.
- The same test records the time of the scripts lane at the end. The start time is 22 seconds for 276 tests on the Mac of Brian.
- The spec sets no target for the cut. The kill rule decides what stays, and the record shows the result.

## Testing Decisions

A good test here runs the script on a small fixture and reads what it prints and its exit code. It does not read the code of the script, and it does not assert that a line of prose exists.

- **The Rule test seam.** Each Rule test runs on a temp tree with one clean case and one case per Offense. The test asserts the exit code and the printed Offense, in the report shape of ADR 0016. Prior art: `test_retry_rule.py`, `test_readme_paths.py`, and `test_adr_index.py`.
- **The verdict seam.** Each new offense of the verdict script gets cases beside the present ones. Prior art: `test_verdict.py`.
- **The Step script seam.** Each Step script runs from its command line on a temp git repo, or with `--dry-run` where it calls `gh` or `td`. The test asserts the commands or the state after the run. Prior art: `test_queue.py` and `test_rerun.py`.
- **The lint seam.** Each new lint rule of the site gets one bad fixture and one good fixture. Prior art: the lint fixtures of `packages/design`.
- **The guard of main.** The test makes a temp repo, stages paths on `main` and on a branch, and runs the guard. It covers a publish commit, a mixed commit, and a branch commit.
- **The delete.** The evidence of each delete is the diff of the text file and the byte count. No test asserts the text.

Brian, check these seams with the spec. Each one is an old seam of the root scripts, and the spec adds no new kind of seam.

## Out of Scope

- The rules of `GLOSSARY.md` in `inv-4.md`, such as the `_Avoid_` lint. They are mostly rules of product code, and they fit a second spec.
- The rules of the READMEs and the ADRs in `inv-5.md`. An ADR is a record that loads only on demand.
- The contract test of schema and writer, inv-1 #5. It is a test of product code, and a task in the queue section `Ideas` holds it.
- A script for the fix groups of a review. The split is a judgment call.
- A required status `check` in the ruleset `main`. A task in the queue section `Ideas` holds it.
- The revision of tickets 03, 10, 13, and 14 of `fast-loop`. It belongs to that spec and runs after this spec merges.
- The ablation eval of the agent text. It runs after this spec merges, on the full cut.
- A rewrite of a judgment call. The spec deletes prose that a script replaces, and it edits no other prose.

## Further Notes

- This spec merges before `fast-loop` builds, and it stays on `main` as its base (decision ticket 05).
- Groups 11, 12, and 13 are the most likely to pass the cap of 120 lines.
- Three text files have two groups each: `quick/format.md`, `implement/build.md`, and `retro/SKILL.md`. `4ag:to-tickets` orders each pair with a blocker.
- The `4ag` skills load from the main checkout. A skill that this spec changes runs in its old form until the spec merges, so the build of this spec uses the old skill text.
- The verdict script also loads from `main` in CI. The PR of this spec cannot prove its new PR offenses on itself, so their evidence is a local run of the script on fixture PR data.

The byte count at the start, at commit `f850659e`:

| File | Bytes |
| --- | ---: |
| `AGENTS.md` | 7189 |
| `apps/site/AGENTS.md` | 10179 |
| `apps/pipeline/AGENTS.md` | 2720 |
| `.codex/config.toml` | 1945 |
| `docs/agents/codex.md` | 5331 |
| `docs/agents/domain.md` | 1531 |
| `docs/agents/issue-tracker.md` | 7946 |
| `docs/agents/state.md` | 1265 |
| `docs/agents/triage-labels.md` | 2582 |
| `implement/SKILL.md` | 4660 |
| `implement/build.md` | 7963 |
| `implement/evidence.md` | 14000 |
| `implement/judge.md` | 7678 |
| `implement/pr.md` | 5071 |
| `plan/SKILL.md` | 5062 |
| `plan/build-out.md` | 1203 |
| `plan/formats.md` | 1821 |
| `quick/SKILL.md` | 14508 |
| `quick/format.md` | 8202 |
| `quick/judge.md` | 5696 |
| `retro/SKILL.md` | 10448 |
| `review/SKILL.md` | 5750 |
| `review/github.md` | 3096 |
| `to-acceptance/SKILL.md` | 2898 |
| `to-acceptance/format.md` | 1297 |
| `to-spec/SKILL.md` | 2451 |
| `to-tickets/SKILL.md` | 3427 |
| `verify/SKILL.md` | 5603 |
| `verify/flows.json` | 6842 |
| **Total** | **158364** |
