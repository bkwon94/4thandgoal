# Season page

The season page of one season lists the pages of that season: the power rankings, the managers, the midseason report, and The Race, each when the season has it. Under them it lists each week of the season, newest first. A client with a past season links its page from the menu, as "2026 season". The smoke run drives this recipe as `Season page`.

## Sub-features

- `season-open` opens the season page of one season.
- `season-parts` shows a tile for each page that the season has.
- `season-weeks` lists each week of the season, newest first.
- `season-part-open` opens one page of the season from its tile.

## How to get to it (user POV)

- Open the route `/2026/`.
- Choose `Open the menu`, then the link `2026 season` under the week row. Only a client with a past season shows it.
- Choose the row `2026 season` at the end of the chapter "Weekly Reports" of the home page. Only a client with a past season shows it.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the season page.** Open the page of 2026 on a phone. Run `bin/verify browser open /2026/ --size phone` and `bin/verify browser expect --role heading --name "2026 season"`. The page "2026 season" opens.
- **Proof of the parts.** Capture the tiles. Run `bin/verify browser expect --role region --name "Season pages"`, `bin/verify browser snapshot --aria --path <proof>/season.aria.txt`, and `bin/verify browser screenshot --path <proof>/season.png`. The snapshot holds a link for "Power Rankings", "Managers", "Midseason Report", and "The Race".
- **Proof of the weeks.** Scroll to the weeks. Run `bin/verify browser scroll --role heading --name "Weekly Reports"`, `bin/verify browser expect --role region --name "Weekly Reports"`, and `bin/verify browser screenshot --path <proof>/weeks.png`. The chapter lists each week of 2026, newest first.
- **Open a page of the season.** Choose the tile of the managers. Run `bin/verify browser click --selector 'role=region[name="Season pages"] >> role=link[name=/^Managers/]'` and `bin/verify browser expect --role heading --name "Managers"`. The managers index of 2026 opens.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The data of `cpc` has one season, so its menu and its home page show no link "2026 season". Open the route, or launch with `--season-state two-seasons` to see the link.
- With `--season-state two-seasons`, 2027 is the current season. The menu then links "2026 season", and the page `/2027/` lists no midseason report.
- The name of each tile holds its line of copy, such as "Managers One page per team: grade, odds, moves, and performers.", so the handle matches the start of the name.
- The name of each week row holds its dates and the teams of its Matchup of the Week, which change each week.
