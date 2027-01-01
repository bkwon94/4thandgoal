# Managers

The managers index lists each team with its playoff odds, or with its final seed in the playoffs. A tap on a row opens its card with the record, the grade, and a link to the manager page, which shows the Season So Far, the roster, the best adds, the top performers, and the moves of that team. After the final, the manager page also plays the Wrapped deck of its team. The smoke run drives this recipe as `Managers`.

## Sub-features

- `managers-index` lists each team with its odds or its final seed, from the menu.
- `managers-card` opens the card of one row with its grade dial.
- `managers-page` opens the manager page of one team. The link "← All Managers" goes back to the index.
- `managers-grade` opens the popover "How The Grade Reads" from the grade of the hero of a manager page. The name of its button ends with "how the grade reads".
- `managers-wrapped` plays the Wrapped deck of the team from the button "Your <season> Fantasy Season Wrapped" of its manager page, when the current season has its Wrapped file.

## How to get to it (user POV)

- Choose `Open the menu`, then the link `Managers Grades and records`.
- Open the route `/<season>/managers/`.
- Choose the tile `Managers` of the season page `/<season>/`.
- Choose a row of the list "Standings" of the report of a regular week, which opens the manager page of that team. A playoff week has no such list.
- Open a game of the chapter "Every game" of a regular week, then choose its link `Manager page`.
- Choose a team name in the chapter "Trades" of a regular week that has trades.
- Choose the link `Manager page` on the hero card or on an open row of the power rankings.
- Choose the name of another team in the chapter "Moves" of a manager page.
- Choose the link `Read the full report` in the answer of the topic "Your season" of the front door, which opens the manager page of Your team. The answer needs the passphrase and no model key.
- Choose the same link in the answer of the topic "How you stack up" or "Weak spots". These answers need the model keys.
- Ask the front door where the managers are, then choose the link `Open the Managers` of the answer. Or ask for all its pages, then choose the tile that starts with `Managers`. Each answer needs the model keys.
- Choose the tile `Managers` of the Tools chapter of the home page of a client with `front_door = false`. `cpc` and `norcal` set `front_door = true`, so they show no such chapter.
- In a regular week, choose the link `Read the full report` in the answer of the topic "Playoff race", which opens the index. In a playoff week, the link opens the bracket of the week report.
- When Trades are open, choose the link `Open your manager page` in the answer of the topic "Sell high or buy low". The answer needs the model keys.
- Choose `Open the menu`, then the link `Managers Grades and records`, on the Wrapped home after the final.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Start on another page.** Open the power rankings on a phone. Run `bin/verify browser open /rankings/ --size phone`. The page "Power Rankings" opens.
- **Open the index (phone, tablet).** Choose the link of the menu sheet. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role link --name "Managers Grades and records"`, and `bin/verify browser expect --role heading --name "Managers"`. The page "Managers" shows the heading and the list "Index List".
- **Open the index (tablet-wide, desktop).** Choose the link of the site menu of the banner. Run `bin/verify browser click --role link --name "Managers"` and `bin/verify browser expect --role heading --name "Managers"`. The page "Managers" shows the heading and the list "Index List".
- **Proof of the index.** Capture the closed rows. Run `bin/verify browser expect --role list --name "Index List"`, `bin/verify browser snapshot --aria --path <proof>/index.aria.txt`, and `bin/verify browser screenshot --path <proof>/index.png`. The snapshot holds one button per team.
- **Open a card.** Choose the first row. Run `bin/verify browser click --selector 'role=list[name="Index List"] >> role=button'`, `bin/verify browser expect --selector 'role=list[name="Index List"] >> role=list[name="Grade Dial"]'`, and `bin/verify browser expect --selector 'role=list[name="Index List"] >> role=link[name=/Manager page of /] >> visible=true'`. The card opens with the grade dial and the link to the manager page.
- **Proof of the card.** Capture the open card. Run `bin/verify browser screenshot --path <proof>/card.png`. The shot shows the open card with its grade dial.
- **Open the manager page.** Choose the link of the card. Run `bin/verify browser click --selector 'role=list[name="Index List"] >> role=link[name=/Manager page of /] >> visible=true'`, `bin/verify browser expect --selector 'role=heading[level=1]'`, and `bin/verify browser expect --role heading --name "Season So Far"`. The manager page of that team opens with the team name as its title.
- **Proof of the manager page.** Capture the page. Run `bin/verify browser snapshot --aria --path <proof>/manager.aria.txt` and `bin/verify browser screenshot --path <proof>/manager.png`. The snapshot holds `heading "Season So Far"` and `heading "Roster"`.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The name of each row spells the team name with a space between the letters, such as "1 T e a m 100%", or "1 T e a m Seed 1" in the playoffs. Use the list as the handle, not the name.
- The first number of a row is the rank of the power rankings, not the seed. The seeds of the list can be out of order.
- The link of a card has the name "Manager page Manager page of" and the team name. Scope each handle of the card to the list "Index List".
- From 1024 px, a stage beside the list shows the staged row with its own list "Grade Dial" and its own link "Manager page", before any tap. An unscoped handle can match the stage.
- A phone and an upright tablet show the button "Open the menu". From 1024 px, the banner shows the navigation "Site menu" in its place, with the link "Managers".
- The filter buttons "All", "In", "Bubble", and "Out" name a count that changes each week. A filter with a count of 0, such as "Bubble 0", is disabled. "Bubble" shows only before the playoffs.
- Once the newest week of the season is a playoff week, the index shows only "All", "In", and "Out", and each row shows "Seed <n>" in place of its odds. The hero of the manager page shows the tile "Final seed" in place of "Playoff", "Bye", and "Seed". The default launch of `cpc` shows this state while its latest week is a playoff week. The meta line of the index then stays on the last regular week, such as "12 teams · through week <n>", in each playoff week. With `--season-state playoff-15`, the menu opens the managers index of the season of the fixture.
- The button "Your <season> Fantasy Season Wrapped" shows only on a manager page of the current season, and only when that season has `wrapped.json`. A past season keeps its file, but its manager pages show no button. Launch `--season-state playoff-17`, open `/<season>/managers/<roster id>/`, and run `bin/verify browser click --role button --name "Your <season> Fantasy Season Wrapped"`. The deck of that team opens over the manager page, and Esc closes it back to the page.
- Each season with a managers file has its managers pages. The menu links the index of the current season: the newest season with a published week (ADR 0045). With `--season-state table-only`, the menu opens the managers index of the season of the repo. With `two-seasons`, the menu opens the managers index of the next season, and a week page of the season before links to a manager page of that season. The smoke log names the route after each bullet.
