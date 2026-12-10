# 01: The select rule is one shared rule

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-2, AT-3, AT-6, AT-7, AT-8 and AT-42.

**App:** both

**What to build:** One rule maps changed paths to test groups. It holds the member map, the list of paths that force the full set, the `.scratch` rule, and one answer for `GLOSSARY.md`. The evidence checks use the same rule.

**Blocked by:** none

**Status:** done

- [x] The rule gives the groups of AT-2, AT-3, AT-6, AT-7, and AT-8 for a list of changed paths.
- [x] The root script tests cover each case of the select rule.
- [x] The scope of the evidence checks and the select rule give one answer for `GLOSSARY.md`.
- [x] `make check-fast` passes.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
