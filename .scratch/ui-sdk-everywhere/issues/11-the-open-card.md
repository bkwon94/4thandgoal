# 11: The Open card

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-30 and AT-31.

**App:** site

**What to build:** The Open card uses ui-sdk `Collapsible` with `hiddenUntilFound` for its state. Find-in-page still opens a closed card. The spring and the blur of ADR 0028 stay in CSS.

**Blocked by:** 02

**Status:** ready-for-agent

- [x] The Open card renders a ui-sdk `Collapsible` with `hiddenUntilFound`.
- [x] A search for text that sits only inside a closed card opens the card (AT-30).
- [x] The `open-card` e2e spec passes, with its ADR 0028 motion checks (AT-31).
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The open Open card open-state shot is in the run.
