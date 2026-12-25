# Season page

The season page of one season lists the pages of that season: the power rankings, the managers, the midseason report, and The Race, each when the season has it. The Race shows only when the client turns on its page. Under them it lists each week of the season, newest first. A client with a past season links its page from the menu sheet of a phone or an upright tablet, with the season year and the word "season" as its name. The smoke run drives this recipe as `Season page`.

## Sub-features

- `season-open` opens the season page of one season.
- `season-parts` shows a tile for each page that the season has.
- `season-weeks` lists each week of the season, newest first.
- `season-part-open` opens one page of the season from its tile.

## How to get to it (user POV)

- Open the route `/<season>/`.
- On a phone or an upright tablet, choose `Open the menu`, then the link of a past season in the list "Past seasons". Only a client with a past season shows it.
- Choose the row of a past season at the end of the chapter "Weekly Reports" of the home page. Only a client with a past season and with `front_door = false` shows it. `cpc` and `norcal` set `front_door = true`.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the season page.** Open the page of the current season on a phone. Run `bin/verify browser open /<season>/ --size phone` and `bin/verify browser expect --role heading --name "<season> season"`. The season page opens with the year of the season in its heading.
- **Proof of the parts.** Capture the tiles. Run `bin/verify browser expect --role region --name "Season pages"`, `bin/verify browser snapshot --aria --path <proof>/season.aria.txt`, and `bin/verify browser screenshot --path <proof>/season.png`. The snapshot holds a link for "Power Rankings", "Managers", and "Midseason Report", and no link for "The Race".
- **Proof of the weeks.** Scroll to the weeks. Run `bin/verify browser scroll --role heading --name "Weekly Reports"`, `bin/verify browser expect --role region --name "Weekly Reports"`, and `bin/verify browser screenshot --path <proof>/weeks.png`. The chapter lists each week of the season, newest first.
- **Open a page of the season.** Choose the tile of the managers. Run `bin/verify browser click --selector 'role=region[name="Season pages"] >> role=link[name=/^Managers/]'` and `bin/verify browser expect --role heading --name "Managers"`. The managers index of that season opens.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The data of `cpc` has one season, so its menu shows no season link. Open the route, or launch with `--season-state two-seasons` to see the link in the menu sheet. From 1024 px, the navigation "Site menu" shows no season link in any state.
- With `--season-state two-seasons`, the next season is the current season. The menu then links the season before, and the season page of the next season lists no midseason report.
- The name of each tile holds its line of copy, such as "Managers One page per team: grade, odds, moves, and performers.", so the handle matches the start of the name.
- The tile "The Race" shows only when `client.toml` sets `page = true` under `[values.sim]`. `cpc` and `norcal` set `page = false`, so the page shows three tiles.
- The name of each week row holds its dates and the teams of its Matchup of the Week, which change each week. The row of a playoff week names its round in place of the teams, such as "Playoffs · Round 1".
