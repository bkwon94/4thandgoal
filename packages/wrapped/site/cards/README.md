# packages/wrapped/site/cards: the cards of a deck

## Knows

- `CardView`, the frame of one card: the scope, the label, the title, the data, and the text. The family and the ground of the card come from its look. The data shrinks to fit the card.
- One part per card id, L1 to L13 and M1 to M14, in one of 6 families: Path, Chart, Player, Number, Versus, and List. Each card has one hero, marked `data-hero`. No table has more than 4 rows.
- The motion of each part, as `data-m` and its delay `--d`, 2 to 4 s per card. Reduced motion shows the end state. A rolled number ends on its exact value.
- The headshot of a player: the large Sleeper picture, then the small one, then the initials.

## Ports

- The card, the team of the deck, the avatar of each roster, your team, and the call that opens the deck of a roster.

## Does not do

- It computes no fact and writes no text. The pipeline writes both into wrapped.json.
- It reads no file, no env, and no config.
