# Week report

The week report is the page of one published week: the Matchup of the Week, the numbers, each game with its recap, the awards, the standings, and next week. A playoff week is the playoff edition: it opens with the name of the round, or with the champion in the last week. Then it has the winners bracket and the toilet bowl, each with the recaps of its games in place, the Game Changer, the awards, and the Position leaders. It ends with next week, or with the final places in the last week. The edition has no Matchup of the Week, no numbers, no median game, no Standings, and no Trades. A reader reaches the latest week from the menu, and each past week from the menu, the season page, or the page. The smoke run drives this recipe as `Week report`.

## Sub-features

- `week-open` opens the report of the latest week from the menu, a regular or a playoff week.
- `week-chapters` shows the chapters of a regular week, from the Matchup of the Week down to the Standings.
- `week-rail` jumps to a chapter from the chapter rail on a desktop. The rail lists the chapters in the order of the page.
- `week-leaders` switches the Position leaders to another position with its tab.
- `week-recap` opens the recap of one game in place.
- `week-past` opens a past week from the menu list "Past weeks".
- `week-previous` opens the week before from the link at the end of the page. The link `Next` beside it opens the week after, on each week but the latest.
- `week-first` opens the oldest published week of the season from the season page.
- `week-playoff` opens the latest week of a season in the playoffs, with the winners bracket, the toilet bowl, and no Matchup of the Week and no Standings. In a league with fees, such as `cpc`, the toilet bowl names the fee of last place and of the place before it, and the final places of the last week show each fee.

## How to get to it (user POV)

- Choose `Open the menu`, then the link of the latest week, such as the link that ends with `Scores and recaps`.
- Choose `Open the menu`, then `Past weeks`, then the chip of a past week.
- Open the season page `/<season>/`, then the last row of "Weekly Reports", the oldest published week of the season.
- Choose the link `Previous` or `Next` at the end of a week report.
- Choose the link `Read the full report` of a topic answer of the front door, such as "Your next matchup". It opens the latest week at the next game of the team. In a playoff week, a team with no next game goes to its bracket. The answer "Week recap" opens the top of the week. The answer "Playoff race" opens the week at `#winners-bracket` or `#toilet-bowl` only in a playoff week. In a regular week, it opens the managers index. The answer "Your last matchup" opens the week at the last game of the team, or at its bracket in a playoff week. The answer "Position leaders and recent trades" opens it at `#leaders`.
- Ask the front door for the report of the week, then choose the link that starts with `Open Week`. Or ask for all its pages, then choose the tile that starts with `Week`. Each answer needs the model keys.
- Choose the link that starts with `Read Week`, or a row of the chapter "Weekly Reports", on the home page of a client with `front_door = false`. `cpc` and `norcal` set `front_door = true`, so they show no such page.
- On the page "Page not found", choose the link that starts with `Go to Week`, which opens the latest week.
- Open the route of one week under `/<season>/`.
- In the playoffs, open the latest week from the menu for the playoff edition. The season states `playoff-15`, `playoff-16`, and `playoff-17` show it at any time of the year.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check. The recipe also passes on an instance of a playoff state.
- No browser session is open.

- **Start on the season page.** Open the page of the current season on a phone. Run `bin/verify browser open /<season>/ --size phone` and `bin/verify browser expect --role region --name "Weekly Reports"`. The season page lists its weeks, newest first.
- **Open the first week.** Choose the last week row. Run `bin/verify browser click --selector 'role=region[name="Weekly Reports"] >> role=link[name=/^Week \d+ /] >> nth=-1'` and `bin/verify browser expect --role region --name "Matchup of the Week"`. The report of the oldest published week opens on the Matchup of the Week.
- **Proof of the hero.** Capture the top of the regular report. Run `bin/verify browser snapshot --aria --path <proof>/first-week.aria.txt` and `bin/verify browser screenshot --path <proof>/first-week.png`. The snapshot holds `region "Matchup of the Week"` and `region "Standings"`.
- **Read the chapters.** Scroll to the Standings. Run `bin/verify browser scroll --role heading --name "Standings"` and `bin/verify browser expect --role list --name "Standings"`. The standings list shows each team.
- **Jump with the chapter rail (desktop).** Choose the rail link "Standings". Run `bin/verify browser expect --role navigation --name "Chapters"`, `bin/verify browser click --selector 'role=navigation[name="Chapters"] >> role=link[name="Standings"]'`, and `bin/verify browser expect --role heading --name "Standings"`. The heading "Standings" is in view under the top band.
- **Open the menu (phone, tablet).** Open the menu sheet. Run `bin/verify browser click --role button --name "Open the menu"` and `bin/verify browser expect --role dialog --name "Pages"`. The sheet "Pages" lists the pages.
- **Open the latest week (phone, tablet).** Choose the link of the latest week in the sheet. Run `bin/verify browser click --selector 'role=dialog[name="Pages"] >> role=link[name=/ Scores and recaps$/]'` and `bin/verify browser expect --selector 'text=/^Week \d+ \/\/ /'`. The report of the latest week opens on its eyebrow.
- **Open the latest week (tablet-wide, desktop).** Choose the link of the latest week in the site menu of the banner. Run `bin/verify browser click --selector 'role=navigation[name="Site menu"] >> role=link[name=/^Week \d+$/]'` and `bin/verify browser expect --selector 'text=/^Week \d+ \/\/ /'`. The report of the latest week opens on its eyebrow.
- **Proof of the latest week.** Capture the top of the latest report. Run `bin/verify browser snapshot --aria --path <proof>/latest-week.aria.txt` and `bin/verify browser screenshot --path <proof>/latest-week.png`. A regular week holds `region "Matchup of the Week"`. A playoff week holds `region "Winners bracket"` and `region "Toilet bowl"`.
- **Switch the position leaders.** Scroll to the Position leaders, and choose the tab "RB". Run `bin/verify browser scroll --role heading --name "Position leaders"`, `bin/verify browser click --role tab --name "RB"`, and `bin/verify browser expect --role tabpanel --name "RB"`. The leaders of the running backs replace the quarterbacks.
- **Open a recap.** Scroll to the first game card, and choose `Show the details`. Run `bin/verify browser scroll --role button --name "Show the details"`, `bin/verify browser click --role button --name "Show the details"`, and `bin/verify browser expect --role button --name "Hide the details"`. The recap of the game opens in place.
- **Open a past week (phone, tablet).** Choose `Past weeks` in the menu, then the first chip, the newest week before the page. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role button --name "Past weeks"`, `bin/verify browser click --selector 'role=dialog[name="Pages"] >> role=link[name=/^WK \d+$/] >> nth=0'`, and `bin/verify browser expect --selector 'text=/^Week \d+ \/\/ /'`. The report of a past week opens.
- **Open a past week (tablet-wide, desktop).** Choose the link `Previous` at the end of the report of the latest week. Run `bin/verify browser scroll --role navigation --name "Weeks"`, `bin/verify browser click --selector 'role=navigation[name="Weeks"] >> role=link[name=/^Previous/]'`, and `bin/verify browser expect --selector 'text=/^Week \d+ \/\/ /'`. The report of the week before opens.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The recipe names no week number, so a publish of a new week, a regular or a playoff week, does not break it. The latest week can be a playoff week, so each step on it checks only what both editions have: the eyebrow, the Position leaders, and a recap.
- The oldest published week of a season is a regular week, so the steps of the Matchup of the Week and the Standings run there. It has no `Previous` link. In the data of `cpc`, it is not the first week of the season.
- The eyebrow of a regular week reads "Week" with two digits, then "// Matchup of the Week". The eyebrow of a playoff week reads "// Playoffs", or "// <season> Champion" in the last week.
- The chapter rail shows only from a width of 1152 px. A phone shows no rail.
- A phone and an upright tablet show the button "Open the menu". From 1024 px, the banner shows the navigation "Site menu" in its place. It has the link of the latest week and no list "Past weeks", so a past week opens from the link `Previous`.
- The name of the link `Previous` holds the dates of the week, so its handle is a selector inside the navigation "Weeks".
- "Past weeks" lists only the weeks of the season of the page, newest first. A page with no season, such as `/`, lists the current season.
- On a page of a past season, the week row names the season year and the week, with a dot between them. With `--season-state two-seasons`, the menu adds the link of the season before under "Past weeks". The data of `cpc` has one season, so it shows no season link.
- The default launch shows a playoff week when the latest published week of `cpc` is one. For a fixed round, run `bin/verify launch --client cpc --season-state playoff-15`, or `playoff-16` or `playoff-17`. Each text of the weeks of those states is the fallback text. Those states hold one season from its last regular week, so the oldest published week of that season is a regular week.
