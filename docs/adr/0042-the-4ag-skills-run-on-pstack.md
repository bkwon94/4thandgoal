# The 4ag skills run on pstack

This ADR supersedes ADR 0019, 0020, 0021, 0026, and 0033 in part. It also ends the Codex support of the
`AGENTS.md` harness table. The 4ag flow takes an idea to a merged PR in six skills and three approvals from Brian. A
small spec still costs hours before the first line of code, and most of that time goes to the map, the grill of each
decision, and the approval of `PRD.md`, `ACCEPTANCE.md`, and the tickets. pstack (`github.com/cursor/plugins`,
folder `pstack`, version 0.15.51, MIT) gives the same stages as playbooks, with a prototype in place of a question.
Brian decided on 2026-12-09 to rebuild the 4ag skills on pstack (`.scratch/pstack/DRAFT.md`).

## The facts

- pstack 0.15.51 is installed at user scope. It has an adapter for Claude Code and none for Codex.
- The model rule `~/.claude/rules/pstack-models.md` sets the budget `small`.
- PR #140 ran the pstack skill `maintain-verification-skill` on the `verify` skill. PR #141 ran the pstack skill
  `correct`.

## The decisions

1. **The merge gate.** The check `verdict` and a fresh Judge stay. Both read the live boxes of the plan file, not
   `ACCEPTANCE.md` and `EVIDENCE.md`. The builder still gives no Test verdict, and a FAIL from Brian still overrides
   the Judge. The cost: a live box must say enough for a Judge with no build context.
2. **Branches.** Each change gets one worktree and one PR. A PR stacks on another PR only when it builds on it. The
   spec branch and the ticket branches go. Brian merges, and no agent merges. The cost: a large change is a stack of
   PRs, and a fix low in the stack must reach each PR above it.
3. **The harness.** 4ag runs in Claude Code only. The harness table of `AGENTS.md` and `docs/agents/codex.md` go.
   The cost: no second harness can run a 4ag skill.
4. **The stages.** One plan file and one go from Brian replace the map, the decision tickets, `PRD.md`,
   `ACCEPTANCE.md`, the tickets, and their three approvals. The plan file has one section per PR, with boxes for the
   files, the change, the result, and the unit, live, and perf checks. An agent settles an open question by a run or a
   prototype. It asks Brian only a product call that no run can settle. The cost: an agent that never asks can build
   the wrong product. The one go on the plan file is the guard.
5. **Variations.** A 4ag variation of a pstack skill is allowed only on a real conflict: a step breaks a repo rule or
   names a Cursor-only tool. A variation lives in `.claude/plugin/skills/` with a 4ag name. Its first lines name the
   source skill, the pstack version, and each difference. It keeps the MIT notice of pstack. The cost: each pstack
   update needs a diff of each variation against its source.

## What still holds

- The tracker stays local in `.scratch/<feature>/`, because the notes name league managers (ADR 0021). A PR body
  never names one.
- `main` is the record branch. No agent commits on `main`, the guard of ADR 0040 holds, and the `publish`
  exception holds (ADR 0019).
- The `verify` skill and its `flows.json` stay. `maintain-verification-skill` audits them, and no second
  verification skill is made.
- STE stays the house style. A pstack writing skill yields to it on a conflict.
- ADR 0040 holds: a rule lives in a script, and its prose goes.

## What each old ADR loses

- **ADR 0018:** nothing. Both apps stay in one repo.
- **ADR 0019:** the order of work through a spec branch and ticket branches, and the close of the tickets with the
  spec merge.
- **ADR 0020:** `ACCEPTANCE.md` as the source of the tests, and the `code-review` step on the spec branch. A PR
  still merges on its Test verdicts, not on a review of the diff.
- **ADR 0021:** the shape of a feature. The plan file replaces `MAP.md`, `decisions/`, `PRD.md`,
  `ACCEPTANCE.md`, and `issues/`. Old features keep their shape, with no migration.
- **ADR 0026:** the input of the Judge. It reads the live boxes of the plan file and their evidence. The fresh Judge,
  the retry, BLOCKED, the check `verdict`, and the FAIL from Brian hold.
- **ADR 0033:** `4ag:quick` and the quick file. The pstack playbook `bug-fix` replaces them. A Bug still shows red
  evidence before the fix and green evidence after it, and the builder still gives no Test verdict.

## When it takes effect

Each 4ag skill changes in its own PR, and that PR deletes the old skill. The text of `AGENTS.md` changes in the PR
that replaces the skill it describes. Until then the old flow runs, and the old ADR text holds for it.

We rejected three alternatives:

- **Keep 4ag as it is.** The three approvals and the grill of each decision stay the slow part of each spec.
- **Use pstack in full, with no variation and no Judge.** pstack lets an agent merge in some playbooks, uses
  Cursor-only tools, and has no gate for the evidence. ADR 0026 has the reason for the Judge.
- **Fork pstack into the repo.** Each pstack update would need a manual merge of 60 skills. A variation copies only
  the steps that conflict.
