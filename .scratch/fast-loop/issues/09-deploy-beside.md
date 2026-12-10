# 09: The deploy builds beside the full run

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-19, AT-20 and AT-21.

**App:** both

**What to build:** The deploy makes one checkout. Its build runs beside the full run, and only the upload waits for green.

**Blocked by:** 04.

**Status:** done

- [x] The deploy shows one checkout step.
- [x] The deploy build runs beside the full run, and the upload starts only after green.
- [x] A red run on `main` still starts no upload.
- [ ] The evidence of AT-20 uses no deploy of an unmerged branch.

## Comments

2026-12-10: Closes with the squash merge of the spec PR.
