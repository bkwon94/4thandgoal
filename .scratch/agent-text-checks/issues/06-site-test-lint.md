# 06: The lint holds the site test traps, and the network leak check runs

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-32 to AT-34.

**App:** site

**What to build:** The lint of the site fails on each test trap that the site `AGENTS.md` lists: a direct write of a global or of the environment, an app import in a package test, `mockRestore`, a module-scope `spyOn`, fake timers beside `framer-motion`, and a `spyOn` of the storage. The network leak check runs in the site check. The list of traps leaves the site `AGENTS.md`.

**Blocked by:** none

**Status:** done

- [x] Each trap is one lint rule with one bad fixture and one good fixture.
- [x] The lint fails as AT-32 and AT-33 ask.
- [x] The site check runs the network leak check, as AT-34 asks.
- [x] The present site tests pass the new rules, with no suppression comment.
- [x] The prose of each trap is gone from the site `AGENTS.md`.
- [x] `make check-fast` passes.

## Comments

- 2026-12-09: The merge: the branch `agent-text-checks-06` merged into `agent-text-checks` on 2026-12-08, with the commits `75b1786a`.
  The proof: `make check-fast BASE=main` passed at the merge, and the scripts lane ran 384 tests at the head `6431b0d4`.
  Read at least 4 files: AGENTS.md, .scratch/agent-text-checks/PRD.md, .scratch/agent-text-checks/ACCEPTANCE.md, .scratch/agent-text-checks/issues/06-site-test-lint.md.
  Closes with the squash merge of the spec PR.
