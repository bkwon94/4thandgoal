Source: .scratch/agent-text-checks/RECORD.md at 49398ffb, the section "AT-57". Copied as it is. The runs of that section are at aaca3664 or 57ddb376, as the file says.

## AT-57: each added line of the text diff

Command: `git diff -U0 main...HEAD` at `aaca3664` of the 29 in-scope files. The ticket or fix id of each line comes from `git blame` at the head. This list gives no verdict.

The kinds:

- **Run**: one sentence "Run `python3 scripts/<name>.py <arguments>`.", after an optional list number or indent.
- **Run, with more words**: a Run of a script of this spec, with more words in the same line.
- **condition line**: a kept line that loses its command and ends in a colon. The Run line follows it.
- **renumber**: a kept line with only its list number changed.
- **step reference**: a kept line with a changed step number in its text.
- **cut**: a kept line with words removed and no word added. A comma or a colon can become a period.
- **new words**: a line with words that the old text did not hold.
- **blank**: an empty line after a Run line.
- **tracker data**: a row of `docs/agents/state.md`. The close of the tickets removed the one row of this spec, so no line has this kind now.

No added line is a join of two kept lines.

| Kind | Lines |
| --- | ---: |
| Run | 27 |
| Run, with more words | 0 |
| condition line | 5 |
| renumber | 21 |
| step reference | 2 |
| cut | 26 |
| new words | 8 |
| blank | 9 |
| tracker data | 0 |
| **Total** | **98** |

A line of two kinds, such as "step reference; renumber", counts under its first kind.

| Line | Ticket or fix | Kind | Text |
| --- | --- | --- | --- |
| `AGENTS.md:9` | 01 | cut (the comma becomes a period) | The root holds one uv workspace and one pnpm workspace. |
| `AGENTS.md:25` | 01 | cut | 1. `main` is the record branch. |
| `apps/site/AGENTS.md:43` | 06 | cut | The preload gives each test a `fetch` that rejects each call to a host other than `localhost` or `127.0.0.1`, as when the API is down. So no ... |
| `apps/site/AGENTS.md:49` | 06 | cut | - `requestAnimationFrame` runs about 60 frames each second. Each callback of one frame gets the same time. The frame timer keeps the real `s ... |
| `apps/site/AGENTS.md:51` | 06 | cut | - A `spyOn(Storage.prototype, "getItem")` acts on `localStorage` and `sessionStorage`, also after the first call. |
| `.codex/config.toml:8` | 01 | cut | # The GitHub ruleset on main and the skill text keep agents off main, not this sandbox (ADR 0019). |
| `docs/agents/codex.md:4` | H4 | cut | Brian does each step by hand, once. |
| `docs/agents/codex.md:6` | H4 | cut | Do the steps in order. If a check fails, stop. |
| `docs/agents/codex.md:94` | 13 | Run | Run `python3 scripts/codex_doctor.py`. |
| `docs/agents/triage-labels.md:12` | 03 | cut (tail of the cell) | \| none                       \| `in-review`          \| Merged into its spec branch \| |
| `implement/SKILL.md:17` | 08 | step reference (step 5 becomes step 3) | Then pull the triage of Brian into the Spec worktree. See step 3 of [The Spec branch](build.md#the-spec-branch). |
| `implement/SKILL.md:21` | 07 | Run | Run `python3 scripts/preflight.py implement <slug>`. |
| `implement/SKILL.md:22` | 07 | blank | (blank) |
| `implement/SKILL.md:25` | 07 | renumber | 3. Read the PRD, `ACCEPTANCE.md`, each ticket, `docs/agents/issue-tracker.md`, and the Workflow section of `GLOSSARY.md`. |
| `implement/build.md:11` | 08 | Run | 1. Run `python3 scripts/worktree.py <slug> main`. |
| `implement/build.md:12` | 08 | renumber | 2. If `main` has commits that the Spec branch does not have, run `git merge --no-edit main` in the Spec worktree. A conflict stops the build ... |
| `implement/build.md:13` | 08 | renumber | 3. Run `python3 scripts/queue.py pull <slug>` in the Spec worktree. Commit each changed `Status:` line. |
| `implement/build.md:17` | P4 | Run | Run `python3 scripts/frontier.py <slug>`. |
| `implement/build.md:25` | 08 | Run | 1. Run `python3 scripts/worktree.py <slug>-<NN> <slug>`. |
| `implement/build.md:26` | 08 | renumber | 2. Start a fresh subagent. Give it the brief below. Start the subagents of one frontier at the same time, within the limit of the harness. |
| `implement/build.md:58` | 08 | Run | 1. Run `python3 scripts/merge_ticket.py <slug>-<NN>`. |
| `implement/build.md:59` | 08 | step reference (step 5 becomes step 3); renumber | 2. If the merge has a conflict, resolve it yourself in the Spec worktree. Load the skill `resolving-merge-conflicts`. Start no subagent for  ... |
| `implement/build.md:60` | 08 | cut | 3. If the check fails, send the failure to the subagent of the ticket, with the conflicted files and the red output. |
| `implement/build.md:61` | 08 | renumber | 4. Find the frontier again, and build each new ticket. |
| `implement/build.md:80` | P4 | condition line (a cut that ends in a colon, before a Run line) | 6. For each group: |
| `implement/build.md:81` | P4 | Run |    Run `python3 scripts/worktree.py <slug>-fix-<letter> <slug>`. |
| `implement/build.md:83` | 08 | new words ("Skip steps 6 and 9, the Status and the frontier" becomes "Skip step 4, the frontier") | 8. Merge each fix branch into the Spec branch under the merge rule of stage 1, one at a time. Read `<slug>-fix-<letter>` for `<slug>-<NN>`.  ... |
| `implement/evidence.md:5` | 03 | cut | The evidence states what the instrument showed. Only the Judge gives a Test verdict, in stage 4 (ADR 0026). |
| `implement/evidence.md:137` | 03 | cut | Set the `Action` of each entry to one of three values. Set the action of each entry before the evidence commit. |
| `implement/judge.md:84` | 03 | cut | A FAIL gets one fix round. |
| `implement/judge.md:114` | 10 | Run | 1. Run `python3 scripts/judge_diff.py .scratch/<slug>/VERDICTS.md AT-<n> AT-<m>`. |
| `implement/judge.md:115` | 10 | new words ("If another line changed," becomes "On an Offense,") | 2. On an Offense, run `git checkout -- .scratch/<slug>/VERDICTS.md`. Then start a fresh Judge on the named tests. |
| `implement/judge.md:134` | 03 | cut | Never change `ACCEPTANCE.md` to make a test pass. An acceptance test changes only with `4ag:to-acceptance` and Brian. After Brian approves a ... |
| `implement/pr.md:20` | 03 | Run |    Run `python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --feature .scratch/<slug> --commits  ... |
| `implement/pr.md:29` | 02 | Run |    Run `python3 scripts/names.py <file> "<the PRD title>"`. |
| `plan/SKILL.md:23` | 07 | Run | Run `python3 scripts/preflight.py plan`. |
| `plan/SKILL.md:24` | 07 | blank | (blank) |
| `plan/SKILL.md:57` | 09 | cut | 1. Work in the worktree of the Spec branch `<slug>`. Run `python3 scripts/queue.py pull <slug>` there, and commit each changed `Status:` lin ... |
| `plan/SKILL.md:58` | P4 | condition line (a cut that ends in a colon, before a Run line) | 2. Choose the decision ticket that Brian names. Otherwise: |
| `plan/SKILL.md:59` | P4 | Run |    Run `python3 scripts/frontier.py <slug> --decisions`. |
| `quick/SKILL.md:23` | 07 | Run | Run `python3 scripts/preflight.py quick`. |
| `quick/SKILL.md:24` | 07 | blank | (blank) |
| `quick/SKILL.md:27` | 07 | renumber | 3. Read `docs/agents/issue-tracker.md`, ADR 0033 in `docs/adr/`, and the Workflow section of `GLOSSARY.md`. |
| `quick/SKILL.md:72` | 08 | Run | 2. Run `python3 scripts/worktree.py <branch> main`. |
| `quick/SKILL.md:73` | 08 | renumber | 3. In the worktree, write the quick file in the shape of [`format.md`](format.md). The path is `.scratch/bugs/<slug>.md` for Bugs, or `.scra ... |
| `quick/SKILL.md:74` | 08 | renumber | 4. Commit the quick file with the message `Quick run: <title>`. The hook must pass. |
| `quick/SKILL.md:75` | 08 | renumber | 5. For each item from the queue, run `python3 scripts/queue.py take "<task name>" <path of the quick file>`. This puts the key line first in ... |
| `quick/SKILL.md:76` | 08 | renumber | 6. Run `python3 scripts/queue.py push <path of the quick file>`. The task gets the label `in-progress`. |
| `quick/SKILL.md:171` | 02 | Run | 4. Run `python3 scripts/names.py <file> "<prefix> <title>"`. |
| `quick/SKILL.md:193` | 10 | cut | - Never write a Test verdict. See [`judge.md`](judge.md). |
| `quick/format.md:115` | 10 | cut | Only the quick Judge gives a Test verdict. See [`judge.md`](judge.md). |
| `quick/format.md:164` | 02 | cut | Write each item in terms of code and behavior, never a person. The quick file may hold a name. The PR may not. |
| `quick/judge.md:33` | 10 | new words (", the path of the quick file," and "other"; AT-45 asks for them) | Give it the brief below, word for word. Fill in question 1 for the kind of the run, the path of the quick file, and the items. Add nothing e ... |
| `quick/judge.md:52` | 10 | new words ("except the quick file" and "more"; AT-45 asks for them) | Run no command. Read no code, no diff, and no git history. Read no file except the quick file, with one more exception: open an image file t ... |
| `quick/judge.md:74` | 10 | new words (a new instruction to the quick Judge; AT-45 asks for it) | Write each line into <path of the quick file>, from `Test verdict:` to its end, in place of the `Test verdict:` line of its item. Change no  ... |
| `quick/judge.md:75` | 10 | blank | (blank) |
| `quick/judge.md:81` | 10 | new words (the heading "Copy and commit the reply" becomes "Check and commit the round") | ## Check and commit the round |
| `quick/judge.md:83` | P4 | Run (the judge_diff line, with its arguments in the plain shape) | 1. Run `python3 scripts/judge_diff.py <path of the quick file> <the item numbers of the brief>`. |
| `quick/judge.md:84` | 10 | new words (the Offense step after the judge_diff Run line) | 2. On an Offense, run `git checkout -- <path of the quick file>`. Then start a fresh quick Judge with the same brief. |
| `quick/judge.md:85` | 10 | renumber | 3. Commit the file alone, with the message `Record the Test verdicts of the quick Judge`. The hook must pass. |
| `quick/judge.md:102` | 10 | new words (the new heading name) | 5. Check and commit the round, as above. |
| `retro/SKILL.md:25` | 07 | Run | Run `python3 scripts/preflight.py retro`. |
| `retro/SKILL.md:26` | 07 | blank | (blank) |
| `retro/SKILL.md:29` | 07 | renumber | 3. Read ADR 0033 in `docs/adr/` and the Workflow section of `GLOSSARY.md`. |
| `retro/SKILL.md:42` | 12 | Run | Run `python3 scripts/retro_run.py <argument>`. |
| `retro/SKILL.md:44` | 12 | renumber | 1. For both, read the PR comments: `gh pr view <PR number> --comments`. Note each FAIL from Brian and each review comment. |
| `retro/SKILL.md:45` | 12 | renumber | 2. For a spec build, read the logs of the subagents too. The struggle of a ticket shows in the log of its subagent. |
| `retro/SKILL.md:46` | 12 | renumber | 3. Name each record file that you read in the reply, such as `EVIDENCE.md` and `VERDICTS.md`, and the id of each CI run. |
| `retro/SKILL.md:47` | 12 | renumber | 4. Name each log file that you read in the reply, with its full path. |
| `retro/SKILL.md:97` | 02 | renumber | 2. Run `python3 scripts/queue.py add <section> "<title>" --description "<text>"`. The section is `Bugs`, `Quick Wins`, or `Ideas`. Make each ... |
| `review/SKILL.md:19` | 07 | Run | Run `python3 scripts/preflight.py review`. |
| `review/SKILL.md:20` | 07 | blank | (blank) |
| `review/SKILL.md:22` | 07 | renumber | 2. Read the PR: `gh pr view <PR number> --json number,state,baseRefName,headRefName,headRefOid,url`. If it is not open, or its base is not ` ... |
| `review/SKILL.md:23` | P4 | condition line (a cut that ends in a colon, before a Run line); renumber | 3. The head branch is the Spec branch `<slug>`. Find its worktree with `git worktree list`. If it has none: |
| `review/SKILL.md:24` | P4 | Run |    Run `python3 scripts/worktree.py <slug> main`. |
| `review/SKILL.md:25` | 07 | renumber | 4. Run `git pull --ff-only` in the worktree. Read `.scratch/<slug>/PRD.md` and `.scratch/<slug>/ACCEPTANCE.md`. |
| `review/SKILL.md:29` | 11 | cut (the colon and the two bullets go; the colon becomes a period); renumber | 1. Read the comments with the commands of [`github.md`](github.md). Find each comment that needs an action. |
| `review/SKILL.md:34` | 11 | cut | 6. Reply to each comment, as [`github.md`](github.md#replies) shows. |
| `review/SKILL.md:35` | 11 | cut inside the line | 7. Post one round comment: one line for each action. Give Brian the same list in the session. |
| `review/SKILL.md:42` | H3 | cut | \| A FAIL from Brian \| One finding. A correction commit, built with `tdd` when it changes behavior. Then new evidence for that test with [` ... |
| `review/SKILL.md:53` | H3 | cut | - Never write a Test verdict of your own in `VERDICTS.md`. Only a fresh Judge gives one. Each round is one commit `Record the Test verdicts  ... |
| `review/github.md:3` | 11 | cut | Run each command in the worktree of the Spec branch. Write each file in a scratch folder outside the repo, `<scratch>`, not in the worktree. |
| `review/github.md:7` | 11 | Run | Run `python3 scripts/review_round.py threads <PR number> --comments-out <scratch>/comments.json`. |
| `review/github.md:28` | 11 | cut | Write each reply to a file. |
| `review/github.md:30` | P4 | condition line (a cut that ends in a colon, before a Run line) | - A reply in a review thread: |
| `review/github.md:31` | P4 | Run |   Run `python3 scripts/review_round.py reply <PR number> --thread <databaseId> --body-file <file>`. |
| `review/github.md:32` | P4 | cut (the gh command goes; the Run line follows) | - A reply to a PR comment or a review body: Quote the first line of the comment, so Brian sees which one it answers. |
| `review/github.md:33` | P4 | Run |   Run `python3 scripts/review_round.py reply <PR number> --body-file <file>`. |
| `review/github.md:34` | P4 | condition line (a cut that ends in a colon, before a Run line) | - The round comment: |
| `review/github.md:35` | P4 | Run |   Run `python3 scripts/review_round.py round <PR number> --body-file <file>`. |
| `to-acceptance/SKILL.md:19` | 07 | Run | Run `python3 scripts/preflight.py to-acceptance <slug>`. |
| `to-acceptance/SKILL.md:20` | 07 | blank | (blank) |
| `to-acceptance/SKILL.md:21` | 07 | renumber | 1. Read the spec. Read this conversation for the example values, the limits, and the failure cases that Brian named. |
| `to-spec/SKILL.md:17` | 07 | Run | Run `python3 scripts/preflight.py to-spec`. |
| `to-spec/SKILL.md:18` | 07 | blank | (blank) |
| `to-tickets/SKILL.md:19` | 07 | Run | Run `python3 scripts/preflight.py to-tickets <slug>`. |
| `to-tickets/SKILL.md:20` | 07 | blank | (blank) |
| `to-tickets/SKILL.md:22` | 07 | renumber | 2. Read both files, `docs/agents/issue-tracker.md`, and `docs/agents/state.md`. |

Paths of skill files start at `.claude/plugin/skills/`.

Other facts of the scope:

- `apps/pipeline/AGENTS.md` and `docs/agents/domain.md` have no change.
- `GLOSSARY.md` is outside the 29 files. It gets three new terms, `Rule test`, `Offense`, and `Step script`, from the planning commit `da0d2332` and not from a ticket.
- `.claude/plugin/skills/quick/format.md` keeps a list numbered 2, 3, 4, 6, 7, 8, 9, because ticket 05 cut items 1 and 5 and changed no number.
