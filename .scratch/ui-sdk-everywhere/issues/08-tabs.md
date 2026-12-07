# 08: Tabs

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-22 and AT-24.

**App:** site

**What to build:** A new `tabs` Wrapper comes from ui-sdk `Tabs` with `TabsIndicator`. The analyzer side tabs, the player sheet tabs, and each chip row that ticket 07 sorts as a view switch move to it. The hand-built arrow-key handlers go.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] The `tabs` Wrapper exists, and its pass-through test passes.
- [ ] On `/analyze/`, ArrowRight moves the focus and `aria-selected="true"` to the next side tab (AT-22).
- [ ] Each view-switch chip row has `role="tablist"`, and each chip has `role="tab"` (AT-24).
- [ ] No hand-built arrow-key handler of a tab set is left.
- [ ] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The second analyzer side tab open-state shot is in the run.
