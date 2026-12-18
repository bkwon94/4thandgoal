# packages/wrapped/site/schema: the schema of wrapped.json

## Knows

- `wrappedSchema`, the zod schema of the decks of one finished season, with one shape of data per card id.
- The types of a deck, a card, a team, and a player.

## Ports

None.

## Does not do

- It writes no file. The pipeline owns the shape, in `wrapped/published.py` (ADR 0013).
