# Analyzer

The trade analyzer grades a trade between two or more teams. A reader gives the league passphrase, picks two teams, adds one player that each side gets, and chooses "Grade the Trade". The grade shows a Lean word on its scale and a Case. After the trade deadline, the page shows only the closed line and a Home link. The smoke run drives this recipe as `Analyzer`.

## Sub-features

- `analyzer-closed` shows the closed page when Trades are closed.
- `analyzer-passphrase` asks for the league passphrase when Trades are open.
- `analyzer-pick` picks the two teams and one player for each side. The button "Add a team" adds a third and a fourth team.
- `analyzer-grade` grades the trade and shows the Lean and the Case.
- `analyzer-edit` changes a graded trade with the button "Edit the trade", then grades it again with "Regrade the Trade".
- `analyzer-find` shows the region "Trade Ideas" with the choice "Find a trade" of the radio group "Mode", when Trades are open and the client turns on the finder.

## How to get to it (user POV)

- Open the route `/analyze/`.
- When Trades are open, choose `Open the menu`, then the link `Trade Analyzer Check a trade`. From 1024 px, choose the link `Trade Analyzer` of the navigation "Site menu".
- When Trades are open, open the route `/analyze/?mode=find` for the finder.
- When Trades are open, choose the tile "Trade Analyzer" of the Tools chapter of the home page of a client with `front_door = false`. `cpc` and `norcal` set `front_door = true`, so they show no such chapter.
- At any time before the Lock, on a client with `deadline_week = true`, such as `cpc`, choose the button that starts with `Open the Trade Wire`. Then choose `Grade a trade` or `Find a trade` in its sheet.
- When Trades are open, choose a link "Open it on the Trade page", "Check this trade", "Build a trade on the Trade page", or "Open the Trade page" in a trade answer of the front door. The topic "Trade check" of the list "All Topics" shows "Open the Trade page" with the passphrase and no model key. Each other trade answer needs the model keys. While Trades are closed, the API answers 410 on each trade route, so no trade answer shows.
- When Trades are open, ask the front door for all its pages, then choose the tile that starts with `Trade Analyzer` in the list "Tools". The answer needs the model keys.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, launched in a shell that sourced `~/.secrets`, and `bin/verify doctor` passes each check.
- No browser session is open.
- The passphrase of the local API is `localtest`.
- The data of `cpc` has Trades closed, because the Lock of its current season has passed. So `map drive` skips each bullet with `(Trades open)`.

- **Open the analyzer.** Open the page on a phone. Run `bin/verify browser open /analyze/ --size phone`. The page with the title "Trade Analyzer" opens.
- **See the closed page (Trades closed).** Check the closed line and the Home link. Run `bin/verify browser expect --role heading --name "The trade deadline has passed. Trades open again next season."`, `bin/verify browser expect --role link --name "Home"`, and `bin/verify browser expect --selector 'role=region[name="Trades closed"] >> role=link[name="Home"]'`. The region "Trades closed" shows the line and one Home link. From 1024 px, the navigation "Site menu" has a second link "Home", so the last handle names the region.
- **Proof of the closed page (Trades closed).** Capture the closed page. Run `bin/verify browser snapshot --aria --path <proof>/closed.aria.txt` and `bin/verify browser screenshot --path <proof>/closed.png`. The snapshot holds `region "Trades closed"` with the line.
- **Give the passphrase (Trades open).** Type the passphrase and continue. Run `bin/verify browser fill --selector 'role=dialog[name="League Passphrase"] >> role=textbox[name="Passphrase"]' --value localtest`, `bin/verify browser click --role button --name "Continue"`, and `bin/verify browser expect --selector 'role=button[name="Pick Your Team"][disabled=false]' --wait 30`. The dialog closes, and the teams load.
- **Open the finder (Trades open).** Choose "Find a trade" in the group "Mode", then go back. Run `bin/verify browser click --role radio --name "Find a trade"`, `bin/verify browser expect --role region --name "Trade Ideas"`, `bin/verify browser expect --role button --name "Find a Trade"`, `bin/verify browser click --role radio --name "Grade a trade"`, and `bin/verify browser expect --selector 'role=button[name="Pick Your Team"][disabled=false]' --wait 30`. The finder shows its button "Find a Trade", and the trade form comes back.
- **Pick your team (Trades open).** Open the picker and choose the first team. Run `bin/verify browser click --role button --name "Pick Your Team"`, `bin/verify browser expect --role dialog --name "Pick Your Team" --wait 10`, and `bin/verify browser click --selector 'role=dialog[name="Pick Your Team"] >> role=list[name="Teams"] >> button:enabled'`. The first side has a team.
- **Pick team two (Trades open).** Open the second picker and choose the first free team. Run `bin/verify browser click --role button --name "Pick Team Two"`, `bin/verify browser expect --role dialog --name "Pick Team Two" --wait 10`, and `bin/verify browser click --selector 'role=dialog[name="Pick Team Two"] >> role=list[name="Teams"] >> button:enabled'`. The second side has a team.
- **Add a player to your side (Trades open).** Add the first player that your team gets. Run `bin/verify browser click --role button --name "Add a player Your Team gets"`, `bin/verify browser click --selector 'role=dialog >> role=checkbox'`, and `bin/verify browser click --selector 'role=dialog >> role=button[name=/^Done/]'`. Your side lists one player.
- **Add a player to team two (Trades open).** Add the first player that team two gets. Run `bin/verify browser click --role button --name "Add a player Team Two gets"`, `bin/verify browser click --selector 'role=dialog >> role=checkbox'`, and `bin/verify browser click --selector 'role=dialog >> role=button[name=/^Done/]'`. Each side lists one player.
- **Grade the trade (Trades open).** Choose "Grade the Trade", and wait for the grade. Run `bin/verify browser click --role button --name "Grade the Trade"`, `bin/verify browser expect --selector 'role=status >> text=Grading the trade'`, and `bin/verify browser expect --role list --name "The Lean scale" --wait 120`. The Lean word shows on its scale.
- **Proof of the grade (Trades open).** Capture the grade. Run `bin/verify browser expect --selector '[data-stable-id^=blurb]'`, `bin/verify browser snapshot --aria --path <proof>/grade.aria.txt`, and `bin/verify browser screenshot --path <proof>/grade.png`. The snapshot holds `list "The Lean scale"` and the Case.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The Lock sits in the season table `[seasons.<season>]` of `client.toml`, and the build reads the Lock of the current season. With `--season-state two-seasons`, the current season has no Lock, so the analyzer page of `cpc` shows "Grade the Trade" with no `BUILD_NOW`.
- Trades are closed in `cpc`, so `map drive` reports each bullet with `(Trades open)` as `skipped:`. Launch with `--season-state two-seasons`, or a playoff state such as `playoff-15`, to drive them. The launch log then says `build cpc: Trades open`.
- The press of "Find a Trade" calls Claude, so the recipe stops at the button.
- The grade calls Claude and TypeSafe through the local API. With no key in the shell of the launch, the group "The grade failed" shows "The API did not answer. Try again." with the button "Try Again".
- The menu of `cpc` has no row for the analyzer while Trades are closed, so the route is the entry point of the closed page.
- The browser keeps the passphrase in its local storage, so a reload or a later visit shows no dialog "League Passphrase". A new `bin/verify` session has a fresh browser, so it asks again.
- The page stops its wait for a grade after 60 s with "The grade took too long.", so a longer `--wait` cannot help.
- The pickers load the teams from the API after the passphrase. During the load, the status says "Loading the teams…" and each team button is disabled. A click has a limit of 3 s, so wait for the enabled button "Pick Your Team" first.
