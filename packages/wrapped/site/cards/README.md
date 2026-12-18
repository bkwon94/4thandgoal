# packages/wrapped/site/cards: the cards of a deck

## Knows

- `CardView`, the frame of one card: the slab with the kicker and the title, the data, and the text. The data shrinks to fit the card.
- One part per card id, L1 to L13 and M1 to M14, each with one hero: a rolled number, a cutout headshot, a score bug, a ladder of playoff games, a line of the weekly scores, the win chance at each kickoff of a collapse, or a trade swap. No table has more than 4 rows.
- The entry motion of each part, as `data-a` and its step. The title stages in the middle of the card, then moves into the slab. A rolled number ends on its exact value.

## Ports

- The card, the team of the deck, the avatar of each roster, your team, and the call that opens the deck of a roster.

## Does not do

- It computes no fact and writes no text. The pipeline writes both into wrapped.json.
- It reads no file, no env, and no config.
