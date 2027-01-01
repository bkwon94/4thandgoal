# The Race

The Race shows the playoff path of one team: its odds of the chosen goal by final record, where the goal is a playoff spot, a bye, or one seed, the score to beat next week, the league board, and a sim of the next week. A reader with no kept team picks one first. The smoke run drives this recipe as `The Race`.

## Sub-features

- `race-pick` asks a reader with no kept team for a team.
- `race-odds` shows the card "Your team" with the odds of the team.
- `race-sim-week` sims the next week, shows its replay, and closes it.
- `race-team-sheet` opens the sheet of another team from its row of the League board. Its button "Make this Your team" changes the kept team.
- `race-what-if` shows the odds after one result of the group "Results" of the week card. The region "What-if" names the result, and its button "Reset" removes it.

## How to get to it (user POV)

- Choose `Open the menu`, then the link `The Race Your path to the playoffs`.
- Open the route `/<season>/sim/`.
- Choose the tile `The Race` of the season page `/<season>/`.
- Choose the tile that ends with `Open The Race` in the chapter "The Race" of the report of a week with a sim file. The whole tile is the link. A playoff week has none.
- Choose the link `Open The Race` under the standings in an answer of the front door. The link shows only while the page is on.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open, so the browser has no kept team.
- The client sets `page = true` under `[values.sim]` of `client.toml`. `cpc` and `norcal` set `page = false`, so no client reaches this recipe now.
- The latest week is before the last regular week, so the page shows the button "Sim week <n>".

- **Start on another page.** Open the power rankings on a phone. Run `bin/verify browser open /rankings/ --size phone`. The page "Power Rankings" opens.
- **Open the page (phone, tablet).** Choose the link of the menu sheet. Run `bin/verify browser click --role button --name "Open the menu"`, `bin/verify browser click --role link --name "The Race Your path to the playoffs"`, and `bin/verify browser expect --role heading --name "Pick your team"`. The page asks for a team, with the list "Teams".
- **Open the page (tablet-wide, desktop).** Choose the link of the site menu of the banner. Run `bin/verify browser click --role link --name "The Race"` and `bin/verify browser expect --role heading --name "Pick your team"`. The page asks for a team, with the list "Teams".
- **Pick a team.** Choose the first team. Run `bin/verify browser click --selector 'role=list[name="Teams"] >> role=button'` and `bin/verify browser expect --role region --name "Your team"`. The card "Your team" shows the odds of that team.
- **Proof of the odds.** Capture the card. Run `bin/verify browser snapshot --aria --path <proof>/odds.aria.txt` and `bin/verify browser screenshot --path <proof>/odds.png`. The snapshot holds `region "Your team"` and `region "League board"`.
- **Sim the next week.** Choose the sim of the next week. Run `bin/verify browser click --selector 'role=button[name=/^Sim week /]'` and `bin/verify browser expect --role region --name "Sim replay"`. The replay of the next week shows.
- **Proof of the sim.** Capture the replay. Run `bin/verify browser snapshot --aria --path <proof>/sim.aria.txt`. The snapshot holds `region "Sim replay"` with the status of the games of the next week.
- **Close the replay.** Choose `Close the replay`. Run `bin/verify browser click --role button --name "Close the replay"` and `bin/verify browser expect --role region --name "Your team"`. The replay closes, and the card "Your team" shows again.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- With `page = true`, the old URL `/sim/<season>/` answers 301 on the Worker only. With `page = false`, the build writes no redirect for it. The site server of `bin/verify launch` reads no `_redirects`, so it answers 404 there.
- A kept team skips the pick. Each fresh session has no kept team.
- A phone and an upright tablet show the button "Open the menu". From 1024 px, the banner shows the navigation "Site menu" in its place, with the link "The Race".
- The buttons of the list "Teams" carry team names, so the handle is the list. The first team is the first name in alphabetic order.
- With `page = false`, the build has no route `/<season>/sim/`, no menu link, no season tile, and no week chapter. The route shows "Page not found". Record the path with `bin/verify browser note --unreachable`.
- The button of the sim names the next week, and a publish changes it. No placeholder names the next week, so its handle is a selector on the start of its name.
- After the last regular week, each team gets the playoff view. It has no heading "The Race", no League board, and no button "Sim week <n>". Only "Sim the season" shows. The data of `cpc` is in that view now, since its latest week is the last regular week or later.
- The rows of the final records and the rows of the League board name odds that change each week. A seed button names only its seed.
- A set result calls the What-if route of the API with the season of the build. The API answers 422 "The season <n> is not the current season." for another season.
