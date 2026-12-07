# 08: Tabs

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-22 and AT-24.

**App:** site

**What to build:** A new `tabs` Wrapper comes from ui-sdk `Tabs` with `TabsIndicator`. The analyzer side tabs, the player sheet tabs, and each chip row that ticket 07 sorts as a view switch move to it. The hand-built arrow-key handlers go.

**Blocked by:** 07

**Status:** done

- [x] The `tabs` Wrapper exists, and its pass-through test passes.
- [x] On `/analyze/`, ArrowRight moves the focus and `aria-selected="true"` to the next side tab (AT-22).
- [x] Each view-switch chip row has `role="tablist"`, and each chip has `role="tab"` (AT-24).
- [x] No hand-built arrow-key handler of a tab set is left.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The second analyzer side tab open-state shot is in the run.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-08` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits db2c29e6.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/08-tabs.md. The build agent read more source files, and its report gave no count.
