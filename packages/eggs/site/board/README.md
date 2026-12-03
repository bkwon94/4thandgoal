# packages/eggs/site/board: the egg board, the egg button, and the egg banner

## Knows

- The egg board in `egg-board.tsx`, from the top: the hero on the six slots of the shared hero, with the grid of the 54 eggs as its feature and the counts left to find, found, and to drop as its stats, the slider of the egg words, the latest claims, and how the hunt works. The slider has a tab row of the egg words in the fixed order, each with the count of its leader, over one slide per word. A slide shows the giant word with the letters of the leader lit, the leader line, the top 5, and "Show all 11". The slides run closest race first, and a won word goes last. A won slide is red, with a WON stamp, its winner, and its gift card.
- The screen in `egg-board-screen.tsx`, which reads the board from the API at each visit. Before the first drop, or on a failed call, it shows the closed content of the app.
- The egg button in `egg-button.tsx`: a link to the egg board for the top band, with a red badge of the count left to find.
- The egg banner in `egg-banner.tsx`: the strip under the top band of the home page. It names the day of the last drop, such as "6 eggs dropped today · 6 left", then "6 eggs dropped Tue · 5 left". A hide stays in this browser until the next drop.
- `use-board.ts`: the board for the button, the banner, and the hunt. Each shows nothing while it loads, when the call fails, or before the first drop. The button holds an empty slot of its own size then, so the top band does not move when it fills in.

## Ports

- `EggsApi` of `../lib/api.ts`. The app gives the real client, and a test gives the one fake.
- Local storage, through `../lib/banner-store.ts`, for the hide state of the banner.

## Does not do

- It shows no page, no spot, and no block.
- It builds no href and no 404 screen. The app passes the href of the egg board and the closed content.
- It mounts nothing in the top band or on the home page. The registry of the client build mounts the button and the banner for a client of the eggs package.
