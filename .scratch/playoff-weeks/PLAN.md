# Playoff weeks

Status: in-progress
Outcome: In weeks 15 to 17 the weekly report is a playoff edition with both brackets, a recap of each real game, the two fees, the champion, and the final places, so that each manager can follow the playoffs to the end of the season and no page says something wrong.

## What changes

A playoff week stays a weekly report at `/<season>/week-NN/`. It is another **edition**: an ordered list of sections. The regular edition keeps the page of today.

| Order | Weeks 15 and 16 | Week 17 |
| --- | --- | --- |
| 1 | Winners bracket: the tree, then this week's games as cards with the recap in place | Champion: the team, the final score, and the road to the title |
| 2 | Toilet bowl: the same shape | Winners bracket |
| 3 | Game Changer | Toilet bowl |
| 4 | Awards | Game Changer |
| 5 | Position leaders | Awards |
| 6 | Next week | Position leaders |
| 7 | | Final places, 1 to 12, with the two fees |

The playoff edition has no Matchup of the Week, no four numbers, no median game, no Standings, no Trades, and no rankings text.

The rules of the brackets:

1. The winners bracket sends the higher score on. The toilet bowl sends the lower score on, toward last place.
2. In cpc, the two teams of the toilet bowl final pay. Last place pays $50, and 11th place pays $25. So the two low scores of the week 16 toilet bowl round already owe at least $25. norcal has no fees, so no norcal page, fact, or answer names a fee.
3. A team with no game in a week is in no award, no Game Changer, and no position leader list. A bye shows as "Bye", with no score and no recap.
4. Records, power rankings, and playoff odds stop at week 14.

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | One list of sections per edition | none | none: no visible change |
| PR-2 | The real games of both brackets, and the freeze at week 14 | PR-1 | none: no published week changes |
| PR-3 | The pipeline writes the playoff edition | PR-2 | none: no page shows it yet |
| PR-4 | The playoff report on the site | PR-3 | Brian reads it before the merge: it adds the bracket, the champion, and the final places |
| PR-5 | The front door and its API in the playoffs | PR-3 | none: the same cards with the right facts |
| PR-6 | Managers and Power Rankings show the end of the regular season | PR-3 | none: labels and removed odds |

PR-1 to PR-4 are one stack. PR-5 and PR-6 stack on PR-3. All six must be on `main` before the weekly build of Tuesday 2026-12-22 at 08:00. If they are not, the build refuses week 15 as it does today, and the site stays on week 14.

The PR of the branch `bug-playoff-next-opponent` merges first. It adds the reader of the losers bracket, and PR-2 uses that reader.

Choices that Brian can reverse at the go:

1. Only cpc has the fees, $50 and $25, and the toilet bowl decides last place. Brian confirmed both points on 2026-12-15. The amounts sit in the `client.toml` of cpc, so a change is one line. A client without the two keys has no fees.
2. When Sleeper has set the result of a bracket game, its result wins over the scores, and the build logs the difference.
3. A tie in the winners bracket goes to the higher seed. That is the rule of Sleeper. Sleeper states no rule for a tie in the toilet bowl, so the report says that the result waits for Sleeper.
4. Week 17 does not show prizes, because Brian gave no amounts.

Not in this plan:

- The season recap. Brian makes it a feature of its own.
- Title odds. The Race stays hidden.
- The exit of the weekly job after week 17. From Tuesday 2027-01-12 the job fails each week with one notification. This goes to `4ag:fix`.

## Proven before this plan

Each run was on 2026-12-15. No run called a Claude model, and no run changed a file under `clients/`.

1. In the Sleeper losers bracket the lower score goes on. Run: the finished bracket of cpc 2025. Sleeper marks the lower score as `w` in all 7 games. Both leagues have `playoff_type` 0, the setting of that rule.
2. Scores alone give the right brackets. Run: the derivation on 36 finished leagues with 12 teams and 6 playoff teams. It matches Sleeper in 34. In one other league Sleeper has another winner by 0.4 points. The other is a consolation league.
3. cpc 2026 makes new pairs after round 1, and norcal 2026 does not. In the winners bracket, the top seed left meets the lowest seed left. In the toilet bowl, seed 12 meets the best seed left. Run: all 7 leagues of the 36 with that setting match in both brackets.
4. The final places match. Run: the spike on cpc 2025 gave the same places 1 to 12 as both Sleeper brackets.
5. The Sleeper pairs of a live playoff week are wrong. Run: `/matchups/15` on 2026-12-15 was wrong for 12 of 12 cpc teams and 8 of 12 norcal teams. In the finished leagues the pairs are right, so Sleeper changes them later.
6. With the guard removed and no other change, the build gives wrong output. Run: cpc 2025 week 15 first stopped with `KeyError: 2` in `leaders.py`. After that fix it added playoff games to the records and picked a toilet bowl game as the Matchup of the Week.
7. A team with no game stops the front door file. Run: `topics.json` was not written, so no team had a league answer.
8. The site build needs `pick` and `table` in the newest `page.json`. Run: three builds without one of those keys each failed with a `ZodError`.
9. The finished 2025 season of cpc is enough data for a rehearsal of weeks 15 to 17. Its player teams and injuries are of today, so no test checks them.
10. The layout is the bracket tree with the cards of this week under it. Run: a prototype of three layouts in 144 states, at 4 sizes, with no overlap and no sideways scroll. Brian agreed on 2026-12-15.
11. The week 14 page of cpc downloads 26.3 KB of HTML, and the page of norcal 25.0 KB. Run: `curl --compressed` on the live pages.

## PR-1: One list of sections per edition

- [ ] Depends on: none
- [ ] Files: `apps/site/src/app/_routes/week/page.tsx`; a new sections file beside it; `packages/week/site/schema/week.ts`; `packages/week/python/src/week/sheet/assemble.py`, `base.py`, and `page.py`; `packages/league/python/src/league/models.py`; `GLOSSARY.md`; a new ADR in `docs/adr/`.
- [ ] Change: A section is one entry with its id, its rail label, its show rule, and its component. An edition is an ordered list of sections. The page and the chapter rail read the same list. In the pipeline, an edition names the chapters that get facts and text. `page.json` gets the key `edition`, and a file without the key is `regular`. Only the regular edition exists in this PR. The order stays in code, not in `client.toml` or `page.json`. The ADR records the edition rule. The glossary gets the term Edition.
- [ ] Result: Each published week looks the same as before. A change of one list moves a section on the page and in the rail at the same time.
- [ ] Unit: A site test moves one section in a test list and sees the same order in the page and in the rail. A pipeline test shows that the regular edition gives the chapters of today, in their order.
- [ ] Live:

AT-1: The published weeks of both clients keep their page
Flow: none: the test compares the built HTML of two checkouts.
When: build the site of cpc and of norcal in a detached checkout of main and in the PR, and compare the visible text, the region names, and the rail links of each `/2026/week-NN/` page. Record what main gives in evidence/AT-1/main/.
Then: the output lists weeks 06 to 14 of cpc and each published week of norcal, with 0 differences per page.

AT-2: The chapter rail of cpc week 14 jumps to a section
Flow: Week report
When: run `bin/verify launch --client cpc`. Open `/2026/week-14/` at the size desktop, and click the rail link "Standings".
Then: the rail lists the sections in the order of the page, from "Matchup of the Week" to "Next week". After the click, the heading "Standings" is in view.

- [ ] Perf: n/a: the same parts render in the same order.

## PR-2: The real games of both brackets, and the freeze at week 14

- [ ] Depends on: PR-1
- [ ] Files: a new `packages/league/python/src/league/bracket.py`; `provider/raw.py`, `provider/sleeper.py`, `parse.py`, and `standings_table.py` of the league package; `facts_league.py`, `sheet/base.py`, and `sheet/leaders.py` of the week package; `apps/pipeline/src/cornerstone/pipeline.py`; new fixtures in `apps/pipeline/tests/fixtures/playoffs-2025/`; `GLOSSARY.md`.
- [ ] Change: The fetch saves the losers bracket. `bracket.py` takes the seeds, the scores, and both Sleeper brackets. It gives each round with its byes, its games, the team that goes on, and the final places. It handles the fixed bracket and the new pairs after a round. A playoff week takes its games from the brackets, never from the Sleeper `matchup_id`. Records, ranks, and season history for records stop at the last regular week of the league settings. A playoff week writes no `rankings.json`, no `managers.json`, and no `sim.json`. A team with no game gets no season low, and its streak does not cross a bye. The guard of the build stays. The glossary gets Winners bracket, Toilet bowl, Place game, and Final places.
- [ ] Result: The pipeline knows each real playoff game of both leagues. No playoff score can change a regular season record.
- [ ] Unit: Tests on the saved raw weeks 15 to 17 of cpc 2025, trimmed to the players of the rosters. Tests on the brackets and the scores of the 7 evidence leagues with new pairs, with ids only and no names. Tests for a tie in each bracket, and for a Sleeper result that differs from the scores.
- [ ] Live:

AT-3: The final places of cpc 2025 match Sleeper
Flow: none: the test prints the output of the league package.
When: run the new places command or test printer of `bracket.py` on the fixture `playoffs-2025`, from scores only, with each Sleeper result removed. Print the places from the Sleeper results beside it.
Then: both columns read, from 1 to 12: Tet2 Holiday, Pukachu, To Infinity and Bijan, Mr. Steinfeld & Sons, TOP HEAVY, Lil Fridge, Woody's World, Super Lamario Bros, Worst Chase Scenario, Lieutenant Dan's Legs, Hooked on BoNix, toot toot.

AT-4: The week 15 games of both 2026 leagues come from the brackets
Flow: none: the test prints the output of the pipeline on live Sleeper data.
When: print the week 15 games and byes of cpc and of norcal by roster id, from the live brackets. Make no write under clients/.
Then: cpc has the games 1 v 8, 2 v 5, 6 v 10, and 7 v 12, with byes for 3, 9, 4, and 11. norcal has the games 6 v 10, 3 v 8, 7 v 11, and 2 v 5, with byes for 1, 9, 4, and 12.

AT-5: Playoff weeks leave the records and the season files alone
Flow: none: the test runs the pipeline on the fixture.
When: build the facts of weeks 14, 15, 16, and 17 of the fixture `playoffs-2025` in a temp root. Print the sum of all wins per week, and the SHA-1 of `rankings.json` and `managers.json` after week 14 and after week 17.
Then: the sum of wins is 84 for each week. Both SHA-1 values are the same after week 14 and after week 17.

- [ ] Perf: n/a: one more small request per weekly fetch.

## PR-3: The pipeline writes the playoff edition

- [ ] Depends on: PR-2
- [ ] Files: `sheet/base.py`, `sheet/assemble.py`, `sheet/next_week.py`, `sheet/awards.py`, a new `sheet/bracket.py`, `page.py`, and `values.py` of the week package; `packages/week/site/schema/week.ts` and each reader of `pick` and `table`; `apps/pipeline/src/cornerstone/topics.py` and `topic_blocks.py`; the writer prompts in `packages/facts/` and `packages/week/`; the `client.toml` of cpc; `apps/site/scripts/verify/season-state.mjs` and `commands.mjs`; the golden files.
- [ ] Change: The build takes weeks up to the last season week. The playoff edition has facts and text for each bracket game, the byes, the next round, the fees, the champion, and the final places. The facts say "goes on toward last place" for the low score of a toilet bowl game, and never call it a win. `page.json` gets `bracket`, `places`, `champion`, and `fees`. `pick` is null in a playoff week, and `table` keeps the week 14 standings. The summary names the round, such as "Week 15 · Playoffs, round 1". `[values.week]` gets the optional keys `last_place_fee` and `second_last_place_fee`, and only cpc sets them. Without them, `fees` is absent and no fact or text names a fee. The writer prompt gets the rules of a toilet bowl recap: a roast, with last place as the stake. `topics.json` works for a team with no game. The CLI verify gets the season states `playoff-15`, `playoff-16`, and `playoff-17`: a temp root of cpc 2025 with the published files of the fixture up to that week.
- [ ] Result: One command builds each playoff week of the 2025 fixture. The site builds with a playoff week as its newest week.
- [ ] Unit: Golden files for weeks 15, 16, and 17 of the fixture, with the fallback text. A test for each fee fact. A test that a client with no fee keys gets the three weeks with no fee in any fact. A test that no fact of a playoff week names a median, playoff odds, or a Matchup of the Week. A test that `topics.json` holds all 12 teams in each of the three weeks.
- [ ] Live:

AT-6: The week 15 page file of cpc 2025 holds both brackets
Flow: none: the test prints the page file that the pipeline writes.
When: build week 15 of the fixture `playoffs-2025` in a temp root, and print the edition, the round 1 games with their scores, the byes, and the team that goes on.
Then: the edition is "playoff". Winners bracket: Mr. Steinfeld & Sons 98.12 beat TOP HEAVY 69.26, and Tet2 Holiday 115.8 beat Lil Fridge 80.8. Toilet bowl: Lieutenant Dan's Legs goes on with 137.92 against 158.9, and Worst Chase Scenario goes on with 101.4 against 142.8. The byes are Pukachu, To Infinity and Bijan, toot toot, and Hooked on BoNix.

AT-7: The fees are set after week 16 and final after week 17
Flow: none: the test prints facts that the pipeline writes.
When: build weeks 16 and 17 of the fixture, and print each fact that names a fee.
Then: the week 16 facts say that toot toot and Hooked on BoNix each owe at least $25. The week 17 facts say that toot toot is last and pays $50, and that Hooked on BoNix is 11th and pays $25.

AT-8: A team with no game takes no award
Flow: none: the test prints the awards that the pipeline writes.
When: build week 15 of the fixture, and print the team of each award, of the Game Changer, and of each position leader.
Then: the list does not hold Pukachu, To Infinity and Bijan, toot toot, or Hooked on BoNix.

AT-9: The site builds with a playoff week as the newest week
Flow: Week report
When: run `bin/verify launch --client cpc --season-state playoff-15`. Open `/` at the size phone, and open the menu.
Then: the launch ends with a line that starts with "ok:". The menu holds a link that names Week 15.

- [ ] Perf: Metric: the wall time of the facts build of fixture week 15. Probe: the time of the facts command on the fixture. Baseline: the same command on fixture week 14, in the same run. It fails above 2 times the baseline.

## PR-4: The playoff report on the site

- [ ] Depends on: PR-3
- [ ] Files: new sections in `packages/week/site/chapters/` and parts in `packages/week/site/parts/`; the sections file of PR-1; `apps/site/src/lib/data/week-data.ts`; the week list and the season page; `apps/site/e2e/`; `verify-map/features/week-report.md` and the recipes that name the newest week.
- [ ] Change: The bracket section shows the tree, then the cards of this week, each with its recap in place. One component draws both brackets. On a phone the tree flows down. From the tablet size it flows from left to right. Each toilet bowl row says "Safe" or "One step closer to last". In week 17 the page opens with the champion and ends with the final places and the fees. A long team name wraps or clamps in the tree, and its card shows the full name. The page links of the season list name the round. The recipes of the verify map name no newest week, so a publish of week 15 does not break them. The design uses the tokens of the design package and the wrapped ui-sdk parts (ADR 0037).
- [ ] Result: A reader sees who is alive, who is out, who owes a fee, and who plays next, from the top of the page.
- [ ] Unit: Component tests for each round state, a bye, a game with no set team, a tie that waits for Sleeper, and the fee rows. A component test that a client with no fees shows the toilet bowl and the final places with no fee text. A run of `pnpm check:floor` on each of the three playoff states, in CI with the other season states. An overlap check at 390x660, 810x980, 1080x740, and 1280x800.
- [ ] Live:

AT-10: Week 15 opens with the winners bracket on a phone
Flow: Week report
When: run `bin/verify launch --client cpc --season-state playoff-15`. Open `/2025/week-15/` at the size phone, take a full screenshot, and open the recap of the game of Tet2 Holiday.
Then: the first section is "Winners bracket" and the second is "Toilet bowl". The card shows 115.80 and 80.80, and its recap opens in place. Pukachu and To Infinity and Bijan show "Bye". The page has no Matchup of the Week, no median, and no Standings.

AT-11: The toilet bowl shows who is safe
Flow: Week report
When: on the state playoff-15, open `/2025/week-15/` at the size desktop, and scroll to "Toilet bowl".
Then: Woody's World with 158.90 and Super Lamario Bros with 142.80 read as safe. Lieutenant Dan's Legs with 137.92 and Worst Chase Scenario with 101.40 read as one step closer to last. The text names the $50 and the $25 fee.

AT-12: Week 16 shows the final and the fees that are owed
Flow: Week report
When: run the state playoff-16. Open `/2025/week-16/` at the size tablet.
Then: the final of next week is Pukachu against Tet2 Holiday. The toilet bowl shows that toot toot and Hooked on BoNix owe at least $25.

AT-13: Week 17 opens with the champion and ends with the final places
Flow: Week report
When: run the state playoff-17. Open `/2025/week-17/` at the size phone, take a full screenshot, and scroll to "Final places".
Then: the page opens with Tet2 Holiday as the champion, with the final score 143.92 to 80.04 and three games in the road to the title. The final places list 12 teams. Hooked on BoNix is 11th with $25, and toot toot is 12th with $50. The page has no "Next week".

AT-14: The smoke recipe survives a new newest week
Flow: none: the test runs the recipe of the verify map on two instances.
When: run `bin/verify map drive "Week report"` on an instance of cpc, and then on an instance of the state playoff-15.
Then: both runs end with a line that starts with "ok:".

- [ ] Perf: Metric: the compressed HTML size of a week page. Probe: `gzip -9` of the built page of `/2025/week-16/`, the week with the most games. Baseline on `main`: 26.2 KB for cpc week 14. It fails above 35 KB.

## PR-5: The front door and its API in the playoffs

- [ ] Depends on: PR-3
- [ ] Files: `apps/pipeline/src/cornerstone/topics.py` and `topic_blocks.py`; `apps/site/src/lib/data/front-door-data.ts`; `apps/api/src/cornerstone_api/free_tools.py`, `start_sit_fact.py`, `ask_wording.py`, `free_wording.py`, and `live.py`; `verify-map/features/front-door.md`.
- [ ] Change: The answer "Playoffs" says where Your team is: its round, its next game, its bye, its final place, or its fee in a client with fees. The week recap compares only the teams that played, with no median. The next matchup says that a team has no game. The season schedule does not show once the regular season is over. A link to a section that the playoff edition does not have goes to the bracket. The standings tool of a free answer stops at week 14. The week results tool names the bracket and the team that goes on, with no median. The API history stops at the last regular week. The start or sit fact of a team with no game names no kickoff.
- [ ] Result: A manager gets a true answer about the playoffs for each of the 12 teams, in each playoff week.
- [ ] Unit: Tests of each league answer for a winner, a loser, a bye team, and a toilet bowl team. An API test with a saved week 15 shows a record of 14 weeks.
- [ ] Live:

AT-15: A bye team asks about the playoffs
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-15`. Open `/` at the size phone, choose the team Pukachu, and tap "Playoffs".
Then: the answer says that Pukachu has the 1 seed and plays Mr. Steinfeld & Sons in the semifinal of week 16. It shows no playoff odds.

AT-16: A toilet bowl team asks about the playoffs
Flow: Front door
When: run the state playoff-16. Open `/` at the size phone, choose the team toot toot, and tap "Playoffs".
Then: the answer says that toot toot plays Hooked on BoNix in the last place game of week 17, and that it owes at least $25.

AT-17: The schedule strip is gone after the regular season
Flow: none: the test prints the front door file that the pipeline writes.
When: rebuild the front door file of cpc 2026 week 14 in a temp root, and print each team that has a schedule block. Do not commit the output.
Then: no team has a schedule block.

AT-18: The standings tool stops at week 14
Flow: none: the test calls the tool with no model.
When: run the API test printer of the standings tool on the fixture with weeks 1 to 17 saved, and print each record.
Then: each record of the 12 teams counts 14 games. Pukachu has 9-5.

- [ ] Perf: n/a: each answer reads the same files and makes no new request.

## PR-6: Managers and Power Rankings show the end of the regular season

- [ ] Depends on: PR-3
- [ ] Files: `packages/managers/site/page/manager-hero.tsx`, `managers-index.tsx`, and `index-list.tsx`; `packages/rankings/site/chapters/power-rankings.tsx`; their loaders in `apps/site/src/lib/data/`; `verify-map/features/managers.md` and `power-rankings.md`.
- [ ] Change: When the newest week is a playoff week, the manager page shows the final seed in place of the playoff odds and the bye odds. The managers index shows the chips All, In, and Out, with no Bubble and no percent. Power Rankings opens on week 14 with the label "Final" and a line that says the ranking ends with the regular season. The odds do not show for that week. Before the first playoff week, each page stays as it is.
- [ ] Result: No page shows odds for a race that is over. The records, the grades, and the ranks stay at week 14.
- [ ] Unit: Component tests of each part with a regular newest week and with a playoff newest week.
- [ ] Live:

AT-19: A manager page shows the final seed
Flow: Managers
When: run `bin/verify launch --client cpc --season-state playoff-15`. Open `/2025/managers/` at the size phone, and open the manager of Pukachu.
Then: the index has the chips All, In, and Out only. The manager page shows the seed 1 and the record 9-5, with no percent of playoff odds.

AT-20: Power Rankings is final
Flow: Power rankings
When: on the state playoff-15, open `/rankings/` at the size desktop.
Then: the page opens on week 14, shows the label "Final", and shows no playoff odds for week 14.

AT-21: Both pages stay the same while week 14 is the newest week
Flow: none: the test compares the built HTML of two checkouts.
When: build the site of cpc in a detached checkout of main and in the PR. Compare the visible text of `/rankings/`, `/2026/managers/`, and each manager page. Record what main gives in evidence/AT-21/main/.
Then: the output shows 0 differences.

- [ ] Perf: n/a: each page shows the same data or less.

## What stays unproven

1. The real text of a toilet bowl recap. Each test uses the fallback text, because a verification run uses no model key. The first real text comes with the build of Tuesday 2026-12-22. Read the toilet bowl recaps of both leagues before you share that week. `cornerstone rewrite` writes one section again.
2. The new pairs of cpc on live data. The rule comes from other finished leagues. The week 15 build shows the first real pairs, and Sleeper sets the same pairs after round 1.
3. The moment when Sleeper sets the results of a round. The build does not need them, because it reads the scores.
4. A tie in the toilet bowl. No finished league of the 36 had one.
5. The week 15 build of norcal as a whole. No finished norcal season exists, so the rehearsal uses cpc only.

## Comments
