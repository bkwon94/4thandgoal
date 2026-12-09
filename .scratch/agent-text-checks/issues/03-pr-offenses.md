# 03: The verdict script fails a PR that breaks a record rule

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-13 to AT-19.

**App:** both

**What to build:** The verdict script fails a PR whose head holds an in-review ticket, a bad `EVIDENCE.md`, or an open Evidence flag. It also fails a PR whose commits share `VERDICTS.md` with another file, hold a third Judge round, or change `ACCEPTANCE.md` with no Revision line. The prose of these rules leaves the evidence text and the Judge text of `4ag:implement`.

**Blocked by:** 02

**Status:** done

- [x] Each of the six rules is one offense of the verdict script, with the rule and the fix in its output.
- [x] The tests of the verdict script cover AT-13 to AT-19, each with one clean case and one Offense case.
- [x] The evidence of each test is a local run on fixture data, because CI reads the verdict script from `main`.
- [x] The prose of each rule is gone from the text of `4ag:implement` and from the triage labels page.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-03` merged into `agent-text-checks` on 2026-12-08, with the commits `9a5b5990`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/03-pr-offenses.md.
  Closes with the squash merge of the spec PR.
