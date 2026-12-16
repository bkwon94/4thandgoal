# Week report

The week report is the page of one published week: the Matchup of the Week, the numbers, each game with its recap, the awards, the standings, and next week. A playoff week is the playoff edition: it has no Matchup of the Week, no numbers, no median game, no Standings, and no Trades. A reader reaches the latest week from the menu, and each past week from the menu or the page. The smoke run drives this recipe as `Week report`.

## Sub-features

- `week-open` opens the report of the latest week from the menu.
- `week-chapters` shows the chapters, down to the Standings.
- `week-rail` jumps to a chapter from the chapter rail on a desktop. The rail lists the chapters in the order of the page.
- `week-leaders` switches the Position leaders to another position with its tab.
- `week-recap` opens the recap of one game.
- `week-past` opens a past week from the menu list "Past weeks".
- `week-previous` opens the week before from the link at the end of the page.
- `week-playoff` opens the latest week of a season in the playoffs, with no Matchup of the Week and no Standings.

## How to get to it (user POV)

- Choose `Open the menu`, then the link `Week 14 Scores and recaps`.
- Choose `Open the menu`, then `Past weeks`, then a link such as `WK 12`.
- Open the route `/<season>/week-13/`.
- Choose the link `Previous` at the end of a week report.
- On the season state `playoff-15`, choose `Open the menu`, then the link `Week 15 Scores and recaps`.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Start on another page.** Open the power rankings on a phone. Run `bin/verify browser open /rankings/ --size phone`. The page "Power Rankings" opens.
- **Open the menu (phone, tablet).** Open the menu sheet. Run `bin/verify browser click --role button --name "Open the menu"` and `bin/verify browser expect --role dialog --name "Pages"`. The sheet "Pages" lists the pages.
- **Open the latest week (phone, tablet).** Choose the link of week 14 in the sheet. Run `bin/verify browser click --role link --name "Week 14 Scores and recaps"` and `bin/verify browser expect --text "Week 14 // Matchup of the Week"`. The report of week 14 opens on the Matchup of the Week.
- **Open the latest week (tablet-wide, desktop).** Choose the link of week 14 in the site menu of the banner. Run `bin/verify browser click --role link --name "Week 14"` and `bin/verify browser expect --text "Week 14 // Matchup of the Week"`. The report of week 14 opens on the Matchup of the Week.
- **Proof of the hero.** Capture the top of the report. Run `bin/verify browser expect --role region --name "Matchup of the Week"`, `bin/verify browser snapshot --aria --path <proof>/week-14.aria.txt` and `bin/verify browser screenshot --path <proof>/week-14.png`. The snapshot holds `region "Matchup of the Week"` and `region "Standings"`.
- **Read the chapters.** Scroll to the Standings. Run `bin/verify browser scroll --role heading --name "Standings"` and `bin/verify browser expect --role list --name "Standings"`. The standings list shows each team.
- **Jump with the chapter rail (desktop).** Choose the rail link "Standings". Run `bin/verify browser expect --role navigation --name "Chapters"`, `bin/verify browser click --selector 'role=navigation[name="Chapters"] >> role=link[name="Standings"]'`, and `bin/verify browser expect --role heading --name "Standings"`. The heading "Standings" is in view under the top band.
- **Switch the position leaders.** Scroll to the Position leaders, and choose the tab "RB". Run `bin/verify browser scroll --role heading --name "Position leaders"`, `bin/verify browser click --role tab --name "RB"`, and `bin/verify browser expect --role tabpanel --name "RB"`. The leaders of the running backs replace the quarterbacks.
- **Open a recap.** Scroll to the games, and choose `Show the details` of the first game. Run `bin/verify browser scroll --role heading --name "Every game"`, `bin/verify browser click --role button --name "Show the details"`, and `bin/verify browser expect --role button --name "Hide the details"`. The recap of the first game opens.
- **Open a past week (phone, tablet).** Choose `Past weeks` in the menu, then week 13. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role button --name "Past weeks"`, `bin/verify browser click --role link --name "WK 13"`, and `bin/verify browser expect --text "Week 13 // Matchup of the Week"`. The report of week 13 opens.
- **Open a past week (tablet-wide, desktop).** Choose the link `Previous` at the end of the report of week 14. Run `bin/verify browser scroll --role navigation --name "Weeks"`, `bin/verify browser click --selector 'role=navigation[name="Weeks"] >> role=link[name=/^Previous/]'`, and `bin/verify browser expect --text "Week 13 // Matchup of the Week"`. The report of week 13 opens.
- **Open the week before.** Choose the link `Previous` at the end of the page. Run `bin/verify browser scroll --role navigation --name "Weeks"`, `bin/verify browser click --selector 'role=navigation[name="Weeks"] >> role=link[name=/^Previous/]'`, and `bin/verify browser expect --text "Week 12 // Matchup of the Week"`. The report of week 12 opens.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The menu link of the latest week names its number, such as "Week 14 Scores and recaps". A publish changes it.
- The chapter rail shows only from a width of 1152 px. A phone shows no rail.
- A phone and an upright tablet show the button "Open the menu". From 1024 px, the banner shows the navigation "Site menu" in its place. It has the link "Week 14" and no list "Past weeks", so a past week opens from the link `Previous`.
- The name of the link `Previous` holds the dates of the week, so its handle is a selector inside the navigation "Weeks".
- The first week of a season has no `Previous` link.
- "Past weeks" lists only the weeks of the season of the page. A page with no season, such as `/`, lists the current season.
- On a page of a past season, the week row names the season year and the week, with a dot between them. With `--season-state two-seasons`, the menu adds the link of the season before under "Past weeks". The data of `cpc` has one season, so it shows no season link.
- A playoff week shows only after `bin/verify launch --client cpc --season-state playoff-15`, or `playoff-16` or `playoff-17`. Each text of those weeks is the fallback text. This recipe drives a regular week, so it fails on those states: it looks for the Matchup of the Week and the Standings.
