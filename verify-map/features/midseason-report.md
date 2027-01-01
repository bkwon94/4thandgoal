# Midseason report

The midseason report is one long page per season in three acts: How We Got Here, The Moves, and What Comes Next. Its navigation "Chapters" jumps to each act, and its season sim replays the rest of the season. The smoke run drives this recipe as `Midseason report`.

## Sub-features

- `midseason-open` shows the eyebrow of the report and the Title Race.
- `midseason-acts` jumps to an act from the navigation "Chapters".
- `midseason-top10` switches the board "Position Top 10" to another position with its tab.
- `midseason-show-all` opens the rest of a long list with its button, such as "Show all 11".
- `midseason-sim` replays the rest of the season with the button "Sim the season", and ends on the champion of the run.

## How to get to it (user POV)

- Open the route `/<season>/midseason/`.
- Choose the tile `Midseason Report` of the season page `/<season>/`.
- Ask the front door "where is the midseason report", then choose the link `Open the Midseason Report` of the answer.
- While the page of The Race is off, ask the front door "how do i use the sim", then choose the link `Open the Playoff Sim` of the answer. It opens the report at its sim. Each answer of this kind needs the model keys.
- Ask the front door for all its pages, then choose the tile that starts with `Midseason Report` or `Playoff Sim`. The button that starts with `All pages` in the answer about another page opens a list with the same links. The answer about a page that the site does not have shows that list with no button.

## Driving it with verify

Preconditions:

- An instance of `cpc` is live, and `bin/verify doctor` passes each check.
- No browser session is open.

- **Open the report.** Open the report of the current season on a phone. Run `bin/verify browser open /<season>/midseason/ --size phone`, `bin/verify browser expect --text "<season> Midseason Report //"`, and `bin/verify browser expect --role heading --name "The Title Race"`. The eyebrow with the season and the week of the report, and the Title Race show.
- **Proof of the top.** Capture the top of the report. Run `bin/verify browser snapshot --aria --path <proof>/report.aria.txt` and `bin/verify browser screenshot --path <proof>/report.png`. The snapshot holds the three acts.
- **Jump to an act.** Choose the link "What Comes Next" of the navigation "Chapters". Run `bin/verify browser click --role link --name "What Comes Next"` and `bin/verify browser expect --role heading --name "The Look Ahead"`. The page moves to the third act.
- **Switch the position board.** Scroll to "Position Top 10", and choose the tab "QB". Run `bin/verify browser scroll --role heading --name "Position Top 10"`, `bin/verify browser expect --selector 'role=tablist[name="Position"] >> role=tab[name="RB"][selected]'`, `bin/verify browser click --role tab --name "QB"`, and `bin/verify browser expect --role list --name "QB top 10"`. The board of the quarterbacks replaces the running backs.
- **Open a long list.** Choose the first button "Show all <n>". Run `bin/verify browser scroll --selector 'role=button[name=/^Show all \d+$/] >> nth=0'`, `bin/verify browser click --selector 'role=button[name=/^Show all \d+$/] >> nth=0'`, and `bin/verify browser expect --role button --name "Show top 5"`. The list shows each row, and its button reads "Show top 5".
- **Sim the season.** Scroll to the sim, and choose "Sim the season". Run `bin/verify browser scroll --role heading --name "Sim the Rest of the Season"`, `bin/verify browser click --role button --name "Sim the season"`, and `bin/verify browser expect --selector 'role=region[name="The replay"] >> role=status >> text=/final/' --wait 30`. The replay starts with a status that names the first week after the report and ends with "final".
- **Wait for the end.** Wait until the replay names its champion. Run `bin/verify browser expect --selector 'role=region[name="The replay"] >> role=status >> text=/wins the title in this run/' --wait 60`. The status says that a team wins the title in this run, and the card "Champion of This Run" shows.
- **Proof of the sim.** Capture the replay. Run `bin/verify browser screenshot --path <proof>/sim.png` and `bin/verify browser snapshot --aria --path <proof>/sim.aria.txt`. The snapshot holds `region "The replay"` with its status.
- **Close.** End the session. Run `bin/verify browser close`. The instance stays live.

## Gotchas

- The menu has no row for the report. The route, the tile of the season page, and an answer of the front door reach it.
- The old URL `/midseason/<season>/` answers 301 on the Worker only. The site server of `bin/verify launch` reads no `_redirects`, so it answers 404 there.
- The report of the current season stays on the week of the midseason in the data of `cpc`. A later week does not change it, so the recipe names no week of the report.
- A season with no report gives the 404 page, such as the next season of the state `two-seasons`.
- The status of the replay is empty before the first sim. Each sim draws again, so the champion of the status can differ.
- The link "See the sim" at the top jumps to the sim. The button "Skip to the end" shows during a replay and goes to the champion.
- The replay runs about 21 s. A red PLAYOFFS band crosses the standings in the middle of it. Wait for the end before a proof, so the page is at rest.
- The count of each button "Show all <n>" comes from the data, so its handle is a selector on the start of its name.
- The page is long. Scroll to a heading before a shot of a lower part.
