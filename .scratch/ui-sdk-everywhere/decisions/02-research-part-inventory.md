# 02: Which ui-sdk part replaces each part

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** research

**Blocked by:** 01

**Status:** done

## Question

The UI has 235 `.tsx` files in `apps/site/src` and in each `packages/*/site`. The spec needs one table: each part in use, the ui-sdk part that replaces it, or "build from `@ui-sdk/core`" when ui-sdk ships none. Count the uses of each. Also mark each of the 70 `framer-motion` files as motion inside a part or page motion. The table sets the tickets and their order.

Ticket 01 found that a ui-sdk part keeps its own `data-slot` and ignores one that a wrapper passes. List each test and CSS rule that reads a `data-slot` of a Base UI or shadcn wrapper, such as `ui/select.tsx` and `ui/dialog.tsx`.

## Decision

The inventory is in `decisions/02-research-part-inventory.notes.md`. Facts from the published `@ui-sdk/react@0.1.0-beta.24` and an rg count of the 235 UI files decide it. Research agent, 2026-12-05.

- The site has 14 wrappers, 48 hand-built interactive spots in 16 groups, and 30 avatar and headshot images. Each maps to a ui-sdk part, except 2 that need a build from `@ui-sdk/core`: `bar-chart.tsx`, already built, and the tear of `claim-ticket.tsx`.
- 5 wrappers still use Base UI or plain markup: `button`, `dialog`, `input`, `label`, and `popover`. `ui/dialog.tsx` and `ui/select.tsx` have no user.
- The `button` wrapper is the widest change: 84 uses in 48 files, 80 of them `variant="plain"`.
- `framer-motion` is in 59 `.tsx` files and 4 `.ts` files. 2 files hold only motion inside a part, 3 hold both kinds, and 54 hold only page motion.
- No test or CSS rule reads a `data-slot` of a Base UI or shadcn wrapper. The move breaks no slot read today. The new slot names are in the notes.
- The proposed order after the bump: the wrappers with no user or one user, Popover, Avatar and Meter, Button, toggles, tabs, forms, disclosures, the Open card, the eggs dialogs, then the removal of Base UI and the lint.

The research found 11 judgment calls for Brian. They move to `decisions/06-grill-part-choices.md`.
