# Week report

The week report is the page of one published week: the Matchup of the Week, the numbers, each game with its recap, the awards, the standings, and next week. A reader reaches the latest week from the menu, and each past week from the menu or the page. The smoke flow `Week report` drives it.

## Sub-features

- `week-open` opens the report of the latest week from the menu.
- `week-chapters` shows the chapters, down to the Standings.
- `week-recap` opens the recap of one game.
- `week-past` opens a past week from the menu list "Past weeks".
- `week-previous` opens the week before from the link at the end of the page.

## How to get to it (user POV)

- Choose `Open the menu`, then the link `Week 13 Scores and recaps`.
- Choose `Open the menu`, then `Past weeks`, then a link such as `WK 12`.
- Open the route `/2026/week-13/`.
- Choose the link `Previous` at the end of a week report.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the menu.** Start on another page and open the menu. Run `bin/verify browser open /rankings/ --size phone`, `bin/verify browser click --role button --name "Open the menu"`, and `bin/verify browser expect --role dialog --name "Pages"`. The sheet "Pages" lists the pages.
- **Open the latest week.** Choose the link of week 13. Run `bin/verify browser click --role link --name "Week 13 Scores and recaps"` and `bin/verify browser expect --text "Week 13 // Matchup of the Week"`. The report of week 13 opens on the Matchup of the Week.
- **Proof of the hero.** Capture the top of the report. Run `bin/verify browser snapshot --aria --path <proof>/week-13.aria.txt` and `bin/verify browser screenshot --path <proof>/week-13.png`. The snapshot holds `region "Matchup of the Week"` and `region "Standings"`.
- **Read the chapters.** Scroll to the Standings. Run `bin/verify browser scroll --role heading --name "Standings"` and `bin/verify browser expect --role list --name "Standings"`. The standings list shows each team.
- **Open a recap.** Scroll to the games, and choose `Show the details` of the first game. Run `bin/verify browser scroll --role heading --name "Every game"`, `bin/verify browser click --role button --name "Show the details"`, and `bin/verify browser expect --role button --name "Hide the details"`. The recap of the first game opens.
- **Open a past week.** Choose `Past weeks` in the menu, then week 12. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role button --name "Past weeks"`, `bin/verify browser click --role link --name "WK 12"`, and `bin/verify browser expect --text "Week 12 // Matchup of the Week"`. The report of week 12 opens.
- **Open the week before.** Choose the link `Previous` at the end of the page. Run `bin/verify browser scroll --role navigation --name "Weeks"`, `bin/verify browser click --selector 'role=navigation[name="Weeks"] >> role=link[name=/^Previous/]'`, and `bin/verify browser expect --text "Week 11 // Matchup of the Week"`. The report of week 11 opens.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The menu link of the latest week names its number, such as "Week 13 Scores and recaps". A publish changes it.
- The chapter rail shows only from a width of 1152 px. A phone shows no rail.
- The name of the link `Previous` holds the dates of the week, so its handle is a selector inside the navigation "Weeks".
- The first week of a season has no `Previous` link.
