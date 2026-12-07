# 04: Popover

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-2 and AT-4.

**App:** site

**What to build:** The grade popover on a manager page comes from ui-sdk `Popover` through the `popover` Wrapper. Its scale and fade come from `data-starting-style` and `data-ending-style`, not from `framer-motion`. With reduced motion, it opens with no animation.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The `popover` Wrapper renders ui-sdk `Popover`, and its pass-through test passes.
- [ ] The grade popover has no `framer-motion` import for its open and close.
- [ ] With `prefers-reduced-motion: reduce`, the open popover has 0 animations that run (AT-4).
- [ ] The grade popover tests, the manager hero tests, and the manager scene e2e spec pass.
- [ ] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The grade popover open-state shot is in the run.
