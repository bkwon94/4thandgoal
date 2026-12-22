# packages/wrapped/site/fixtures: the real decks of a finished season

## Knows

- `cpc-2025.json`, the wrapped.json of the finished cpc season 2025 that the pipeline wrote with `claude -p`.
- The season state playoff-17 of the CLI verify publishes it beside week 17.
- `cpc-2026-median.json`, the cards M1 and M15 of wsh5022 of cpc 2026, the first season with the median game, with their template text. A site test renders the median card from it.

## Ports

None.

## Does not do

- It holds no made-up data. A new build of the pipeline replaces the file whole.
