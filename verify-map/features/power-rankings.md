# Power rankings

The power rankings rank each team of the league for the latest week, with a hero card for the leader, a ladder of the other teams, and one tab for each past week. The smoke run drives this recipe as `Power rankings`.

## Sub-features

- `ladder-open` shows the hero card of rank 1 and the ladder of the latest week.
- `ladder-week` switches the ladder to a past week with its tab.
- `ladder-details` opens the details of one row of the ladder.
- `ladder-menu` opens the page from the menu of any page.

## How to get to it (user POV)

- Open the route `/rankings/`.
- Open the route `/<season>/rankings/`, the rankings of one season.
- Choose the tile `Power Rankings` of the season page `/<season>/`.
- Choose `Open the menu`, then the link `Power Rankings The league, ranked`.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the ladder.** Open the page on a phone. Run `bin/verify browser open /rankings/ --size phone`, `bin/verify browser expect --text "Week <week> // Power Rankings"`, and `bin/verify browser expect --role heading --name "The Ladder"`. The page "Power Rankings" opens with the eyebrow of the latest week, such as "WEEK <week> // POWER RANKINGS", and the heading "The Ladder" shows.
- **See the latest week.** Check the tab of the latest week. Run `bin/verify browser expect --role tabpanel --name "Week <week>"`. The panel of the latest week shows.
- **Proof of the latest week.** Capture the ladder. Run `bin/verify browser snapshot --aria --path <proof>/ladder.aria.txt` and `bin/verify browser screenshot --path <proof>/ladder.png`. The snapshot holds `heading "The Ladder"` and the tab of the latest week as `[selected]`, and the shot is 390 px wide with the logo of the league in the banner.
- **Switch the week.** Choose the tab of two weeks before the latest week. Run `bin/verify browser click --role tab --name "Week <week-2>"` and `bin/verify browser expect --role tabpanel --name "Week <week-2>"`. The ladder of that week replaces the latest week.
- **Open the details of a row.** Choose `Show the details` on the first row. Run `bin/verify browser click --role button --name "Show the details"` and `bin/verify browser expect --role button --name "Hide the details"`. The row opens, and its button reads "Hide the details".
- **Proof of the past week.** Capture the past week. Run `bin/verify browser snapshot --aria --path <proof>/week-<week-2:02>.aria.txt`. The snapshot holds the tab of that week as `[selected]`.
- **Menu entry (phone, tablet).** Open the page from the menu sheet. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role link --name "Power Rankings The league, ranked"`, and `bin/verify browser expect --role tabpanel --name "Week <week>"`. The page opens again on the latest week.
- **Menu entry (tablet-wide, desktop).** Open the page from the site menu of the banner. Run `bin/verify browser click --role link --name "Power Rankings"` and `bin/verify browser expect --role tabpanel --name "Week <week>"`. The page opens again on the latest week.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The tab of a week and the eyebrow name the week with no leading zero, as `<week>` writes it. A publish adds a tab and moves the selected tab, and `<week>` follows it.
- `/rankings/` shows the current season (ADR 0045). Each season with a rankings file also has `/<season>/rankings/`. With `--season-state two-seasons`, the rankings route of the season before shows the latest week of that season, and `/rankings/` shows the next season.
- The names of the rows hold team names and records, which change each week. Use the tab, the heading, and the details button as handles.
- The hero card is rank 1, so the ladder list starts at rank 2.
- Once the newest week of the season is a playoff week, the last week of the ladder is final. Its hero shows the tile "Ranking" with "Final" in place of the odds, a line says "The ranking ends with the regular season.", and its cards show no playoff odds. An earlier tab keeps its odds. With `--season-state playoff-15`, the latest week is still 14.
- The recipe sets no `--theme` flag, so the shot is in the light theme.
- A phone and an upright tablet show the button "Open the menu". From 1024 px, the banner shows the navigation "Site menu" in its place, with the link "Power Rankings".
