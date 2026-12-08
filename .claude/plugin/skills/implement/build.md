# The build and the review

Stages 1 and 2 of `4ag:implement`. The main checkout is the repo root on `main`. Run each `git worktree` command there.

Put Node 24 or later first on PATH (see Commits in AGENTS.md). Your own merge commits and `make check-fast` runs need it too.

## Stage 1: the build

### The Spec branch

1. Run `python3 scripts/worktree.py <slug> main`.
2. If `main` has commits that the Spec branch does not have, run `git merge --no-edit main` in the Spec worktree. A conflict stops the build: tell Brian.
3. Run `python3 scripts/queue.py pull <slug>` in the Spec worktree. Commit each changed `Status:` line.

### The frontier

The frontier is each ticket whose Status is not `done`, `in-review`, `blocked`, or `wontfix`, and whose blockers are each `done` or `in-review`. Read the lines with `grep -H '^\*\*' .scratch/<slug>/issues/*.md` in the Spec worktree.

If the frontier is empty and no ticket is `ready-for-agent`, go to stage 2.

### Build one ticket

For each ticket `<NN>` of the frontier:

1. Run `python3 scripts/worktree.py <slug>-<NN> <slug>`.
2. Start a fresh subagent. Give it the brief below. Start the subagents of one frontier at the same time, within the limit of the harness.

The brief of the subagent:

```text
Build ticket <NN> of the feature <slug> in the 4thandgoal repo.

Work only in the worktree <absolute path of .claude/worktrees/<slug>-<NN>>, on the branch <slug>-<NN>.
Read AGENTS.md, the AGENTS.md of each app you change, .scratch/<slug>/PRD.md, .scratch/<slug>/ACCEPTANCE.md,
and .scratch/<slug>/issues/<NN>-*.md.

Put Node 24 or later first on PATH (see Commits in AGENTS.md).

1. Load the skill `tdd`. Build the behavior of the ticket test-first, with real data and no mock.
2. Tick each box of the ticket that a test or a real run proves. Leave the Status line as it is.
3. Run `make check-fast BASE=<slug>` at the root of the worktree. It must pass.
4. Commit with a plain `git commit`. The hook must pass. Never use --no-verify.
5. Push nothing. Start no dev server: the evidence stage runs after the merge.
6. Report the commit ids and the test count.

If you cannot make the ticket true, put back each file that you changed, and return
`STUCK: <what I tried / what failed / what I need>`.

Write all output in Simplified Technical English. Rules: `~/.claude/rules/communication/simplified-technical-english.md`.
Active voice, present tense, one instruction per sentence, 20 words or fewer, no `-ing` as a verb, plain words.
Code, technical names, and quoted output are exempt. Refer to Brian by name.
```

### Merge one ticket

Merge one ticket at a time, in the Spec worktree. The other subagents continue meanwhile. This is the merge rule. Stage 2 uses it for each fix branch too.

1. Run `python3 scripts/merge_ticket.py <slug>-<NN>`.
2. If the merge has a conflict, resolve it yourself in the Spec worktree. Load the skill `resolving-merge-conflicts`. Start no subagent for the conflict: a send-back costs 10 to 40 minutes per ticket. Commit the merge with the hook. If the hook fails, go to step 3 with its output.
3. If the check fails, send the failure to the subagent of the ticket, with the conflicted files and the red output.
4. Find the frontier again, and build each new ticket.

### A blocked ticket

If a subagent returns `STUCK`, or a ticket conflicts with the spec or an ADR:

1. Set the Status of the ticket to `blocked` in the Spec worktree. Add the reason as a comment under `## Comments`. Commit. Then run `python3 scripts/queue.py push <path of the ticket>`.
2. Remove the ticket worktree with `git worktree remove --force`. Keep the branch for a second start.
3. Continue with each ticket that the blocked ticket does not block.

**Stop rule of stage 1.** Go to stage 2 when the frontier is empty and no subagent works. Each ticket is then `in-review`, `blocked`, or behind a `blocked` ticket. If no ticket is `in-review`, stop. Tell Brian which tickets are blocked and why.

## Stage 2: the review

1. In the Spec worktree, load the skill `code-review`. The fixed point is `main`. The spec is `.scratch/<slug>/PRD.md`.
2. If you do not fix a finding, write down its id and the reason, such as a conflict with an ADR. The PR body lists it.
3. List the files that each finding to fix changes.
4. Sort the findings into groups that share no file. Two findings that share a file go in the same group. Give each group a letter: `a`, `b`, and so on.
5. Check that no two groups share a file. Write the table of the groups, with the findings and the files of each.
6. For each group, run `python3 scripts/worktree.py <slug>-fix-<letter> <slug>`.
7. Start a fresh subagent per group. Start the subagents of all groups at the same time, within the limit of the harness. Give each one the brief below.
8. Merge each fix branch into the Spec branch under the merge rule of stage 1, one at a time. Read `<slug>-fix-<letter>` for `<slug>-<NN>`. Skip step 4, the frontier.
9. Run `make check-fast BASE=main` again. The CI check `Check` on the PR runs the full check.

The brief of a fix subagent:

```text
Fix the review findings of group <letter> of the feature <slug> in the 4thandgoal repo.

Work only in the worktree <absolute path of .claude/worktrees/<slug>-fix-<letter>>, on the branch <slug>-fix-<letter>.
Read AGENTS.md, the AGENTS.md of each app you change, and .scratch/<slug>/PRD.md.

Put Node 24 or later first on PATH (see Commits in AGENTS.md).

The findings, each with its id, its text, and its files:
<the findings of the group>

1. Fix each finding in its own commit. Name the finding id in the commit message.
2. Change only the files of the group. If a fix needs another file, stop and report it.
3. Run `make check-fast BASE=<slug>` at the root of the worktree before each commit. It must pass.
4. Commit with a plain `git commit`. The hook must pass. Never use --no-verify.
5. Push nothing. Start no dev server.
6. Report the commit id of each finding.

If you cannot fix a finding, put back each file that it changed, and report
`STUCK: <finding id> / <what I tried / what failed / what I need>`.

Write all output in Simplified Technical English. Rules: `~/.claude/rules/communication/simplified-technical-english.md`.
Active voice, present tense, one instruction per sentence, 20 words or fewer, no `-ing` as a verb, plain words.
Code, technical names, and quoted output are exempt. Refer to Brian by name.
```

**Stop rule of stage 2.** If the check fails after the fixes, stop. Tell Brian the failed rule and the commit that broke it.
