# packages/wrapped/site/cards: the cards of a deck

## Knows

- `CardView`, the frame of one card: the kicker, the title, the data, and the text. The data shrinks to fit the card.
- One part per card id, L1 to L13 and M1 to M14, each with one form: big numbers, a ranked list, a game row, a player tile, a chart of the weekly scores, or a bracket path.
- The entry motion of each part, as `data-a` and its step.

## Ports

- The card, the team of the deck, the avatar of each roster, your team, and the call that opens the deck of a roster.

## Does not do

- It computes no fact and writes no text. The pipeline writes both into wrapped.json.
- It reads no file, no env, and no config.
