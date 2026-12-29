---
name: build
description: Build each section of the plan file of one feature of this repo, with one worktree and one green PR per section, the evidence, the smoke run, and a fresh Judge. Use after Brian gives the go on .scratch/<feature>/PLAN.md.
argument-hint: '<feature>'
---

# Build

This skill is a variation of the pstack playbooks `feature` and `autopilot-stack`, pstack 0.15.51, in
`<pstack>/skills/poteto-mode/playbooks/`. `<pstack>` is `~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51`.
`autopilot-stack` runs `autopilot-full` with no merge. Read the three playbooks, `opening-a-pr.md`, and
`<pstack>/docs/harness/claude-code.md` first. The steps below replace the playbooks where they differ (ADR 0042):

1. Each section of the plan file gets one worktree and one PR. A PR stacks on another PR only when its Depends on box names it.
2. A fresh builder subagent builds each section. At most 3 subagents run at a time. The groups of step 2 are the throughput checkpoint of `feature`.
3. Each builder runs `make check-fast` only. CI runs the full suite. No `arena`, swarm, or `interrogate` step runs.
4. The builder records the evidence of each test. It gives no Test verdict, and it writes no `EVIDENCE.md`.
5. The smoke run of the `4ag:verify` skill and a fresh Judge replace the swarm verification of `autopilot-full`.
6. Nobody merges, rebases a pushed branch, or pushes with force. Brian merges. No `/loop` audit runs.
7. STE is the style. No `/deslop`, `control-ui`, or Bugbot step runs. A PR title and body never name a league manager or a team.

## The branch and the run folder

- A plan with one section: the branch is `<feature>`, and the run folder `<run>` is `<feature>`.
- A plan with more sections: the branch of section `PR-<n>` is `<feature>-pr-<n>`, and `<run>` is `<feature>/pr-<n>`.

The run folder `.scratch/<run>/` holds `evidence/AT-<k>/`, `evidence/smoke/`, and `VERDICTS.md`. The check `verdict`
finds the plan file and the section from the branch name. Never change `PLAN.md` in a build, because `VERDICTS.md` names its SHA.

## Step 1: before you start

1. In the main checkout, run `git fetch origin main`, then `git merge --ff-only origin/main` on `main`.
2. Run `python3 scripts/preflight.py build <feature>`.
3. Read the plan file on the branch `<feature>`, and `.claude/plugin/skills/verify/SKILL.md`.
4. If a branch of a section has an open PR, skip that section. `gh pr list --head <branch> --state open` lists it.

## Step 2: the groups

1. Put each section with `Depends on: none` in the first group. Put each other section in the group after the section that it names.
2. Split a group of more than 3 sections into groups of 3.
3. Start each subagent of one group in the same message. Each start returns at once, and a notification comes when the subagent ends.
4. Start the next group only after the notification of each subagent of the group before it.

## Step 3: the worktree

1. The base of a section is the branch of the section that its Depends on box names. Otherwise the base is `<feature>`.
2. Run `python3 scripts/worktree.py <branch> <base>`. A plan with one section reuses the worktree of `<feature>`.
3. The script runs `pnpm install` and `uv sync --all-packages`. If it fails, run `pnpm install` in `apps/site/` and `uv sync --all-packages` at the root of the worktree. The hook fails without them.
4. If `main` has commits that the base does not have, run `git merge --no-edit main` in the worktree. A conflict stops the section. Tell Brian.

## Step 4: the builder

Start a fresh subagent with the Agent tool, with `subagent_type: general-purpose`, `model: opus`, and `effort: medium`. Give it this brief:

```text
Read <pstack>/skills/poteto-mode/worker.md before anything else.

Build the section PR-<n> of .scratch/<feature>/PLAN.md in the 4thandgoal repo.
Work only in the worktree <absolute path>, on the branch <branch>. Read AGENTS.md, the AGENTS.md of each app you change,
and the section. Use Node 24 or later. node is a lazy zsh function on this Mac, and export PATH
fails with exit 126, so run unset -f node first, or call pnpm exec node.

1. Name the data shape first. Build the Change box test-first with the skill tdd, with real data and no mock.
   Build the test of the Perf box as a real test. Run each test file that the section changes: make check-fast selects only some.
2. Change the feature file in verify-map/features/ of each feature that the section changes.
   Run its recipe on the live app with bin/verify map drive <feature>. Then run bin/verify map check. It must pass.
3. Run make check-fast BASE=<base> at the root of the worktree. It must pass. Run no full suite.
4. Commit with a plain git commit. The hook must pass. Never use --no-verify. Push nothing. Never change PLAN.md.
5. Record the evidence of each test AT-<k> of the Live box in .scratch/<run>/evidence/AT-<k>/.
   Each text file starts with the line "$ <the command that made it>".
   The evidence shows each value of the Then line, with the command that printed it.
   Follow the section Evidence of .claude/plugin/skills/verify/SKILL.md. Run bin/verify launch --client <slug> one time.
   Find each handle with bin/verify browser snapshot before you drive a page.
   Drive each site test in one recorded session, at the size and in the feature of its test:
   bin/verify browser open <route> --size <size> --record <evidence folder> --feature <sub-feature id> --entry "<entry point>".
   Send one bin/verify browser command per user action. The CLI writes each command and the state after it to session.txt.
   Write an ARIA snapshot and a shot for each value of the Then line, with --path in the evidence folder.
   If the data cannot reach a path, run bin/verify browser note --unreachable "<unmet precondition>" after the failed command.
   Never prove that path through a different path. End each session with bin/verify browser close.
   A test with Flow: none: run each command of its When line with bin/verify run --out <evidence folder>/<step> -- <command>.
   Each output.txt holds the command, the stdout, the stderr, and the exit code. Run bin/verify cleanup at the end.
6. If the change alters the pipeline output on purpose, add one line per value to .scratch/<feature>/REBUILD.md,
   in the shape "- <client> <file> <JSON path>: <reason>", with the exact path, such as "- cpc page.json $.leaders[0].rows[3]: <reason>".
   A prose path matches nothing, and the check "Diff the render of main and the PR" goes red. Get the exact list
   with a checkout of main in the scratchpad of your session, <scratchpad>:
   git worktree add --detach <scratchpad>/base main
   python3 scripts/rebuild.py --base <scratchpad>/base --head . --approved .scratch/<feature>/REBUILD.md
   Turn each line "changed but not listed: <client> <file> <path>" into a list line with its reason. Then run git checkout -- clients/ and git worktree remove --force <scratchpad>/base.
7. Commit the evidence. Give no Test verdict. Report the commits, the test count, and each evidence file.

If you cannot make the section true, put back each changed file and return STUCK: <what I tried / what failed / what I need>.

Write all output in Simplified Technical English. Rules: ~/.claude/rules/communication/simplified-technical-english.md.
Active voice, present tense, one instruction per sentence, 20 words or fewer, no -ing as a verb, plain words.
Code, technical names, and quoted output are exempt. Refer to Brian by name.
```

A `STUCK` reply stops the section and each section stacked on it. Tell Brian the reason.

After the builder commits, and before the smoke run, run one comment pass on the diff of the branch against `<base>`:

1. Start the pstack agent `pstack:comment-sicko` with the Agent tool, `subagent_type: pstack:comment-sicko`, in the worktree.
   Give it this scope: "The scope is the diff of this worktree against <base>: <the files of git diff --name-only <base>...HEAD>. Judge only the comment lines that the diff adds. Keep each Python docstring."
   The agent reads no file outside the diff. Reject a delete of a comment line that the diff does not add.
2. Accept or reject each finding by step 2 of the pstack skill `no-comments`, at `<pstack>/skills/no-comments/SKILL.md`.
   Reject a delete of a Python docstring. Reject a delete of the "Use it when:" and "Do not use it when:" lines that the lint rule `design/use-lines` needs.
   Put back each rejected delete with an edit of its file.
3. If the pass leaves a change or an accepted `MUST KILL` flag, start a fresh builder as in this step.
   Give it the accepted flags, the files of the Files box, and the base. It fixes each flag inside the Files box only.
   If its fix changes code, it records again the evidence of each test that the code touches, as step 5 of the brief says.
   It runs `make check-fast BASE=<base>`, and it commits the deletes and the fixes in one commit.

One round only. Each open flag goes in the PR body. The pass asks Brian nothing.

## Step 5: the smoke run

Run the smoke run of each section before its Judge. Run one smoke run at a time.

1. Pick the features with `bin/verify pick --base <base>` in the worktree. Add each feature that a test of the Live box names.
2. Source `~/.secrets` in the same shell for a feature that calls Claude. Never print a key.
3. Run `bin/verify smoke --out .scratch/<run>/evidence/smoke <feature> ...`. The folder gets `smoke.log` and the proof of each size.
   The run uses the live instance when Doctor is green, so it builds nothing. Otherwise it launches its own instance and stops it.
4. Commit the smoke folder. A test with `Flow: none` gets no feature here. Its `output.txt` is its evidence.

Skip the smoke run when the diff has no change under `apps/site/` or `apps/api/` and each test says `Flow: none`.
A red smoke run gets one fix round. A red smoke run after the fix round stops the section before the Judge. Tell Brian the log.

Then run the property run of the section, after its smoke run and before its Judge (ADR 0049). Run one property run at a time.

1. Run `git diff --name-only <base>...HEAD -- apps/site 'packages/*/site' apps/api` in the worktree. An empty output skips the property run.
2. Make a temp folder `<tmp>` outside the repo. One trace is 20 to 30 MB.
3. Run `bin/verify property-run --out <tmp>/desktop --time 3m`.
4. Then run `bin/verify property-run --out <tmp>/phone --time 3m --width 390 --height 660`.
5. A clean run prints `Property run: <N> states, 0 violations`, then a last line that starts with `ok:`.
6. Copy each `run.log` to `.scratch/<run>/evidence/property/desktop.log` and `phone.log`, and commit them. Never commit a `run.trace`.

A red property run stops the section before the Judge and the PR, with one exception below. Read the trace with `bombadil browser inspect <tmp>/<size>/run.trace`
from `apps/site`. Follow the same actions on `main`.

- If `main` does not show the fault, the diff caused it. The section stays stopped. A fresh builder fixes it and adds one fixed test. A property run after the fix proves the fix.
- If `main` shows the same fault, file it in the queue section `Bugs` with `python3 scripts/queue.py add`, and tell Brian.
  Then the section goes on, because the diff did not cause the fault. The PR body names the fault that `main` also has.

A second property run with no fix is never the answer to a red run. No CI job runs it, because a run has no seed (ADR 0049).

## Step 6: the Judge

1. Run `git hash-object .scratch/<feature>/PLAN.md` for the SHA.
2. Start a fresh subagent with the Agent tool, with `subagent_type: general-purpose` and `model: opus`. Never use a fork. Give it this brief, and nothing else:

````text
You are the Judge of the tests of one section of a plan. You did not build the work. Give each test a Test verdict from its evidence only.

Read only the Live box of the section PR-<n> of <worktree>/.scratch/<feature>/PLAN.md, the folder <worktree>/.scratch/<run>/evidence/,
and <worktree>/.scratch/<feature>/REBUILD.md if it exists. The folder evidence/smoke/ holds smoke.log and the proof files of the smoke run.
Read no code, no diff, and no other file. Run no git command.

For each test AT-<k> of the Live box: skip a test with the word Retired in its title. Read its Then line. Open each file
of evidence/AT-<k>/. Look at each image. The first line of each text file is the command that made it.
A site test has session.txt, the record of the drive. Its first line is the open command, then the sub-feature id and the
entry point. Each line that starts with "$ " is one command, and the lines under it are its result and the state of the page after it.
Give PASS only if the files show that the Then line is true. Give FAIL if a file is missing or the files show something else.
Give BLOCKED if the test cannot run as written. Give BLOCKED to a test whose session.txt has an unreachable: line, unless its Then line asks for that line.
A FAIL or a BLOCKED gets one sentence of reason.
If REBUILD.md exists, give FAIL to a test whose reason in it fits no Then line.

Write <worktree>/.scratch/<run>/VERDICTS.md with exactly this shape:

PLAN.md: <PLAN.md SHA>

Test verdicts
AT-1: PASS
AT-2: FAIL <reason>

Then reply with the full text of the file.
````

3. Run `python3 scripts/verdict.py .scratch/<feature>/PLAN.md --verdicts .scratch/<run>/VERDICTS.md`. Add `--section PR-<n>` for a plan with more sections.
4. Commit `VERDICTS.md` alone with the message `Record the Test verdicts of the Judge`. Each round is one commit.
5. `0 offenses.` goes to step 7. A shape offense gets a fresh Judge. A `verdict/not-pass` with FAIL gets the fix round below.

The fix round is in [`fix-round.md`](fix-round.md). Its Judge gets the lines of ["Some tests only"](fix-round.md#some-tests-only) and "After a fix".

A test with BLOCKED, or with FAIL after the fix round, stops the section. Push nothing, and open no PR for the section or for
a section stacked on it. Give Brian each such test and the reason of the Judge, quoted from `VERDICTS.md`.

## Step 7: the PR

1. Push the branch with `git push -u origin <branch>`.
2. Write the body in the scratchpad of the session, per `opening-a-pr.md`, in STE. Link `VERDICTS.md` and `evidence/` at the head SHA.
3. Run `python3 scripts/names.py <body file> "<title>"`. It must pass.
4. Run `gh pr create --base <base> --head <branch> --title "<title>" --body-file <body file>`. The base is `main` for a section on `<feature>`.
5. Run `gh pr checks <PR number> --watch`. On a red check, read the raw job log first. Fix the cause in a new commit, then push.
6. A check that is red two times stops the section. Tell Brian the failed test.

Never write the line `Test verdicts` or `AT-<k>: PASS` in a PR comment. Those lines belong to Brian, who blocks a merge with them. `4ag:babysit` acts on his comment.

## The end

1. Run `python3 scripts/worktree.py --remove <branch>` for each section with an open PR.
2. Give Brian each PR with its Test verdicts, each stopped section with its reason, and each section that waits.
3. Tell Brian that a stacked PR targets the branch of its parent PR. After the parent merges, its base must be `main`.
   GitHub changes it when the merge deletes the parent branch. Otherwise run `gh api -X PATCH repos/{owner}/{repo}/pulls/<PR number> -f base=main`.

## License of the copied text

The steps above copy and change text of pstack 0.15.51 (`github.com/cursor/plugins`, folder `pstack`), under this notice:

Copyright (c) 2026 Lauren Tan

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
