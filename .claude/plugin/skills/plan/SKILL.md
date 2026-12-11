---
name: plan
description: Write the plan file of one feature of this repo, .scratch/<feature>/PLAN.md, with one section per PR, and stop for one go from Brian. Use when Brian gives an outcome statement for a new feature.
argument-hint: '<outcome statement>'
---

# Plan

This skill is a variation of the pstack playbook `multi-phase-plan`, pstack 0.15.51, at
`<pstack>/skills/poteto-mode/playbooks/multi-phase-plan.md`. `<pstack>` is `~/.claude/plugins/cache/cursor-plugins/pstack/0.15.51`.
Read the playbook and `<pstack>/docs/harness/claude-code.md` first. The steps below replace the playbook where they differ (ADR 0042):

1. The plan file is `.scratch/<feature>/PLAN.md`, in the format of "The plan feature" in `docs/agents/issue-tracker.md`.
2. The `Flow:` line of each test of a Live box names a feature of `.claude/plugin/skills/verify/pick.json`, or says `Flow: none: <reason>`.
3. The plan settles each open question by a run. It writes no map and no decision ticket, and it has no grill.
4. A small change goes to `4ag:fix`, not to a plan.
5. STE is the style. The plan has no `/deslop`, `control-ui`, or Bugbot step, and no step that merges.

## Before you start

1. In the main checkout, run `git fetch origin main`, then `git merge --ff-only origin/main` on `main`. A stale `main` gives stale skill text.
2. Run `python3 scripts/preflight.py plan`. A `warning:` line stops nothing. A gap line stops the run.
3. Read "The plan feature" in `docs/agents/issue-tracker.md`.

## Steps

1. Check that the outcome statement says what the feature does and the goal it serves. If one part is missing, ask Brian for it.
   If the work is one PR with an obvious approach, stop. Tell Brian that it goes to `4ag:fix`.
2. Choose a feature slug of two to four lowercase words with hyphens. Check that `.scratch/<feature>/` does not exist on `main`.
3. Run `python3 scripts/worktree.py <feature> main`. Write each file in that worktree, on the branch `<feature>`.
4. Settle each open question by a run or a prototype, per `<pstack>/skills/poteto-mode/playbooks/prototype.md`. After it answers, restore each tracked file, so `git status` shows only the plan file. Ask Brian only a product call that no run can settle.
5. Write the plan file from the skeleton in "The plan feature". Open it with what changes, a table of the PRs in landing order with the Depends on and the review gate of each,
   and a list "Proven before this plan" with each answer of step 4. A PR has a review gate when it changes an interaction,
   or sets how later work runs. Brian reads it before the merge. Otherwise write `none: <reason>`.
6. Write one section `## PR-<n>: <title>` per PR, with the seven boxes. One PR is one change with its own evidence.
7. Write the Depends on box as `none` or as the PR ids that the PR builds on. Name a PR only when its code builds on the code of that PR. `4ag:build` stacks a PR only on the PR that it names.
8. Give each section at least one test in its Live box. Number the tests `AT-1`, `AT-2`, and on, across the whole file.
9. Write each test for a Judge with no build context. Name the client, the real week, the page or the command, and the exact value that the reader sees.
   A test can rebuild a saved week with `make -C apps/pipeline facts`, then `page-json`. Its When then says "Do not commit the output."
10. A test of the site names its feature in its `Flow:` line, and a size: `phone`, `tablet`, `tablet-wide`, or `desktop`, not a browser.
    The builder drives it in a recorded session of `bin/verify browser` at that size. The smoke run covers the other sizes.
    A site test that reads pipeline output names the step that puts the rebuilt week in `clients/<slug>/published/`, and the restore after it.
    A test of the pipeline or a script says `Flow: none: <reason>`. Its When names the command, and its Then names the output.
11. Write the Perf box with the metric, the probe, the baseline measured on `main` first, and the number that fails. Or write `n/a: <reason>`.
12. End the file with `## What stays unproven`, then `## Comments`.
13. Stage the file with `git add`. Run `python3 scripts/plan_file_rule.py`. On a pass it prints nothing and exits 0.
14. Commit the plan file with the message `Plan <feature>`, ended with the attribution line of the session. The hook must pass.

## The go

Stop one time, here. Give Brian the plan path, the PR ids with their Depends on, the review-gated PRs, and what stays unproven. Ask Brian for one go.

- **A go.** Tell Brian that `/4ag:build <feature>` is next.
- **A change.** Change the plan file. Do steps 13 and 14 again. Show the plan again and wait.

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
