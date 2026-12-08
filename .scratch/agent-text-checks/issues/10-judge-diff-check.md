# 10: The quick Judge writes its lines, and a script checks the diff

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-42 to AT-45.

**App:** both

**What to build:** The quick Judge gets the path of the quick file and writes its own `Test verdict:` lines. One command checks that the diff holds only verdict lines, only for the items in the brief, each with PASS, FAIL, or BLOCKED. The same command checks the partial diff of the spec Judge on `VERDICTS.md`. The orchestrator writes no verdict word.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] The command passes and fails as AT-42 to AT-44 ask.
- [ ] The Judge text of `4ag:quick` gives the quick Judge the path, and no step tells the orchestrator to write a verdict line, as AT-45 asks.
- [ ] On an Offense, the skill tells the orchestrator to restore the file and to start a fresh quick Judge.
- [ ] The diff rules are gone from the Judge text of both skills, and each keeps one command line.
- [ ] `make check-fast` passes.

## Comments
