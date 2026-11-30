# 13: An agent worktree is sparse and goes away at the end

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-38, AT-39 and AT-40.

**App:** both

**What to build:** A new agent worktree drops the evidence of other features. The evidence runner works in it. Each worktree goes away after its merge.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] A new agent worktree of a feature drops the evidence of the other features.
- [ ] The evidence runner works in it, as AT-40 asks.
- [ ] The worktree steps of `4ag:implement` and `4ag:quick` remove each worktree at the end, with its `node_modules` and `.next`.
- [ ] No skill step or test reads the evidence of another feature.

## Comments
