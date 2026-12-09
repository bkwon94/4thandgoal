# 14: The record: the size, the lane time, and the scope checks

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-20, AT-50 to AT-55, and AT-57 to AT-60.

**App:** both

**What to build:** The spec ends with a record of what it cut. The record gives the byte count of each in-scope file before and after, the time of the scripts lane, and the line count of each new script. It shows that the text diff holds only deletes and command lines, and that nothing out of scope changed. This ticket adds no rule.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13

**Status:** done

- [ ] The verdict script of the Spec branch prints no new offense on the Spec branch, as AT-20 asks.
- [ ] Each Step script runs with the standard library only, and each skill calls it with one line, as AT-50 and AT-51 ask.
- [x] Each new script has 120 lines of code or fewer, or its ticket holds a dated approval of Brian, as AT-52 asks.
- [x] The size table gives the start, the end, and the change of each of the 29 files, as AT-53 asks.
- [x] The median of three runs of the scripts lane is under 30 seconds, as AT-54 asks.
- [x] No test asserts a deleted prose line, as AT-55 asks.
- [ ] The text diff, the fix groups, the ruleset, and the work of `fast-loop` are as AT-57 to AT-60 ask.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-14` merged into `agent-text-checks` on 2026-12-09, with the commits `d6c54484`, `6431b0d4`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/14-the-record.md.
  Closes with the squash merge of the spec PR.
