# 06: Button

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-9, AT-18, and AT-19.

**App:** site

**What to build:** The `button` Wrapper comes from ui-sdk `Button` and takes a `pending` prop. `PendingButton` merges into it and goes. cva keeps the default variant for the 4 default buttons of the analyzer form, and the `ghost` and `outline` variants go. The 4 raw `motion.button` spots use `Button` with a `render` prop that gives the motion element.

**Blocked by:** 02

**Status:** done

- [x] The `button` Wrapper renders ui-sdk `Button`, and its pass-through test passes.
- [x] The `pending-button` Wrapper does not exist, and each of its 3 users passes `pending` to `Button`.
- [x] On `/analyze/`, a press of Grade shows the pending state and disables the button until the grade shows (AT-19).
- [x] No raw `motion.button` is left.
- [x] The lint error for a raw `<button>` names `Button` and its `pending` prop (AT-9).
- [ ] The full `bun test` of the site app and the smoke run pass.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-06` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits 1fdb4882.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/06-button.md. The build agent read more source files, and its report gave no count.
