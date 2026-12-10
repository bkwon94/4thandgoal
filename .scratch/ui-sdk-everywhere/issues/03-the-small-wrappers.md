# 03: The small Wrappers and the pass-through tests

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-12, AT-17, AT-18, AT-20, and AT-36.

**App:** site

**What to build:** The `label` and `input` Wrappers come from ui-sdk. The `select` and `dialog` Wrappers go, because no part uses them, and the lint names `Sheet` for a raw `<dialog>`. The sheet grip and the sheet bleed move from `data-slot` to `data-name`. The Tour stop card carries `data-agent-hidden`. Each Wrapper that this spec does not change gets its pass-through test.

**Blocked by:** 02

**Status:** done

- [x] The `label` and `input` Wrappers render ui-sdk `Label` and `Input`, and the analyzer passphrase dialog still works.
- [x] The `select` and `dialog` Wrappers do not exist, and no file imports them.
- [x] The lint error for a raw `<dialog>` names `Sheet` from the ui folder (AT-12).
- [x] No `data-slot="sheet-grip"` or `data-slot="sheet-bleed"` is left, and each test read uses `data-name`.
- [x] The Tour stop card has `data-agent-hidden` (AT-36).
- [x] `label`, `input`, `collapsible`, `scroll-area`, `segmented-control`, `sheet`, `stop-card`, `toggle-group`, and `bar-chart` each have one test that `aria-label` and `data-agent-test` reach the element with the role.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-03` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits a453908e.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/03-the-small-wrappers.md. The build agent read more source files, and its report gave no count.
