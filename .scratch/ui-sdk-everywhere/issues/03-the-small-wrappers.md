# 03: The small Wrappers and the pass-through tests

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-12, AT-17, AT-18, AT-20, and AT-36.

**App:** site

**What to build:** The `label` and `input` Wrappers come from ui-sdk. The `select` and `dialog` Wrappers go, because no part uses them, and the lint names `Sheet` for a raw `<dialog>`. The sheet grip and the sheet bleed move from `data-slot` to `data-name`. The Tour stop card carries `data-agent-hidden`. Each Wrapper that this spec does not change gets its pass-through test.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The `label` and `input` Wrappers render ui-sdk `Label` and `Input`, and the analyzer passphrase dialog still works.
- [ ] The `select` and `dialog` Wrappers do not exist, and no file imports them.
- [ ] The lint error for a raw `<dialog>` names `Sheet` from the ui folder (AT-12).
- [ ] No `data-slot="sheet-grip"` or `data-slot="sheet-bleed"` is left, and each test read uses `data-name`.
- [ ] The Tour stop card has `data-agent-hidden` (AT-36).
- [ ] `label`, `input`, `collapsible`, `scroll-area`, `segmented-control`, `sheet`, `stop-card`, `toggle-group`, and `bar-chart` each have one test that `aria-label` and `data-agent-test` reach the element with the role.
- [ ] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.
