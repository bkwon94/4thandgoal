# 10: The disclosures

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-29.

**App:** site

**What to build:** Each of the 13 disclosures with a hand-built `aria-expanded` trigger uses `Collapsible` through its Wrapper. The Paths panel of the finish list and the fact strip and "More" panel of the suggestions open through `Collapsible`, not `framer-motion`. The chip glide and the chip morph of the suggestions stay on `framer-motion`.

**Blocked by:** 06

**Status:** ready-for-agent

- [x] Each of the 13 disclosures is a ui-sdk `Collapsible`.
- [x] With the menu sheet open, a press of `Past weeks` opens the panel and sets `aria-expanded="true"` (AT-29).
- [x] The finish list and the suggestions have no `framer-motion` code for an open or a close.
- [x] The front door e2e specs pass with 0 retries.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The open disclosure and Past weeks open-state shots are in the run.
