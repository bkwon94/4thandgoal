# 03: The verdict script fails a PR that breaks a record rule

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-13 to AT-19.

**App:** both

**What to build:** The verdict script fails a PR whose head holds an in-review ticket, a bad `EVIDENCE.md`, or an open Evidence flag. It also fails a PR whose commits share `VERDICTS.md` with another file, hold a third Judge round, or change `ACCEPTANCE.md` with no Revision line. The prose of these rules leaves the evidence text and the Judge text of `4ag:implement`.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Each of the six rules is one offense of the verdict script, with the rule and the fix in its output.
- [ ] The tests of the verdict script cover AT-13 to AT-19, each with one clean case and one Offense case.
- [ ] The evidence of each test is a local run on fixture data, because CI reads the verdict script from `main`.
- [ ] The prose of each rule is gone from the text of `4ag:implement` and from the triage labels page.
- [ ] `make check-fast` passes.

## Comments
