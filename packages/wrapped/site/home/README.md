# packages/wrapped/site/home: the Wrapped home

## Knows

- `WrappedHome`, the home page of a finished season: the season as the hero, and the buttons of the deck of Your team and of the league deck.
- `WrappedTile`, one large button that plays a deck, on the brand or the raised ground of the Wrapped palette.
- `home.css`, the look of the home and of each tile. With reduced motion, each part fades and nothing moves.

## Ports

- The season, the league name, Your team, and the calls that open a deck.

## Does not do

- It reads no stored team and opens no team picker. The site route does both, and `launcher.tsx` opens the deck.
