# 10: The quick Judge writes its lines, and a script checks the diff

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-42 to AT-45.

**App:** both

**What to build:** The quick Judge gets the path of the quick file and writes its own `Test verdict:` lines. One command checks that the diff holds only verdict lines, only for the items in the brief, each with PASS, FAIL, or BLOCKED. The same command checks the partial diff of the spec Judge on `VERDICTS.md`. The orchestrator writes no verdict word.

**Blocked by:** none

**Status:** done

- [x] The command passes and fails as AT-42 to AT-44 ask.
- [x] The Judge text of `4ag:quick` gives the quick Judge the path, and no step tells the orchestrator to write a verdict line, as AT-45 asks.
- [x] On an Offense, the skill tells the orchestrator to restore the file and to start a fresh quick Judge.
- [x] The diff rules are gone from the Judge text of both skills, and each keeps one command line.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-10` merged into `agent-text-checks` on 2026-12-08, with the commits `8f1470b4`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/10-judge-diff-check.md.
  Closes with the squash merge of the spec PR.
