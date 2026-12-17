# A comment pass runs on the diff of each build and each fix

This ADR amends ADR 0042. Two checks fail on a comment: the lint rule `landmines/no-comments` for site code and the
root `.mjs` scripts, and `apps/pipeline/tests/test_rule_comments.py` for Python code. Neither check reads a
Makefile, a shell script, a workflow, or a WARNING line that claims more than an outside tool forces. The pstack skill
`no-comments` covers each kind of file, but no step of `4ag:build` or `4ag:fix` starts it. Brian decided in the
plan `.scratch/pstack-checks/PLAN.md` to add one comment pass to both skills.

## The facts

- The pstack agent `pstack:comment-sicko` deletes comments in its scope and flags each guilty symbol `MUST KILL`. It writes no application code.
- A headless run of the agent on two planted files took 17 s and 26 s in the spike of the plan.
- The lint rule `design/use-lines` needs the lines "Use it when:" and "Do not use it when:" in the top docstring of a component file. A Python docstring is no comment for `test_rule_comments.py`.

## The decisions

1. **One pass after the builder commits, before the smoke run.** The text sits at the end of the builder step of each
   skill, so no step gets a new number. The scope is the diff of the branch against its base. The pass reads no file outside the diff,
   and it deletes only a comment line that the diff adds. So a small change to a Makefile does not sweep its old comments.
2. **The orchestrator judges each finding.** It follows step 2 of `no-comments`. It rejects a delete of a Python
   docstring and a delete of a line that `design/use-lines` needs.
3. **A fresh builder fixes the accepted flags.** It fixes each `MUST KILL` flag inside the Files box, or inside the
   diff for a fix. If the fix changes code, it records again the evidence of each test that the code touches. It runs
   `make check-fast`, and it commits the deletes and the fixes in one commit.
4. **One round only.** Each open flag goes in the PR body. The pass asks Brian nothing.
5. **A check holds the step.** `scripts/test_skill_smoke.py` fails when the builder step of either skill does not name the agent.

The cost: each build and each fix gets one more agent run and one more builder round when the pass finds something.
