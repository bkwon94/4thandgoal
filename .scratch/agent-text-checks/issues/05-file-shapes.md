# 05: Rule tests hold the shape of the acceptance file and the quick file

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-29 to AT-31.

**App:** both

**What to build:** A Rule test fails an `ACCEPTANCE.md` with a bad test id, a missing labelled line, or two Then lines. A Rule test fails a quick file with more than five items, a mixed Kind, or a bad verdict value. The format rules leave the text of `4ag:to-acceptance` and `4ag:quick`.

**Blocked by:** 02, 04

**Status:** done

- [x] The Rule tests print the Offenses of AT-29 and AT-30.
- [x] The Rule test of the quick file runs in `make check-fast`, because it reads only tracked files.
- [x] The real tracker has no Offense, as AT-31 asks. An old file that breaks a rule gets a fix of the file, or the rule gets a cut by shape. No file gets an exemption by name.
- [x] The format rules are gone from the two skills. A judgment call, such as how to word a done condition, stays.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-05` merged into `agent-text-checks` on 2026-12-09, with the commits `fd994ddc`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/05-file-shapes.md.
  Closes with the squash merge of the spec PR.
