# Season wrapped

Status: in-progress
Outcome: After the final, each manager can play a story deck of their own 2026 season, and anyone can play a deck of the whole league, so that each manager can relive the ups, the downs, the close calls, and the mistakes of the season.

## What changes

Wrapped is a deck of cards that plays over the site, like the stories of a social app. One deck covers the league. One deck covers each manager. Bars at the top show each card and its time. A card moves on by itself after its time. A tap on the right half goes to the next card, a tap on the left half goes back, and a press pauses. A swipe down, the close button, or Esc closes the deck.

The build reads the whole season live from the Sleeper API: the league, the draft with each price or pick, each transaction with its bid, each matchup with its bench points, both brackets, and the Sleeper projection of each player for each week. It keeps no copy of the raw data. The saved weekly files of the pipeline stay as they are, and Wrapped does not read them.

Each card has one theme. Each card shows one set of data in one visual form. The forms are: a big number, a ranked list, a game row with two teams and a score, a player tile with a headshot, a chart of the weekly scores, and a bracket path.

The league deck has 13 cards, about 105 seconds:

| Card | Theme | Data | Form |
| --- | --- | --- | --- |
| L1 | The season in numbers | Games, total points, moves, and dollars bid | Big numbers |
| L2 | The champion | The team, the final score, and each playoff game | Bracket path |
| L3 | Points | The most and the least points for, and the most points against | Ranked list |
| L4 | Bad breaks | The team with the most bad breaks, and the worst bad break of the season | Game row |
| L5 | The upset of the year | The favorite, the gap of projected points, the final score, and the player of the underdog who beat his average the most | Game row and player tile |
| L6 | The closest game and the biggest blowout | Both games with their margins | Two game rows |
| L7 | The busiest managers | The most moves, the most trades, and the biggest bid with its player | Ranked list |
| L8 | The waiver wire | The three best pickups by starter points after the add, and the three worst by dollars per starter point. The best and the worst of all get the large tile | Player tiles |
| L9 | The draft | Three steals and three busts, by the price or the pick against the points rank at the position. Each shows his fate: stayed, traded, or dropped | Player tiles |
| L10 | Surprises and letdowns | The players most above and most below the sum of their weekly projections | Ranked list |
| L11 | Trades | The trade of the year, and the most lopsided trade by starter points after it | Two columns |
| L12 | The bottom | Last place, the toilet bowl, and the two fees in cpc | Bracket path |
| L13 | The awards | One title for each manager, and a button to the deck of Your team | List |

Each manager deck has 14 cards, about 112 seconds:

| Card | Theme | Data | Form |
| --- | --- | --- | --- |
| M1 | Your season | The record, the final place, and the rank of points for | Big numbers |
| M2 | Highs and lows | The best week and the worst week, with each score of the season | Chart of the weekly scores |
| M3 | Best performance | The best week of one player for your team: his points, the week, and the result of that game | Player tile |
| M4 | Close calls | Narrow wins, narrow losses, blowout wins, and blowout losses | Big numbers |
| M5 | Luck | The record against all teams each week, the rank of points against, and the record with the best and the worst schedule of another team | Big numbers |
| M6 | Bad breaks | Each loss by 2 points or less, each collapse, each loss with a score above the median, and each early exit with its knock-on | Game rows |
| M7 | The swing game | The loss whose flip moves the final seed the most, and the seed it gives | Game row |
| M8 | What could have been | The record with the best lineup each week, the points on the bench, and the bench player who would have won a loss | Big number and player tile |
| M9 | Your draft | The three best and the three worst picks. A best pick ranks by his starter points for your team. Each pick shows his fate: stayed, traded, or dropped | Player tiles |
| M10 | Your moves | Adds, bids won and lost, and the average winning bid. Your three best pickups and your three worst, with the best and the worst of all on the large tile. The drop that scored the most after it left | Big numbers and player tiles |
| M11 | Your trades | The starter points of each side after each trade, and the trade that hurt the most | Two columns |
| M12 | Ride or die | The player on the roster the most weeks, and the player with the most starter points | Two player tiles |
| M13 | Your playoffs | Each playoff game and the final place | Bracket path |
| M14 | Your title | One line that sums up the season | Big text |

Each card has a show rule. A card shows only when its story fits that manager. Otherwise it drops out of that deck. Examples:

- Your trades needs at least one trade.
- The swing game needs a flip that moves the team into or out of the playoffs, or into or out of a bye. A champion with no such loss gets no swing game card.
- Bad breaks needs at least one bad break.
- What could have been needs at least one loss that the best lineup wins.

Each bad-breaks card shows a key: each kind of bad break, its count, and a plain label. The big number counts losses, and one loss can be more than one kind.

The voice and the style of the text are new, written from scratch. Wrapped takes no prompt, no notes, and no voice of the midseason report. Each card text is short and reads like a person wrote it. The one rule that stays is the fact check: each number and each name of a text must be in the facts. The roast is about football calls only.

The design of the cards and the voice of the text are open until the prototype round. The prototype round runs before the go. It uses the real 2025 facts of cpc, and its results go into "Proven before this plan".

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The live season fetch and the league facts | none | Brian reads the ADR before the merge: it sets the live fetch rule for Wrapped |
| PR-2 | The facts of each manager | PR-1 | none: no page shows the facts |
| PR-3 | The text of each deck and the publish command | PR-2 | none: no page shows the decks yet |
| PR-4 | The story player | PR-3 | Brian reads it before the merge: it adds a new interaction |
| PR-5 | The Wrapped home replaces the home page after the season | PR-4 | Brian reads it before the merge: it replaces the home page and the menu |

After the publish, the season is over, and most of the site has no more use. So the Wrapped home replaces the home page and the front door until the first week of the next season. The menu keeps only Home, the weekly reports, and Managers. The labels are plain: "Your 2026 Fantasy Season Wrapped", and the league name, such as "2026 Cornerstone League Wrapped". Brian set this on 2026-12-17.

The five PRs are one stack. Each PR uses the code of the PR before it.

The release:

1. The publish is one time, after the final of week 17. Brian decided this on 2026-12-17.
2. Sleeper scores week 17 on about Monday 2027-01-04. `make -C apps/pipeline wrapped-publish CLIENT=<slug> SEASON=2026` then builds and publishes each client. The weekly build does not start it.
3. The build refuses a season that Sleeper has not finished. So no test waits for 2027-01-04: each test runs on the finished 2025 season of cpc.

Choices that Brian can reverse at the go:

1. A narrow win or loss is a margin of less than 10 points. A blowout is a margin of 20 points or more. Brian set both on 2026-12-17.
2. A bad break is one of these losses: a loss by 2 points or less, a collapse, a loss as the favorite, or a loss with a score above the median of the week.
3. An early exit is a starter with a projection of 10 points or more who played less than 25% of the offensive snaps of his NFL team and scored less than 5 points. The knock-on is a starter of the same NFL team in the same week who scored less than half of his projection. An early exit is a bad break in any game, a win or a loss. The card shows the points lost against the projections.
4. A trade that hurt is a trade where the other side got more starter points after it, through week 17. The card shows the starter points of each side. Defenses count as players in each card.
5. A collapse is a loss after a win chance of 90% or more at any kickoff of the matchup. A big lead alone is not a collapse when the other team still has strong players to play. At each kickoff, the win chance takes the lead, the projections of the players of each team left to play, and the spread of the season between a projection and a score. Sleeper keeps no win chance of a past game, so the build makes this estimate. The card shows the peak win chance, its kickoff, the lead, and the players left to play.
6. The favorite of a game has the larger sum of the Sleeper projections of its starters.
7. A card shows for 8 seconds. Brian set it on 2026-12-17.
8. Each deck is public to anyone with the link, like the manager pages. No deck is private.
9. The voice is the narrator of a sports film.
10. The writer is Claude through the API key when the env has one. With no key, the writer is `claude -p` on the subscription of Brian, at no API cost. Brian agreed on 2026-12-17.

Not in this plan:

- A share image of a card. A screenshot works.
- A deck of a past season other than 2025 for the tests.
- A private deck behind the passphrase.

## Proven before this plan

Each run was on 2026-12-17. No run called a Claude model, and no run changed a file under `clients/`. The scripts sit in the session scratchpad and are throwaway.

1. Sleeper gives the whole season live. Run: one fetch of the league, the draft, the transactions of weeks 1 to 17, the matchups of weeks 1 to 17, and both brackets took 1.3 s for cpc 2026 and 1.1 s for norcal 2026.
2. The draft holds the price in cpc and the pick in norcal. Run: cpc is an auction of 168 picks, with $58 on the first pick. norcal is a snake draft of 180 picks with no price.
3. Each bid is in the data, also of a lost claim. Run: cpc 2026 has 192 won and 231 failed waiver claims, with 423 bids. norcal 2026 has 79 won and 91 failed, with 170 bids.
4. Each matchup holds the points of the bench. Run: `players_points` holds each player of the roster, more than the starters.
5. The 2025 season of cpc is finished and is the test season. Run: the 2026 league names it as `previous_league_id` 1221493709036584960. Its status is `complete`, and weeks 1 to 17 have scores. In the final, Tet2 Holiday of jkwak03 beat Pukachu of tjhong0104, 143.92 to 80.04.
6. Sleeper gives the projections of a past week. Run: the projections of 2026 week 3 and 2025 week 12 each gave 3117 rows with `pts_half_ppr`, in 0.5 s each.
7. The upset finder gives real stories. Run: in weeks 1 to 14 of cpc 2025, 33 games went to the team with the smaller projection. The largest gap is week 9: bjpicard96 beat dkim475, 101.5 to 101.4.
8. The midseason rules take any end week. Run: a read of `packages/midseason/python/src/midseason/`. Each rule loops to its `through` week. Draft value, waivers, trades, luck, records, and the best lineup of `lineups.py` are reusable.
9. Each page of the site is public. Run: a read of `wrangler.jsonc`. The site is a static export, and the passphrase guards only the API.
10. A collapse can be found, and the win chance holds up. Run: the kickoff time of each 2025 game came from the public nflverse schedule `games.csv`, because the Sleeper schedule gives only the date. Each starter had a kickoff time. The spread of a score around its projection fit 2.04 times the square root of the projection. Over each kickoff of each 2025 game, a team with a win chance of 90% to 100% won 155 of 160 times. A team at 80% to 90% won 51 of 62 times, and at 0% to 10% won 5 of 160 times. 3 of the 84 losses of weeks 1 to 14 came after a win chance of 90% or more. In week 4, dkim475 led tjhong0104 by 44.0 at the 4:25 pm kickoff, at 95.8%, and lost 101.86 to 119.52. Four games ended by 2 points or less.
11. `claude -p` runs on the subscription with no key. Run: a read of ADR 0046 and `scripts/upkeep.mjs`. The daily upkeep job runs `claude -p` with no `ANTHROPIC_API_KEY`, at no API cost.
12. An early exit can be found. Run: the Sleeper stats of each week hold `off_snp` and `tm_off_snp`. In weeks 1 to 14 of cpc 2026, 14 starters with a projection of 10 or more played less than 25% of the snaps and scored less than 5. In week 8, Lamar Jackson of bkwon played 2% of the snaps and scored 0.0 against 20.5. Zay Flowers of the same NFL team and the same roster scored 0.0 against 15.6.
13. A trade that hurt can be found. Run: in week 6 of cpc 2026, bkwon got Lamar Jackson, and bjpicard96 got Patrick Mahomes and Brian Robinson Jr. Lamar Jackson started one time for bkwon, in week 8, for 0.0 points, before a trade away in week 11. Patrick Mahomes scored 148.06 starter points for bjpicard96 in weeks 6 to 14.
14. The prototype round, with the real facts of cpc 2025. Run: a throwaway deck of the league and 3 managers, in 3 styles and 3 voices, checked at the 4 sizes in WebKit on 312 cards with no overlap. Brian picked the style "Front Page" on 2026-12-17: one full field of brand red, paper, or ink per card, a large title, and a wipe between cards. Brian liked the card Ride or die. Brian picked the voice of the narrator. A swing game card for the champion read badly, so each card got a show rule, and Best performance became a card of its own. The bad-breaks number needed a key of its kinds. The prototype sits in the session scratchpad and is throwaway.
15. The midseason fact sheet of cpc week 8 is 283,964 bytes, and of norcal 213,207 bytes. Run: `wc -c` on `midseason-facts.json`.

## PR-1: The live season fetch and the league facts

- [ ] Depends on: none
- [ ] Files: a new package `packages/wrapped/python/` with `season.py` (the fetch) and `league_facts.py`; `packages/league/python/src/league/provider/sleeper.py`; the root `pyproject.toml`; `apps/pipeline/src/cornerstone/cli.py`, `pipeline.py`, and `Makefile`; new tests and a saved Sleeper sample of cpc 2025 in `packages/wrapped/python/tests/fixtures/`; `GLOSSARY.md`; a new ADR in `docs/adr/`.
- [ ] Change: `season.py` reads one season from Sleeper: the league, the users, the rosters, the draft and its picks, the transactions and matchups of each week, both brackets, and the projections of each week. A season with no league id in `client.toml` follows `previous_league_id` back from the newest season. `league_facts.py` gives the facts of the 12 league cards. It reuses the midseason rules for draft value, waivers, trades, luck, and records. Playoff games come from `league/bracket.py`. The command `cornerstone wrapped-facts --client <slug> --season <year>` writes `clients/<slug>/build/<year>/wrapped-facts.json` and prints one line per card. The ADR records that Wrapped reads the season live at build time and keeps no raw copy. The glossary gets the terms Wrapped, Deck, and Card.
- [ ] Result: one command gives each league fact of a finished season from live Sleeper data.
- [ ] Unit: Tests read the saved Sleeper sample, not the network. They check each card fact, the back step of `previous_league_id`, a team with a bye in the playoffs, and a snake draft with no price.
- [ ] Live:

AT-1: The league facts of cpc 2025 come from live Sleeper data
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025`. Save the printed lines and `clients/cpc/build/2025/wrapped-facts.json`. Do not commit the output.
Then: the champion is Tet2 Holiday, which beat Pukachu 143.92 to 80.04. The most points for are 1622.80 by tjhong0104. The most points against are 1526.04 by markim93. The most moves are 60 by bjpicard96. The biggest bid is $61 by dkim475 in week 8. The biggest upset is week 9, where bjpicard96 beat dkim475 101.5 to 101.4.

AT-2: The league facts of norcal 2026 read a snake draft
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=norcal SEASON=2026`. Do not commit the output.
Then: the command ends with exit 0. The draft card names a round and a pick for each steal and each bust, and no dollar amount. The trade card counts 4 trades.

- [ ] Perf: The metric is the wall time of `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025`. The probe is `/usr/bin/time`. The baseline is the raw fetch of the plan probe: 1.3 s for the league data and 0.5 s per week of projections. A wall time over 60 s fails.

## PR-2: The facts of each manager

- [ ] Depends on: PR-1
- [ ] Files: `packages/wrapped/python/src/wrapped/manager_facts.py` and its tests; `packages/wrapped/python/src/wrapped/kickoff.py` for the nflverse schedule; `packages/wrapped/python/src/wrapped/season.py`; `apps/pipeline/src/cornerstone/pipeline.py`.
- [ ] Change: `manager_facts.py` gives the facts of the 14 cards of each roster. The best performance is the most starter points of one player in one week for that roster. Close calls use a margin under 10 points and a margin of 20 points or more. The bad breaks follow the rule of "What changes". The early exit reads `off_snp` and `tm_off_snp` of the Sleeper stats of each week. A trade that hurt adds the starter points of each side after the trade. The collapse reads the kickoff time of each game from the nflverse schedule `games.csv`, live at build time. It fits the spread of a score around its projection from the season, then gives the win chance of each team at each kickoff. The swing game is the regular-season loss whose flip moves the final seed the most. What could have been uses `best_score` of `lineups.py` for each week. The ride or die counts the weeks a player is in the roster of the matchups. The drop that scored most after it left counts the points of that player for each team after the drop. `wrapped-facts.json` gets one entry per roster.
- [ ] Result: the same command gives the facts of each manager next to the league facts.
- [ ] Unit: Tests read the saved Sleeper sample. They check the margins at 9.99, 10, 19.99, and 20 points, a win chance at exactly 90%, a lead with no player left to play, a big lead against strong players left to play, an early exit at exactly 25% of the snaps, a knock-on of a player on another roster, a trade of three teams, a team with no regular-season loss, a flip that moves no seed, and a player who was dropped and added again.
- [ ] Live:

AT-3: The facts of dkim475 in cpc 2025
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025`. Read the entry of the roster of dkim475 in `clients/cpc/build/2025/wrapped-facts.json`. Do not commit the output.
Then: the record is 6-8, with 1521.52 points for and 1486.50 points against. The close calls are 1 narrow win, 3 narrow losses, 4 blowout wins, and 3 blowout losses. The bad breaks hold the loss of week 9 to bjpicard96 by 0.14 points. They hold the collapse of week 4: a lead of 44.0 over tjhong0104 at the 4:25 pm kickoff, a win chance of 95.8%, and a loss of 101.86 to 119.52. The upset list has the loss of week 9 to bjpicard96 as a favorite. The swing game, the record with the best lineup, and the ride or die each have a value.

AT-4: Each manager of norcal 2026 has the cards that always show
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=norcal SEASON=2026`. Count the card facts of each roster. Do not commit the output.
Then: the output lists 12 rosters. Each roster has facts for M1 to M5, M9, M10, M12, M13, and M14.

- [ ] Perf: n/a: the facts are sums in memory over the data that PR-1 fetches.

## PR-3: The text of each deck and the publish command

- [ ] Depends on: PR-2
- [ ] Files: `packages/wrapped/python/src/wrapped/prose.py`, `published.py`, `prompts/notes.md`, and `prompts/voice.md`; `packages/facts/python/src/facts/`, only for a shared writer part; `apps/pipeline/src/cornerstone/cli.py`, `pipeline.py`, `publish.py`, and `Makefile`; the tests of each.
- [ ] Change: The command `cornerstone wrapped --client <slug> --season <year>` builds the facts, then writes each card with `write_and_verify`. Each card has a title of 6 words or fewer and a text of 30 words or fewer. The voice is the narrator of a sports film: short beats, each moment played straight. Each line must tell the reader something, and no line shrugs a moment off. Brian picked this voice on 2026-12-17. The writer is the API key when the env has one, else `claude -p` on the subscription. A card whose writer fails twice takes its template text, and `wrapped-review.md` names each template card. The build prints the size in characters of each prompt and the cost of the meter. The command refuses a season that Sleeper has not marked `complete`, and names the last scored week. It writes `clients/<slug>/build/<year>/wrapped.json` and `wrapped-review.md`. `wrapped-publish` copies `wrapped.json` to `published/<year>/`, then commits and pushes. The copy says "manager", never "rival", and never names an internal name or Brian. The ban on the name Brian covers the commissioner only, so a player such as Brian Robinson Jr. keeps his name.
- [ ] Result: one command makes both decks of a finished season, and one command publishes them.
- [ ] Unit: Tests use the writer test seam of `apps/pipeline/tests/fakes.py`. They check the word limits, that each number and name of a text is in the facts, the choice of the writer with and without a key, the template text after two failed writes, the refusal of an unfinished season, and the schema of `wrapped.json`.
- [ ] Live:

AT-5: The decks of cpc 2025 build with no model key
Flow: none: the test runs a pipeline command and reads its output.
When: run `env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped CLIENT=cpc SEASON=2025`. Save `wrapped.json` and `wrapped-review.md`. Do not commit the output.
Then: `wrapped.json` has 1 league deck of 13 cards and 12 manager decks. The review names the writer `claude -p` and lists 0 template cards. No title has more than 6 words, and no text has more than 30 words.

AT-6: The build refuses the unfinished 2026 season
Flow: none: the test runs a pipeline command and reads its output.
When: run `env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped CLIENT=cpc SEASON=2026`.
Then: the command ends with a non-zero exit code. The message says that the season is not finished and names week 14 as the last scored week. No `wrapped.json` is written for 2026.

- [ ] Perf: The metric is the size of the largest prompt of a deck, in characters. The probe is the line that the build prints. The baseline is the midseason fact sheet of cpc week 8, 283,964 bytes. A prompt over 120,000 characters fails.

## PR-4: The story player

- [ ] Depends on: PR-3
- [ ] Files: a new site part `packages/wrapped/site/` with the player, its cards, and the zod schema; `apps/site/src/app/front-page.tsx` and `apps/site/src/lib/data/`, for the data; `apps/site/scripts/client-build.mjs`; `clients/cpc/client.toml` and `clients/norcal/client.toml`; `verify-map/pick.json` and the feature file of Front door; the 2025 cpc `wrapped.json` of AT-5 in the season state `playoff-17` of `bin/verify`; tests beside each file.
- [ ] Change: The player follows the design that Brian picks in the prototype round. Every part of the player uses ui-sdk through its wrapper (ADR 0037). A part that ui-sdk lacks is built from `@ui-sdk/core`. The player is a full-screen layer on the ui-sdk dialog. The address `/?wrapped=league` opens the league deck, and `/?wrapped=<roster_id>` opens the deck of that roster. The player follows the rules of "What changes". On a tablet and a desktop the deck is a 9:16 card in the middle of a dim backdrop. Each card type has its own layout and its own entry motion. With reduced motion, a card fades and nothing moves. A team avatar is a circle with nothing behind it, never a square. The player loads only when a deck opens. The package imports only the design and the league packages. The builder uses the skills of the design bar: `transitions-dev`, `transitions-polish`, `apple-design`, `animate`, `emil-design-eng`, `make-interfaces-feel-better`, `critique`, and `polish`.
- [ ] Result: a reader with the link plays a deck to its end, or moves through it by tap, key, or swipe.
- [ ] Unit: Tests check the time of a card, the next and the back tap, the pause on a press, the close by Esc, the last card, reduced motion, and an unknown roster id.
- [ ] Live:

AT-7: The league deck of cpc 2025 plays on a phone
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/?wrapped=league` at the size phone. Wait for two cards to end, then tap the right half once.
Then: the top shows one bar per card, and the first three bars are full. The fourth card shows. The champion card earlier showed Tet2 Holiday and the score 143.92 to 80.04.

AT-8: The deck of dkim475 moves back, pauses, and closes on a desktop
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/?wrapped=<roster_id of dkim475>` at the size desktop. Press the right arrow key twice, then the left arrow key once. Hold the pointer down on the card for 8 seconds. Press Esc.
Then: after the keys the second card shows. During the hold the bar of the card does not move. After Esc the deck is gone and the home page shows.

AT-9: The deck fits a tablet
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/?wrapped=league` at the size tablet. Step through each card with a tap on the right half.
Then: on each card no text box overlaps another, and no text leaves the card.

- [ ] Perf: The metric is the gzip size of the JavaScript that `/` loads before a deck opens. The probe is the network log of `bin/verify` at the size phone. The baseline is the same size on main, measured first. A growth over 5 KB fails.

## PR-5: The Wrapped home replaces the home page after the season

- [ ] Depends on: PR-4
- [ ] Files: `apps/site/src/app/page.tsx`, `front-page.tsx`, and a new Wrapped home beside them; `apps/site/src/app/site-pages.ts`; `apps/site/scripts/client-build.mjs`, for the menu and the routes; `apps/site/src/app/_routes/managers/manager-page.tsx`; `packages/wrapped/site/`; tests beside each file.
- [ ] Change: When the current season has `wrapped.json`, `/` is the Wrapped home, and the front door and its ask box do not show. The Wrapped home has two large buttons: "Your <season> Fantasy Season Wrapped" and "<season> <league name> Wrapped", such as "2026 Cornerstone League Wrapped". The league name comes from the client brand, with no space at either end. The button of Your team opens the deck of Your team. With no Your team, the team picker opens first. The menu keeps Home, the weekly reports, and Managers. It drops the front door, the Trade Analyzer, Power Rankings, and The Race. Each manager page gets the button "Your <season> Fantasy Season Wrapped" for that manager. The last card of the league deck offers the deck of Your team. The Wrapped home stays until the first week of the next season publishes. Then the current season changes (ADR 0045), and `/` is the front door again. A season with no `wrapped.json` keeps the home and the menu of today.
- [ ] Result: after the publish, the site opens on the Wrapped home, and each manager is one tap from their own deck.
- [ ] Unit: Tests check the home with and without `wrapped.json`, the team picker with no Your team, the menu of each state, the button of the manager page, and the return of the front door when a week of the next season publishes.
- [ ] Live:

AT-10: The Wrapped home opens the deck of Your team
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/` at the size phone. Tap "Your 2025 Fantasy Season Wrapped". Pick the team of dkim475 in the team picker.
Then: the page shows "Your 2025 Fantasy Season Wrapped" and "2025 Cornerstone League Wrapped", and no ask box. After the pick, the first card names the team of dkim475 and the record 6-8.

AT-11: A manager page opens the deck of its manager
Flow: Managers
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open the manager page of jkwak03 at the size tablet-wide. Tap "Your 2025 Fantasy Season Wrapped".
Then: the deck opens, and its playoffs card shows the title win, 143.92 to 80.04.

AT-12: The menu of the Wrapped home holds only what still has a use
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/` at the size desktop. Open the menu.
Then: the menu lists Home, the weekly reports, and Managers. It has no Trade Analyzer, no Power Rankings, and no The Race.

AT-13: A season with no Wrapped keeps the front door
Flow: Front door
When: run `bin/verify launch --client cpc`. Open `/` at the size phone.
Then: the front door shows its ask box, and the page has no Wrapped button.

- [ ] Perf: The metric and the probe are those of PR-4. The baseline is the size of PR-4. A growth over 3 KB fails.

## What stays unproven

1. Whether the voice reads well to the league. AT-5 gives real text through `claude -p`, and Brian reads it before PR-3 merges. No test can judge the voice.
2. The real 2026 decks. Week 17 ends about 2027-01-04, and the test season is 2025. The weeks 15 to 17 of 2026 have no score yet.
3. The test season reads 2025 player teams of today, so no test checks a team name of a player.
4. The feel of the motion on a real iPhone. `bin/verify` drives WebKit at the phone size, but Brian checks the first real deck on his phone.

## Comments
