# 02: Which ui-sdk part replaces each part

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** research

**Blocked by:** 01

**Status:** open

## Question

The UI has 235 `.tsx` files in `apps/site/src` and in each `packages/*/site`. The spec needs one table: each part in use, the ui-sdk part that replaces it, or "build from `@ui-sdk/core`" when ui-sdk ships none. Count the uses of each. Also mark each of the 70 `framer-motion` files as motion inside a part or page motion. The table sets the tickets and their order.

Ticket 01 found that a ui-sdk part keeps its own `data-slot` and ignores one that a wrapper passes. List each test and CSS rule that reads a `data-slot` of a Base UI or shadcn wrapper, such as `ui/select.tsx` and `ui/dialog.tsx`.

## Decision

None yet.
