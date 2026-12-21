# packages/wrapped/site/player: the story player

## Knows

- `WrappedPlayer`, a full-screen layer on the ui-sdk dialog with one bar per card. A card moves on after its time, a tap on the right half goes on, a tap on the left half goes back, and a press pauses.
- The arrow keys move, Space pauses, and Esc, the close button, or a swipe down closes the deck.
- `deckReducer`, the state of a deck, `deckOf`, the deck of a key, and `fieldsOf`, the field of each card.
- `DeckLoader`, the lazy part that fetches and checks wrapped.json, and `deck.css`, the look of the deck.
- With reduced motion, a card fades and nothing moves.

## Ports

- The address of wrapped.json, the avatar of each roster, your team, and the calls that close the deck or open another one.

## Does not do

- It reads no address bar. `launcher.tsx` reads `?wrapped=` and opens the deck.
