---
name: fix
description: Fix a bug or make a small change of this repo, with one green PR that shows the red and green proof. Use when Brian describes a bug or a small change, or names a task in the queue sections Bugs or Quick Wins.
argument-hint: '<description> | <queue task name>'
---

# Fix

This skill is a variation of the pstack playbook `bug-fix`, pstack 0.15.51, at
`<pstack>/skills/poteto-mode/playbooks/bug-fix.md`. `<pstack>` is `~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51`.
Read the playbook, `opening-a-pr.md` beside it, and `<pstack>/docs/harness/claude-code.md` first. The steps below
replace the playbook where they differ (ADR 0042):

1. The input is a description, or a task of the queue sections `Bugs` or `Quick Wins`.
2. One worktree, one branch, and one PR. The branch is `bug-<slug>` for a bug, or `win-<slug>` for a small change with no bug.
3. A builder subagent on `opus` with `effort: medium` runs `make check-fast` only. No `architect`, `interrogate`, `why`, or `/loop` step runs.
4. A small change with no bug shows its new test red, then green.
5. A change to `apps/site/` or `apps/api/` also gets the smoke run of the `4ag:verify` skill.
6. No Judge and no check `verdict` apply. The red and green proof in the PR body is the evidence.
7. Nobody merges, rebases a pushed branch, or pushes with force. Brian merges.
8. STE is the style. No `/deslop`, `control-ui`, or Bugbot step runs. A PR title and body never name a league manager or a team.

A change that needs a new term in `GLOSSARY.md`, an ADR, a new page, or a new shape of a data file is too large for one PR, so it goes to `4ag:plan`.

## Step 1: before you start

1. In the main checkout, run `git fetch origin main`, then `git merge --ff-only origin/main` on `main`.
2. Run `python3 scripts/preflight.py fix`.
3. Try the input as a queue task: `python3 scripts/queue.py take "<name>" bugs/probe --dry-run`. It prints the title and the text of the task.
   The warning "the queue has no open task" means the input is the words of Brian. A failed call prints a warning and exits 0. Go on.
4. Write one done condition of one sentence. Choose a slug of two to four lowercase words with hyphens.
5. Run `python3 scripts/worktree.py <branch> main`. If it fails to install, run `pnpm install` in `apps/site/` and `uv sync --all-packages` at the root of the worktree.

## Step 2: the builder

Start a fresh subagent with the Agent tool, with `subagent_type: general-purpose`, `model: opus`, and `effort: medium`. Give it this brief:

```text
Read <pstack>/skills/poteto-mode/worker.md before anything else.

Fix this in the 4thandgoal repo: <title>. Done condition: <done condition>.
Work only in the worktree <absolute path>, on the branch <branch>. Read AGENTS.md and the AGENTS.md of each app you change.
Use Node 24 or later. node is a lazy zsh function on this Mac, and export PATH fails with exit 126,
so run unset -f node first, or call pnpm exec node.

1. Load the skill diagnosing-bugs for a bug, or tdd for a change with no bug, with the Skill tool.
2. Write one command that fails on the bug, or on the old behavior. Its failure must show the done condition, not an import error.
   The test calls a function that exists, or you add an empty function first.
3. Use real data or the one fake of a port (ADR 0015). Add no mock.
4. Run the command before the fix. Save the command and its whole failed output. The hook blocks a commit with a red test.
5. Fix the root cause. Run the same command, character for character. It must pass. Save its whole output.
6. Run make check-fast BASE=main at the root of the worktree. It must pass. Run no full suite.
7. Commit the test and the fix together, with a plain git commit. The hook must pass. Never use --no-verify. Push nothing.
8. Report the root cause, the commit, the command, and both outputs verbatim.

If no command goes red on the bug, put back each changed file and return STUCK: <what I tried / what failed / what I need>.
If the fix needs a new glossary term, an ADR, a new page, or a new shape of a data file, return TOO LARGE: <what it needs>.

Write all output in Simplified Technical English. Rules: ~/.claude/rules/communication/simplified-technical-english.md.
Active voice, present tense, one instruction per sentence, 20 words or fewer, no -ing as a verb, plain words.
Code, technical names, and quoted output are exempt. Refer to Brian by name.
```

A `STUCK` reply stops the run. Tell Brian the reason. A `TOO LARGE` reply stops the run too. Give Brian one line he can run:
`4ag:plan <what the change does>, so that <the goal it serves>`.

After the builder commits, and before the smoke run, run one comment pass on the diff of the branch against `main`:

1. Start the pstack agent `pstack:comment-sicko` with the Agent tool, `subagent_type: pstack:comment-sicko`, in the worktree.
   Give it this scope: "The scope is the diff of this worktree against main: <the files of git diff --name-only main...HEAD>. Judge only the comment lines that the diff adds. Keep each Python docstring."
   The agent reads no file outside the diff. Reject a delete of a comment line that the diff does not add.
2. Accept or reject each finding by step 2 of the pstack skill `no-comments`, at `<pstack>/skills/no-comments/SKILL.md`.
   Reject a delete of a Python docstring. Reject a delete of the "Use it when:" and "Do not use it when:" lines that the lint rule `design/use-lines` needs.
   Put back each rejected delete with an edit of its file.
3. If the pass leaves a change or an accepted `MUST KILL` flag, start a fresh builder as in this step.
   Give it the accepted flags, the files of the diff, and the command of the proof. It fixes each flag inside those files only.
   If its fix changes code, it runs the command of the proof again and saves the whole output for the PR body.
   It runs `make check-fast BASE=main`, and it commits the deletes and the fixes in one commit.

One round only. Each open flag goes in the PR body. The pass asks Brian nothing.

## Step 3: the smoke run

Skip the smoke run when the diff has no change under `apps/site/` or `apps/api/`.

1. Pick the features with `bin/verify pick --base main` in the worktree.
2. Source `~/.secrets` in the same shell for a feature that calls Claude. Never print a key.
3. Run `bin/verify smoke --out <scratch>/smoke <feature> ...`. `<scratch>` is the scratchpad of the session. Keep `smoke.log` out of the repo.
   The run uses the live instance when Doctor is green, so it builds nothing. Otherwise it launches its own instance and stops it.
4. A red smoke run gets one fix round from a fresh builder. A second red run stops the run. Tell Brian the log.

Then run the property run, after the smoke run and before the PR (ADR 0049). Run one property run at a time.

1. Run `git diff --name-only main...HEAD -- apps/site 'packages/*/site' apps/api` in the worktree. An empty output skips the property run.
2. Run `bin/verify property-run --out <scratch>/property/desktop --time 3m`. One trace is 20 to 30 MB.
3. Then run `bin/verify property-run --out <scratch>/property/phone --time 3m --width 390 --height 660`.
4. A clean run prints `Property run: <N> states, 0 violations`, then a last line that starts with `ok:`.
5. Keep each `run.log` out of the repo, because it holds team names. Never commit a `run.trace`.

A red property run stops the run before the PR, with one exception below. Read the trace with `bombadil browser inspect <scratch>/property/<size>/run.trace`
from `apps/site`. Follow the same actions on `main`.

- If `main` does not show the fault, the diff caused it. The run stays stopped. A fresh builder fixes it and adds one fixed test. A property run after the fix proves the fix.
- If `main` shows the same fault, file it in the queue section `Bugs` with `python3 scripts/queue.py add`, and tell Brian.
  Then the run goes on, because the diff did not cause the fault.

A second property run with no fix is never the answer to a red run. No CI job runs it, because a run has no seed (ADR 0049).

## Step 4: the PR

1. Push the branch with `git push -u origin <branch>`.
2. Write the body in `<scratch>`, per `opening-a-pr.md`. Put the root cause under `## Why`.
3. Under `## Verification`, quote the failed output before the fix, and the passed output after the fix, from the same command.
   Name the command, and the SHA of the commit. Add the last line of `smoke.log` and the features that ran, if step 3 ran.
   Add the line `Property run:` and the last line of each property run, if it ran. Add no other line of a `run.log`.
   Name the fault that `main` also has, if step 3 found one, with no team name.
4. Run `python3 scripts/names.py <body file> "<title>"`. It must pass.
5. Run `gh pr create --base main --head <branch> --title "<title>" --body-file <body file>`.
6. Run `gh pr checks <PR number> --watch`. On a red check, read the raw job log first. Fix the cause in a new commit, then push.
   A check that is red two times stops the run. Tell Brian the failed test.

## Step 5: the queue

Do this step only for a queue task. The folder is `bugs` for a bug, or `quick-wins` for a change with no bug.

1. Run `python3 scripts/queue.py take "<name>" <folder>/pr/<PR number>`. The key line of the task now names the PR.
2. Run `python3 scripts/queue.py wait <folder> merge-pr <PR number>`.

The Merge sweep of the next `4ag` skill completes both tasks after Brian merges.

## The end

1. Run `python3 scripts/worktree.py --remove <branch>`.
2. Give Brian the PR address as a bare URL, the root cause, and the state of the checks.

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
