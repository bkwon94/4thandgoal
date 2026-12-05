# 03: The pipeline has no egg commands, and publish runs no egg drop

Spec: `.scratch/eggs-removal/PRD.md`. Acceptance tests AT-9 and AT-10.

**App:** pipeline

**What to build:** The commissioner runs the pipeline help and sees no `egg-draft` and no `egg-drop` command. The weekly `publish` takes no egg file and ends with the step before the old egg drop. The egg draft and egg drop modules, their Makefile targets, and their tests go. The evidence labels and the evidence questions drop each egg entry. The pipeline no longer imports the Python half of the eggs package.

**Blocked by:** none

**Status:** ready-for-agent

- [x] `cornerstone --help` lists no `egg-draft` and no `egg-drop`.
- [x] `cornerstone publish --help` shows no `--eggs-file`.
- [x] A CLI test shows that the last step of `publish` is the step before the old egg drop.
- [x] The Makefile of the pipeline has no egg target.
- [ ] `make check-fast` passes.
