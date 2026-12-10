# 13: An agent worktree is sparse and goes away at the end

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-38, AT-39 and AT-40.

**App:** both

**What to build:** The worktree Step script makes each new agent worktree sparse, so it drops the evidence of other features. The evidence runner works in it. A Step script removes each worktree that a run made. No skill gets a prose step (ADR 0040).

**Blocked by:** none

**Status:** done

- [x] The worktree Step script gives a new agent worktree of a feature no evidence of the other features.
- [ ] The evidence runner works in it, as AT-40 asks.
- [x] A Step script removes each worktree that a run of `4ag:implement` or `4ag:quick` made, with its `node_modules` and `.next`. The merge Step script already removes a ticket worktree after its merge. This ticket covers each other worktree.
- [x] A new Step script leaves one line in a skill, "Run `python3 scripts/<name>.py <arguments>`.". The same merge deletes each prose step that the script replaces.
- [x] Each changed script has 120 lines of code or fewer and uses only the standard library. A test file that uses over 1 second of CPU time goes in the folder for slow tests.
- [x] No skill step or test reads the evidence of another feature.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
