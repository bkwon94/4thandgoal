# 07: The toggles

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-23, AT-25, and AT-35.

**App:** site

**What to build:** Each of the 7 chip rows with `aria-pressed` is sorted as a filter or a view switch, and the sort is in the close comment. Each filter row uses `ToggleGroup`, with one Tab stop and arrow keys. Each single toggle uses `Toggle`. The two-option switch of the lineup block and the sim step bar use `SegmentedControl`, and the step bar indicator replaces the `layoutId` slide.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] The close comment lists the 7 rows, each as a filter or a view switch.
- [ ] Each filter row is a ui-sdk `ToggleGroup`. One Tab reaches it, and ArrowRight moves within it (AT-23).
- [ ] The drift field toggle and the finder toggle are ui-sdk `Toggle`.
- [ ] On the sim page, the step bar is a `SegmentedControl`, and its indicator sits under the chosen step (AT-25).
- [ ] Each trade-block toggle shows visible text that is not empty (AT-35).
- [ ] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots.
