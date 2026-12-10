# 04: Each CI job checks out no evidence file

Spec: `.scratch/fast-loop/PRD.md`. Acceptance test AT-17.

**App:** both

**What to build:** Each job of `Check` and of the deploys uses a sparse checkout that drops the evidence folders.

**Blocked by:** none

**Status:** done

- [x] Each job of `Check`, `Deploy sites`, `Deploy API`, and the other PR workflows checks out no file under an evidence folder.
- [x] Each test that reads `.scratch` markdown still passes.
- [ ] A real run shows the checkout step of AT-17.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
