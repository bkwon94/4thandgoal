# 11: The Open card

Spec: `.scratch/ui-sdk-everywhere/PRD.md`. Acceptance tests AT-30 and AT-31.

**App:** site

**What to build:** The Open card uses ui-sdk `Collapsible` with `hiddenUntilFound` for its state. Find-in-page still opens a closed card. The spring and the blur of ADR 0028 stay in CSS.

**Blocked by:** 02

**Status:** done

- [x] The Open card renders a ui-sdk `Collapsible` with `hiddenUntilFound`.
- [x] A search for text that sits only inside a closed card opens the card (AT-30).
- [x] The `open-card` e2e spec passes, with its ADR 0028 motion checks (AT-31).
- [x] Each box of the ticket holds after the pixel diff target passes against `main`, with 0 failed shots. The open Open card open-state shot is in the run.

## Comments

- Closes with the squash merge of the spec PR. The branch `ui-sdk-everywhere-11` merged into `ui-sdk-everywhere` on 2026-12-07, with the commits 0058a6aa.
- The proof: `make check-fast` passed on each merge, the pixel diff gave 64 passed and 0 failed against main, and the Judge gave PASS on all 40 acceptance tests.
- Read 5 files: AGENTS.md, apps/site/AGENTS.md, .scratch/ui-sdk-everywhere/PRD.md, .scratch/ui-sdk-everywhere/ACCEPTANCE.md, .scratch/ui-sdk-everywhere/issues/11-the-open-card.md. The build agent read more source files, and its report gave no count.
