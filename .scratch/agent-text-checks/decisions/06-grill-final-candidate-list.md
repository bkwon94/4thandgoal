# 06: Which of the 30 candidates stay, and how do they group into tickets?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** 02, 03, 04

**Status:** done

## Question

Apply the kill rule of decision ticket 01 to each of the 30 candidates in `.scratch/quick-wins/stale-agent-text/inventory/inv-1.md`, `inv-2.md`, and `inv-3.md`. For each one that stays, name its type, Rule test or Step script, and the prose that it deletes. Group the candidates by the file that shrinks, so one ticket owns one file. The spec needs the final list as its scope.

## Decision

Brian decided on 2026-12-08: 27 of the 30 candidates stay, one more item joins, and 13 groups hold the scope.

### The kill rule

1. A fixed cap replaces the length half of the kill rule of decision ticket 01. A script stays if it has 120 lines of code or fewer, without its tests and its docstring.
2. Over the cap, the ticket stops and asks Brian.
3. The judgment half of the kill rule stays: a candidate leaves if it replaces a judgment call.

The reason. A compare with the prose removes almost every candidate. The rule "one lock file per workspace" is one line of prose, and its test is about 10 lines.

### The candidates that leave

| Candidate | Reason |
| --- | --- |
| inv-1 #5, the contract test of schema and writer | It is a test of product code in each package, and it is far over the cap. A task in the queue section `Ideas` holds it. |
| inv-2 #10, the half `fix_groups.py` | The split of review findings into groups is a judgment call. `frontier.py` stays. |
| inv-3 #8, the test that each skill calls `queue.py sweep` | It pins prose, which item 6 of decision ticket 01 rejects. The sweep moves into `scripts/preflight.py`, and the block goes. |

### The merges

| One script | From |
| --- | --- |
| `scripts/preflight.py` | inv-2 #3 and inv-3 #7, plus the sweep of inv-3 #8 |
| `scripts/names.py` | inv-2 #9 and inv-3 #5: the PR check and `queue.py add` |
| `scripts/frontier.py` | inv-2 #10 and inv-3 #9: the next ticket and the next decision ticket |
| The Judge diff check | inv-2 #6 and #7, cut to the diff check by decision ticket 02 |

### Item 31

The "Other" line of `inv-2.md` joins the spec as item 31. It holds three rules: `VERDICTS.md` in a commit alone, at most two Judge rounds, and no `ACCEPTANCE.md` edit without a Revision line. Each one reads the commits of the PR, so each is an offense of `scripts/verdict.py`, by decision ticket 04.

### The home of a new tracker Rule test

Each new Rule test that reads `.scratch/` goes in the root `scripts/`. The two old tracker rule tests of the apps stay as they are. The reason: the root lane runs on each commit, uses only the standard library, and holds the limit of 1 second per test file.

### The groups

Each group becomes one ticket. `4ag:to-tickets` sets the order and the blockers.

| # | Group | Type | Candidates | Text that shrinks |
| --- | --- | --- | --- | --- |
| 1 | Root guards: the guard of `main`, Node 24, the lock files, the limit of 1 second | Rule test | inv-1 #1, #9, #10 | root `AGENTS.md`, `.codex/config.toml` |
| 2 | Names | Rule test | inv-2 #9, inv-3 #5 | `quick/format.md`, `retro/SKILL.md` |
| 3 | PR offenses of `scripts/verdict.py` | Rule test | inv-1 #6, inv-2 #4, #8, item 31 | `implement/evidence.md`, `docs/agents/triage-labels.md` |
| 4 | Tracker refs and formats | Rule test | inv-1 #7, inv-3 #4, #6, #10 | `docs/agents/issue-tracker.md`, `plan/formats.md`, `to-tickets/SKILL.md`, `to-spec/SKILL.md` |
| 5 | The shape of the acceptance file and the quick file | Rule test | inv-3 #3, inv-2 #5 | `to-acceptance/format.md`, `quick/format.md` |
| 6 | The site test lint and the network leak check | Rule test | inv-1 #2, #3, #4 | `apps/site/AGENTS.md` |
| 7 | Preflight | Step script | inv-2 #3, inv-3 #7 | "Before you start" of seven skills |
| 8 | Worktree and merge | Step script | inv-2 #1, #2 | `implement/build.md`, `quick/SKILL.md` |
| 9 | Frontier | Step script | inv-2 #10, inv-3 #9 | `implement/build.md`, `plan/SKILL.md` |
| 10 | The Judge diff check | Step script | inv-2 #6, #7 | `implement/judge.md`, `quick/judge.md` |
| 11 | Review round | Step script | inv-3 #1 | `review/github.md` |
| 12 | Retro run | Step script | inv-3 #2 | `retro/SKILL.md` |
| 13 | Codex doctor | Step script | inv-1 #8 | `docs/agents/codex.md` |

Notes for the spec. Groups 11, 12, and 13 are the most likely to pass the cap of 120 lines. Group 12 must replace `scripts/test_retro_skill.py` where that test asserts the deleted prose. Two groups name `quick/format.md`, `implement/build.md`, and `retro/SKILL.md`, so `4ag:to-tickets` orders those pairs with a blocker.
