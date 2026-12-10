# 10: The disclosures

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-29.

**App:** site

**What to build:** Each of the 13 disclosures with a hand-built `aria-expanded` trigger uses `Collapsible` through its Wrapper. The Paths panel of the finish list and the fact strip and "More" panel of the suggestions open through `Collapsible`, not `framer-motion`. The chip glide and the chip morph of the suggestions stay on `framer-motion`.

**Blocked by:** 06

**Status:** done

- [x] Each of the 13 disclosures is a ui-sdk `Collapsible`.
- [x] With the menu sheet open, a press of `Past weeks` opens the panel and sets `aria-expanded="true"` (AT-29).
- [x] The finish list and the suggestions have no `framer-motion` code for an open or a close.
- [x] The front door e2e specs pass with 0 retries.
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The open disclosure and Past weeks open-state shots are in the run.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-10` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits c88f9a00.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/10-the-disclosures.md. The build agent read more source files, and its report gave no count.
