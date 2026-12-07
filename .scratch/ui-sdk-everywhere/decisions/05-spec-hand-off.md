# 05: The hand-off to the spec

Map: `.scratch/ui-sdk-everywhere/MAP.md`.

**Kind:** spec

**Blocked by:** 01, 02, 03, 04, 06

**Status:** done

## Question

When 01 to 04 and 06 are done, `4ag:to-spec` writes `PRD.md` from the map and the decision tickets. Before it runs, `eggs-removal` merges to `main`, and this branch merges `main` (decision 06, item 19). It also records small choices, such as the ticket order and the text of the lint errors.

## Decision

`PRD.md` holds the spec. Brian approved it on 2026-12-06. It records the ticket order, with the pixel diff harness first and the bump second and alone. It also records the `Field` wrapper, the pixel diff as a `make` target outside CI, and the text of each lint error.
