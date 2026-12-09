# The GitHub commands of a round

Run each command in the worktree of the Spec branch. Write each file in a scratch folder outside the repo, `<scratch>`, not in the worktree.

## The review threads

Run `python3 scripts/review_round.py threads <PR number> --comments-out <scratch>/comments.json`.

## The Test verdicts

The verdict check reads `VERDICTS.md` of the Judge and the same comments, so use its script:

```sh
python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --evidence .scratch/<slug>/EVIDENCE.md --comments <scratch>/comments.json --owner "$(gh repo view --json owner --jq .owner.login)"
```

Each offense names its rule:

- `verdict/brian-fail` names a test with FAIL or BLOCKED from Brian. Its line in his latest Test verdicts comment holds his note. It needs an action.
- `verdict/not-pass` names a test with FAIL or BLOCKED from the Judge. Its line in `VERDICTS.md` holds the reason of the Judge.
- `verdict/stale-acceptance` or `verdict/stale-evidence` means the file changed after the Judge read it. Run a fresh Judge.
- `verdict/missing`, `verdict/unknown`, `verdict/duplicate`, or `verdict/no-verdicts` means `VERDICTS.md` does not match `ACCEPTANCE.md`. Run a fresh Judge on those tests.

A comment of Brian with no FAIL and no BLOCKED gives no offense. Brian never needs to post PASS.

## Replies

Write each reply to a file.

- A reply in a review thread:
  Run `python3 scripts/review_round.py reply <PR number> --thread <databaseId> --body-file <file>`.
- A reply to a PR comment or a review body: Quote the first line of the comment, so Brian sees which one it answers.
  Run `python3 scripts/review_round.py reply <PR number> --body-file <file>`.
- The round comment:
  Run `python3 scripts/review_round.py round <PR number> --body-file <file>`.

An evidence link names the commit: `<repo url>/blob/<short sha>/.scratch/<slug>/evidence/AT-<n>/`.
