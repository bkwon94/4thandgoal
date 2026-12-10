Source: .scratch/agent-text-checks/RECORD.md at 49398ffb, the section "AT-51". Copied as it is. The runs of that section are at aaca3664 or 57ddb376, as the file says.

## AT-51: each skill calls a Step script with one line

Command: `grep -rn 'scripts/' .claude/plugin/skills .claude/skills/verify docs/agents`. The table gives each hit that names a script of this spec or `verdict.py`. "Plain" means the line is "Run `python3 scripts/<name>.py <arguments>`." alone, after an optional list number or indent.

| Hit | Shape |
| --- | --- |
| `to-acceptance/SKILL.md:19` | plain |
| `to-tickets/SKILL.md:19` | plain |
| `quick/judge.md:83` | plain |
| `to-spec/SKILL.md:17` | plain |
| `plan/SKILL.md:23` | plain |
| `plan/SKILL.md:59` | plain |
| `review/SKILL.md:19` | plain |
| `review/SKILL.md:24` | plain |
| `review/github.md:7` | plain |
| `review/github.md:14` | not plain: a command line in a code block |
| `review/github.md:31` | plain |
| `review/github.md:33` | plain |
| `review/github.md:35` | plain |
| `implement/judge.md:68` | not plain: a command line in a code block |
| `implement/judge.md:114` | plain |
| `quick/SKILL.md:23` | plain |
| `quick/SKILL.md:72` | plain |
| `quick/SKILL.md:171` | plain |
| `implement/pr.md:20` | plain |
| `implement/pr.md:29` | plain |
| `implement/build.md:11` | plain |
| `implement/build.md:17` | plain |
| `implement/build.md:25` | plain |
| `implement/build.md:58` | plain |
| `implement/build.md:81` | plain |
| `retro/SKILL.md:25` | plain |
| `retro/SKILL.md:42` | plain |
| `implement/SKILL.md:21` | plain |
| `docs/agents/codex.md:94` | plain |

The full text of each hit:

```text
to-acceptance/SKILL.md:19:Run `python3 scripts/preflight.py to-acceptance <slug>`.
to-tickets/SKILL.md:19:Run `python3 scripts/preflight.py to-tickets <slug>`.
quick/judge.md:83:1. Run `python3 scripts/judge_diff.py <path of the quick file> <the item numbers of the brief>`.
to-spec/SKILL.md:17:Run `python3 scripts/preflight.py to-spec`.
plan/SKILL.md:23:Run `python3 scripts/preflight.py plan`.
plan/SKILL.md:59:   Run `python3 scripts/frontier.py <slug> --decisions`.
review/SKILL.md:19:Run `python3 scripts/preflight.py review`.
review/SKILL.md:24:   Run `python3 scripts/worktree.py <slug> main`.
review/github.md:7:Run `python3 scripts/review_round.py threads <PR number> --comments-out <scratch>/comments.json`.
review/github.md:14:python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --evidence .scratch/<slug>/EVIDENCE.md --comments <scratch>/comments.json --owner "$(gh repo view --json owner --jq .owner.login)"
review/github.md:31:  Run `python3 scripts/review_round.py reply <PR number> --thread <databaseId> --body-file <file>`.
review/github.md:33:  Run `python3 scripts/review_round.py reply <PR number> --body-file <file>`.
review/github.md:35:  Run `python3 scripts/review_round.py round <PR number> --body-file <file>`.
implement/judge.md:68:   python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --evidence .scratch/<slug>/EVIDENCE.md
implement/judge.md:114:1. Run `python3 scripts/judge_diff.py .scratch/<slug>/VERDICTS.md AT-<n> AT-<m>`.
quick/SKILL.md:23:Run `python3 scripts/preflight.py quick`.
quick/SKILL.md:72:2. Run `python3 scripts/worktree.py <branch> main`.
quick/SKILL.md:171:4. Run `python3 scripts/names.py <file> "<prefix> <title>"`.
implement/pr.md:20:   Run `python3 scripts/verdict.py .scratch/<slug>/ACCEPTANCE.md --verdicts .scratch/<slug>/VERDICTS.md --feature .scratch/<slug> --commits main..HEAD`.
implement/pr.md:29:   Run `python3 scripts/names.py <file> "<the PRD title>"`.
implement/build.md:11:1. Run `python3 scripts/worktree.py <slug> main`.
implement/build.md:17:Run `python3 scripts/frontier.py <slug>`.
implement/build.md:25:1. Run `python3 scripts/worktree.py <slug>-<NN> <slug>`.
implement/build.md:58:1. Run `python3 scripts/merge_ticket.py <slug>-<NN>`.
implement/build.md:81:   Run `python3 scripts/worktree.py <slug>-fix-<letter> <slug>`.
retro/SKILL.md:25:Run `python3 scripts/preflight.py retro`.
retro/SKILL.md:42:Run `python3 scripts/retro_run.py <argument>`.
implement/SKILL.md:21:Run `python3 scripts/preflight.py implement <slug>`.
docs/agents/codex.md:94:Run `python3 scripts/codex_doctor.py`.
```

`verdict.py` is an old script, and the two code-block lines are on `main` too. `docs/agents/codex.md` is not a skill.
