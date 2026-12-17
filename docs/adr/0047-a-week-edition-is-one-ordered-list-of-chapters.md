# A week edition is one ordered list of chapters

The plan `.scratch/playoff-weeks/PLAN.md` gives weeks 15 to 17 a playoff report with other chapters in another order.
Before this ADR, the week page wrote its chapters in one block of markup, and the chapter rail had its own list of
links. The pipeline built its prose blocks in one fixed order. A second report shape would have needed a second copy of
each list, and the rail and the page could drift apart.

## The decision

A weekly report has one **edition**: an ordered list of chapters.

- On the site, `apps/site/src/app/_routes/week/sections.tsx` holds each edition. One entry has its id, its rail label,
  its show rule, and its component. `EditionColumn` renders the entries that show, and gives the rail the same
  entries. So a move in one list moves the chapter on the page and in the rail at one time.
- In the pipeline, `EDITION_CHAPTERS` of `packages/week/python/src/week/sheet/base.py` names the prose blocks of each
  edition, in their order. `assemble.chapters` builds only those. The blocks of the chapter port come after them.
- `page.json` and the facts file get the key `edition`. The site reads the key as optional, and a file with no key is
  `regular`. So `PAGE_SCHEMA_VERSION` stays 2, and each published week reads as before.
- The order lives in code. `client.toml` and `page.json` hold no order.

## The cost

- A new edition needs a change of code in both apps, not a change of config.
- A client cannot reorder its chapters alone.
