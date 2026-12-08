# 06: The lint holds the site test traps, and the network leak check runs

Spec: `.scratch/agent-text-checks/PRD.md`. Acceptance tests AT-32 to AT-34.

**App:** site

**What to build:** The lint of the site fails on each test trap that the site `AGENTS.md` lists: a direct write of a global or of the environment, an app import in a package test, `mockRestore`, a module-scope `spyOn`, fake timers beside `framer-motion`, and a `spyOn` of the storage. The network leak check runs in the site check. The list of traps leaves the site `AGENTS.md`.

**Blocked by:** none

**Status:** ready-for-agent

- [x] Each trap is one lint rule with one bad fixture and one good fixture.
- [x] The lint fails as AT-32 and AT-33 ask.
- [x] The site check runs the network leak check, as AT-34 asks.
- [x] The present site tests pass the new rules, with no suppression comment.
- [x] The prose of each trap is gone from the site `AGENTS.md`.
- [x] `make check-fast` passes.

## Comments
