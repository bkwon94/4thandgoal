# Power rankings

The power rankings rank each team of the league for the latest ranked week, with a hero card for the leader, a ladder of the other teams, and one tab for each past week. The smoke run drives this recipe as `Power rankings`.

## Sub-features

- `ladder-open` shows the hero card of rank 1 and the ladder of the latest ranked week.
- `ladder-week` switches the ladder to a past week with its tab.
- `ladder-details` opens the details of one row of the ladder.
- `ladder-menu` opens the page from the menu of any page.

## How to get to it (user POV)

- Open the route `/rankings/`.
- Open the route `/<season>/rankings/`, the rankings of one season.
- Open the route `/rankings/#week-<n>`, which selects the tab of that week. A week with no tab, such as a playoff week, selects the last tab.
- Choose the tile `Power Rankings` of the season page `/<season>/`.
- Choose `Open the menu`, then the link `Power Rankings The league, ranked`.
- Choose the link `Read the full report` in the answer of the topic "Power rankings" of the front door. The answer needs the passphrase and no model key.
- Ask the front door where the power rankings are, then choose the link `Open the Power Rankings` of the answer. The answer needs the model keys.
- Ask the front door for all its pages, then choose the tile that starts with `Power Rankings`. The button that starts with `All pages` in the answer about another page opens a list with the same link. The answer about a page that the site does not have shows that list with no button. Each answer of this kind needs the model keys.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the ladder.** Open the page on a phone. Run `bin/verify browser open /rankings/ --size phone`, `bin/verify browser expect --selector 'text=/^WEEK \d+ \/\/ POWER RANKINGS$/'`, and `bin/verify browser expect --role heading --name "The Ladder"`. The page "Power Rankings" opens with the eyebrow of the selected week, such as "WEEK <n> // POWER RANKINGS", and the heading "The Ladder" shows.
- **See the latest week.** Check that the last tab is selected. Run `bin/verify browser expect --selector 'role=tablist[name="Week"] >> css=[role=tab]:last-of-type[aria-selected="true"]'` and `bin/verify browser expect --selector 'role=tabpanel[name=/^Week \d+$/]'`. The last tab, the newest week of the ladder, is selected, and its panel shows.
- **Proof of the latest week.** Capture the ladder. Run `bin/verify browser snapshot --aria --path <proof>/ladder.aria.txt` and `bin/verify browser screenshot --path <proof>/ladder.png`. The snapshot holds `heading "The Ladder"`, the last tab as `[selected]`, and an eyebrow and a `tabpanel` that name the same week as that tab, and the shot is 390 px wide with the logo of the league in the banner.
- **Switch the week.** Choose the third tab from the end, two weeks before the last tab. Run `bin/verify browser click --selector 'role=tablist[name="Week"] >> role=tab >> nth=-3'`, `bin/verify browser expect --selector 'role=tablist[name="Week"] >> css=[role=tab]:nth-last-of-type(3)[aria-selected="true"]'`, and `bin/verify browser expect --selector 'role=tablist[name="Week"] >> css=[role=tab]:last-of-type[aria-selected="false"]'`. The ladder of that week replaces the last week.
- **Open the details of a row.** Choose `Show the details` on the first row. Run `bin/verify browser click --role button --name "Show the details"` and `bin/verify browser expect --role button --name "Hide the details"`. The row opens, and its button reads "Hide the details".
- **Proof of the past week.** Capture the past week. Run `bin/verify browser snapshot --aria --path <proof>/past-week.aria.txt`. The snapshot holds the third tab from the end as `[selected]`, and an eyebrow and a `tabpanel` that name its week.
- **Menu entry (phone, tablet).** Open the page from the menu sheet. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role link --name "Power Rankings The league, ranked"`, and `bin/verify browser expect --selector 'role=tablist[name="Week"] >> css=[role=tab]:last-of-type[aria-selected="true"]'`. The page opens again on the last tab.
- **Menu entry (tablet-wide, desktop).** Open the page from the site menu of the banner. Run `bin/verify browser click --role link --name "Power Rankings"` and `bin/verify browser expect --selector 'role=tablist[name="Week"] >> css=[role=tab]:last-of-type[aria-selected="true"]'`. The page opens again on the last tab.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The recipe names no week. The tabs of the list "Week" run from the oldest week to the newest, so a step picks a tab by its place in the list. The eyebrow names the week of the selected tab in capitals, such as "WEEK <n> // POWER RANKINGS". A selector cannot compare two texts, so the snapshot proves that the eyebrow, the selected tab, and the panel name the same week.
- The ladder ends with the regular season. `<week>` names the newest published week, also in the playoffs, so no step of this recipe uses it.
- `/rankings/` shows the current season (ADR 0045). Each season with a rankings file also has `/<season>/rankings/`. With `--season-state two-seasons`, the rankings route of the season before shows the latest ranked week of that season, and `/rankings/` shows the next season.
- The names of the rows hold team names and records, which change each week. Use the tab, the heading, and the details button as handles.
- The hero card is rank 1, so the ladder list starts at rank 2.
- Once the newest week of the season is a playoff week, the last week of the ladder is final. Its hero shows the tile "Ranking" with "Final" in place of the odds, a line says "The ranking ends with the regular season.", and its cards show no playoff odds. An earlier tab keeps the odds of its week. The first weeks of `cpc` have no odds. On those weeks, the tiles "Playoff" and "Bye" of the hero and the name of each row say "No odds", and the tile "Seed" says "No seed". A tab shows only its week number. With `--season-state playoff-15`, `playoff-16`, or `playoff-17`, the last tab is the last regular week, not the newest published week.
- The menu of a site with the Wrapped home has no link "Power Rankings", so the steps of the menu entry fail there. The state `playoff-17` shows it.
- The recipe sets no `--theme` flag, so the shot is in the light theme.
- A phone and an upright tablet show the button "Open the menu". From 1024 px, the banner shows the navigation "Site menu" in its place, with the link "Power Rankings".
