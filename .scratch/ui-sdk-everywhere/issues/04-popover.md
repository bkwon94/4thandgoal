# 04: Popover

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-2 and AT-4.

**App:** site

**What to build:** The grade popover on a manager page comes from ui-sdk `Popover` through the `popover` Wrapper. Its scale and fade come from `data-starting-style` and `data-ending-style`, not from `framer-motion`. With reduced motion, it opens with no animation.

**Blocked by:** 02

**Status:** done

- [x] The `popover` Wrapper renders ui-sdk `Popover`, and its pass-through test passes.
- [x] The grade popover has no `framer-motion` import for its open and close.
- [x] With `prefers-reduced-motion: reduce`, the open popover has 0 animations that run (AT-4).
- [x] The grade popover tests, the manager hero tests, and the manager scene e2e spec pass.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The grade popover open-state shot is in the run.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-04` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits 42a6dfd1, 839f18a4.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/04-popover.md. The build agent read more source files, and its report gave no count.
