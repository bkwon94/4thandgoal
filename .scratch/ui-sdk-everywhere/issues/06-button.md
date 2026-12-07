# 06: Button

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-9, AT-18, and AT-19.

**App:** site

**What to build:** The `button` Wrapper comes from ui-sdk `Button` and takes a `pending` prop. `PendingButton` merges into it and goes. cva keeps the default variant for the 4 default buttons of the analyzer form, and the `ghost` and `outline` variants go. The 4 raw `motion.button` spots use `Button` with a `render` prop that gives the motion element.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The `button` Wrapper renders ui-sdk `Button`, and its pass-through test passes.
- [ ] The `pending-button` Wrapper does not exist, and each of its 3 users passes `pending` to `Button`.
- [ ] On `/analyze/`, a press of Grade shows the pending state and disables the button until the grade shows (AT-19).
- [ ] No raw `motion.button` is left.
- [ ] The lint error for a raw `<button>` names `Button` and its `pending` prop (AT-9).
- [ ] The full `bun test` of the site app and the smoke run pass.
- [ ] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.
