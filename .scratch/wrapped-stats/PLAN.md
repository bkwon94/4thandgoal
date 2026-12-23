# Wrapped stats

Status: in-progress
Outcome: Season Wrapped tells each manager three more stories from real 2025 cpc data, the luck rank, the median game, and the draft grade, so that each manager sees how luck, the median game, and the draft shaped the season.

## What changes

Wrapped gets three stories. Brian approved each product call on 2026-12-22. One PR builds them.

**1. The luck rank.** Each team gets a luck rank from 1 to 12. The luckiest team is 1st. The rank reads the regular season only. It has 4 factors, and each factor ranks the 12 teams from 1, the luckiest:

1. Points against: the sum of the scores of the head-to-head opponents. Fewer is luckier.
2. Opponent points against projection: for each week, the score of the opponent minus the sum of the Sleeper projections of its starters. The factor is the sum of the weeks. Lower is luckier.
3. Own starts under projection: the count of starts where the starter scored under his projection. One start is one starter in one week. Fewer is luckier.
4. Schedule luck: the head-to-head wins minus the All-play wins, as GLOSSARY.md defines both. Higher is luckier. The math uses exact fractions.

Two teams with the same value share the better factor rank. The luck score is the mean of the 4 factor ranks. The luck rank orders the teams by the luck score, the lowest first. A tie goes to the team with fewer points against, then to the lower roster id.

- M5 shows "Your luck rank" as its hero, such as "12th of 12". Its 3 rows are the first 3 factors. The fourth factor goes to the text, in the words "Wins if you played everyone". The best and the worst schedule of another team stay in the facts for the text, and leave the rows.
- A new league card, L14, shows 4 rows: the 2 luckiest teams and the 2 unluckiest teams, each with its luck rank.
- The titles "The luckiest team" and "The unluckiest team" of L13 and M14 use the same rank. The luck stat of a title is the luck score. The rank in the label is the luck rank, so "The 2nd luckiest team" is the team with luck rank 2, and "The unluckiest team" is the team with luck rank 12. M14 of a luck title shows the luck rank, with one bar per team for the luck score.

**2. The median card.** A new manager card, M15, shows only in a season with the median game. The League settings say which: \`median_game\` is on when Sleeper gives \`league_average_match\` 1. Its hero is the median record: the wins against the losses in the median games of the regular season. Its rows are:

1. The seed with the median game against the seed without it. The seed without it is the place in the standings order of the head-to-head games alone.
2. Lucky wins: the weeks with a head-to-head win and a score under the median.
3. Unlucky losses: the weeks with a head-to-head loss and a score over the median.

The text names the week where the median game helped or hurt the most. That week is the lucky win or the unlucky loss with the largest gap between the score and the median. In an unlucky loss the median game helped: it gave a win in a lost week. In a lucky win the median game hurt: it took a win from a won week. A team with no such week gets a text with no week.

In a season with the median game, M1 keeps the record as its hero, and one line gives the head-to-head record and the median record. In a season with no median game, M1 stays as it is, and M15 drops out of each deck.

**3. The draft grade.** M9 becomes "Your draft". Each pick gets a pick surplus: the starter points of the player for the team that drafted him, weeks 1 to the last week, minus the points that his price usually buys in this league. The points that a price buys come from a fit on the league draft: one least-squares line per position of the starter points on the price, over each pick of that position. A snake draft has no price, so its fit uses the pick number. A position with one pick or one price takes the mean of its picks. The draft surplus of a manager is the sum of the pick surpluses. The draft rank orders the 12 managers by the draft surplus, the highest first. The draft grade is A for ranks 1 and 2, B for 3 to 5, C for 6 to 8, D for 9 and 10, and F for 11 and 12.

- The hero of M9 is the grade and the rank, such as "F, 11th of 12". Its 4 rows are the 2 picks with the highest pick surplus and the 2 picks with the lowest. Each row has the headshot, the price or the round and pick, and the starter points.
- L9 keeps its hero, the steal against the bust. One line under the hero names the best draft and the worst draft of the league, each with its team and its grade.

**The card map.** The families, the grounds, one hero per card, at most 4 rows in a list, and the neighbor rule of \`.handoff/season-wrapped/card-map.md\` still hold. That file is local and not in git, so the map of the 29 cards is here. A card in bold is new or changed.

The league deck has 14 cards:

| Place | Card | Family | Ground | The one hero |
| --- | --- | --- | --- | --- |
| 1 | L1 A season in full | Number | Brand | the total points |
| 2 | L2 Champion | Path | Dark | the champion name |
| 3 | L3 Where the points went | List | Accent | 3 rows |
| 4 | L4 Bad breaks | Chart | Dark | the win-chance line |
| 5 | L5 Upset of the year | Versus | Brand | the two scores |
| 6 | L6 Closest and biggest | Number | Dark | the margin |
| 7 | L7 Busiest managers | List | Cool 1 | 3 rows |
| 8 | L8 Best waiver pickup | Player | Brand | the pickup |
| 9 | **L9 Draft steal and bust** | Versus | Dark | the steal against the bust, with one line for the best and the worst draft |
| 10 | L10 Above and below the line | Chart | Accent | the bars |
| 11 | L11 Trade of the year | Versus | Cool 2 | the two sides |
| 12 | L12 Race to the bottom | Path | Dark | the path down |
| 13 | **L14 The luck of the league** | List | Cool 1 | 4 rows: luck ranks 1, 2, 11, and 12 |
| 14 | L13 Titles | Number, then List | Brand | your title |

Each manager deck has at most 15 cards:

| Place | Card | Family | Ground | The one hero |
| --- | --- | --- | --- | --- |
| 1 | **M1 Your season** | Number | Brand | the record, with one line for the head-to-head record and the median record in a season with the median game |
| 2 | **M15 The median game** | Versus | Cool 1 | the median record, wins against losses |
| 3 | M2 Peak and floor | Chart | Dark | the score of each week |
| 4 | M3 Best game | Player | Accent | the points and the headshot |
| 5 | M4 Close games | Versus | Dark | close wins against close losses |
| 6 | M8 The lineup that never played | Number | Cool 2 | the record of the best lineup |
| 7 | **M5 Your luck** | List | Cool 1 | the luck rank, over 3 factor rows |
| 8 | M6 Bad break | Chart | Dark | the win-chance line |
| 9 | M7 The one that got away | Versus | Accent | the two scores |
| 10 | **M9 Your draft** | Number | Dark | the grade and the rank, over 4 pick rows |
| 11 | M10 Waiver wire | List | Accent | 3 rows |
| 12 | M11 Trades | Versus | Brand | what you gave against what you got |
| 13 | M12 Ride or die | Player | Dark | the weeks and the headshot |
| 14 | M13 Your bracket | Path | Cool 1 | the path |
| 15 | M14 Your title | Number | Cool 2 | the stat, with one bar per team |

Three things move in the manager deck. M15 comes second, after the record that it explains. M9 changes its family from Player to Number, because its hero is now a grade. M8 moves up, between M4 and M5, because M8 and M9 are both Number and can not be neighbors. The card ids stay as they are, so a card keeps its id when its place changes. The totals are: Path 3, Chart 4, Player 3, Number 7, Versus 7, List 5, and Dark 10, Brand 6, Accent 5, Cool 1 5, Cool 2 3.

**The design stop.** The builder builds the facts, the text, and the cards. Then the builder makes a preview of cpc and of norcal, sends Brian the links, and stops. The builder records no evidence, runs no smoke run, runs no Judge, and opens no PR before the go of Brian on the preview. This is the stop of PR-4 and PR-5 of \`.scratch/season-wrapped/PLAN.md\`.

**The text.** The text of the changed cards comes from one run of \`make -C apps/pipeline wrapped-cards CLIENT=cpc SEASON=2025 CARDS=<ids>\`. No full run of \`make wrapped\` is in this plan. Each run has no \`ANTHROPIC_API_KEY\`, so the writer is \`claude -p\`. The output of the run replaces \`packages/wrapped/site/fixtures/cpc-2025.json\` whole.

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The luck rank, the median card, and the draft grade | none | Brian reads it before the merge: it changes cards, adds two cards, and moves M8. The design stop comes before the evidence |

Choices that Brian can reverse at the go:

1. The rows of M5 are points against, opponent points against projection, and own starts under projection. Schedule luck goes to the text.
2. The third factor counts starts, not weeks. A count of weeks under projection gives only 5 different values for the 12 teams of cpc 2025.
3. A tie of the luck score goes to the team with fewer points against.
4. The draft fit is one line per position on the price. The starter points count only for the team that drafted the player, through week 17.
5. The pick rows of M9 do not skip the player of M12. Fix 5 of the old card map made M9 skip him, when the hero of M9 was one pick. The hero is now the grade.
6. M8 moves up between M4 and M5. The other choice keeps M8 in its place and keeps the Player family for M9.
7. L14 sits before L13, and M15 sits after M1.

Not in this plan:

- A full text run of a season.
- A deck of cpc 2026. The build refuses a season that Sleeper has not finished.
- A change of a bad break, a title other than the luck titles, or a card that this plan does not name.

## Proven before this plan

Each run was on 2026-12-22, in the worktree of this plan at commit 77361547a. The luck, median, and draft numbers of cpc 2025 come from throwaway scripts on the saved Sleeper sample \`packages/wrapped/python/tests/fixtures/cpc-2025.json\`. The numbers of cpc 2026 and norcal 2026 come from the same scripts on a live fetch. The scripts sit in the session scratchpad. No run called a Claude model. Each file that a run wrote under \`clients/\` is removed, and \`git status\` showed no change.

1. The test season cpc 2025 has no median game. Run: the league of 2025 has \`league_average_match\` 0, so \`median_game\` is off. The league of cpc 2026 has \`league_average_match\` 1 and the status \`post_season\`. The league of norcal 2026 has 0. The chain of cpc has no league of 2024. So no finished season has the median game, and no deck of the state \`playoff-17\` can show M15.
2. The luck rank of each team of cpc 2025, weeks 1 to 14. The 4 factor ranks are in the order: points against, opponent points against projection, own starts under projection, Schedule luck.

| Luck rank | Manager (team) | Luck score | Points against | Opponents against projection | Starts under projection | Head-to-head wins against All-play wins |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | bkwon (Super Lamario Bros) | 2.50 | 1370.46, rank 2 | -190.13, rank 1 | 72 of 126, rank 2 | 7 against 7.09, rank 5 |
| 2 | DumpsterFiresRUs (Lieutenant Dan's Legs) | 3.50 | 1407.62, rank 3 | -146.46, rank 3 | 72 of 126, rank 2 | 7 against 7.27, rank 6 |
| 3 | TeamJu (Lil Fridge) | 4.00 | 1352.24, rank 1 | -161.05, rank 2 | 85 of 126, rank 12 | 8 against 5.27, rank 1 |
| 4 | jkwak03 (Tet2 Holiday) | 4.00 | 1426.84, rank 4 | -145.83, rank 4 | 73 of 126, rank 5 | 8 against 7.36, rank 3 |
| 5 | steveekimm (TOP HEAVY) | 5.75 | 1471.90, rank 7 | -71.94, rank 8 | 74 of 126, rank 6 | 8 against 6.73, rank 2 |
| 6 | bjpicard96 (Hooked on BoNix) | 7.00 | 1476.38, rank 8 | -106.38, rank 5 | 83 of 126, rank 11 | 5 against 4.91, rank 4 |
| 7 | tjhong0104 (Pukachu) | 7.75 | 1462.12, rank 5 | -15.84, rank 12 | 76 of 126, rank 8 | 9 against 9.27, rank 6 |
| 8 | wsh5022 (To Infinity and Bijan) | 7.75 | 1525.04, rank 11 | -29.85, rank 11 | 71 of 126, rank 1 | 8 against 8.45, rank 8 |
| 9 | justinjjoo (Mr. Steinfeld & Sons) | 8.25 | 1471.10, rank 6 | -76.15, rank 7 | 79 of 126, rank 9 | 8 against 8.73, rank 11 |
| 10 | heyyitsjk (toot toot) | 8.25 | 1486.04, rank 9 | -90.56, rank 6 | 80 of 126, rank 10 | 5 against 5.45, rank 8 |
| 11 | markim93 (Worst Chase Scenario) | 8.50 | 1526.04, rank 12 | -48.31, rank 10 | 72 of 126, rank 2 | 5 against 5.55, rank 10 |
| 12 | dkim475 (Woody's World) | 9.25 | 1486.50, rank 10 | -57.46, rank 9 | 74 of 126, rank 6 | 6 against 7.91, rank 12 |

3. The luck score has ties, and the tie rule settles each one. Run: three pairs tie, at 4.00, 7.75, and 8.25. The fewer points against give ranks 3 and 4, 7 and 8, and 9 and 10. The opponents of each of the 12 teams scored under their projections in sum, from -15.84 to -190.13. With decimal division, the Schedule luck of two equal teams differed in the last digit, so the math needs exact fractions.
4. A count of weeks is too coarse for the third factor. Run: the weeks with a team score under the team projection are 7, 8, 9, 10, or 11 for the 12 teams, and five teams share 9.
5. The luck titles of cpc 2025 change for one team. Run: today TeamJu holds "The luckiest team", with 2.73 more wins than its scores earned. With the luck score as the luck stat, TeamJu gets "The fewest points against", and no team of cpc 2025 holds a luck title. The titles of the other 11 teams stay the same.
6. The median record of each team of cpc 2026, weeks 1 to 14. The regular season is over, so these weeks are final. The record of M1 today is the sum of both records.

| Manager (team) | Record | Head-to-head | Median record | Seed with | Seed without | Lucky wins | Unlucky losses | The week that helped or hurt most |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tjhong0104 (The Blue Tent) | 17-11 | 8-6 | 9-5 | 4 | 5 | 3 | 4 | week 10, hurt: 95.81 against a median of 117.22 |
| wsh5022 (Bengals Buddies) | 17-11 | 10-4 | 7-7 | 5 | 3 | 5 | 2 | week 12, hurt: 96.49 against 109.78 |
| TeamJu (Lil Fridge) | 21-7 | 11-3 | 10-4 | 1 | 1 | 1 | 0 | week 9, hurt: 95.09 against 97.86 |
| justinjjoo (NFC Least) | 7-21 | 4-10 | 3-11 | 11 | 11 | 2 | 1 | week 13, helped: 114.02 against 96.58 |
| DumpsterFiresRUs (Teez Nuts) | 16-12 | 7-7 | 9-5 | 6 | 6 | 1 | 3 | week 2, helped: 112.14 against 96.34 |
| bkwon (Bo Girds) | 13-15 | 5-9 | 8-6 | 8 | 8 | 0 | 3 | week 7, helped: 110.27 against 103.36 |
| bjpicard96 (Immaculate Concepcion) | 9-19 | 5-9 | 4-10 | 10 | 10 | 2 | 1 | week 9, hurt: 83.08 against 97.86 |
| jkwak03 | 18-10 | 9-5 | 9-5 | 3 | 4 | 1 | 1 | week 14, helped: 112.88 against 108.91 |
| dkim475 (Chili's Baby Back Gibbs) | 19-9 | 10-4 | 9-5 | 2 | 2 | 2 | 1 | week 14, hurt: 96.64 against 108.91 |
| steveekimm (Nico Collinsizer) | 10-18 | 5-9 | 5-9 | 9 | 9 | 1 | 1 | week 3, hurt: 92.26 against 107.14 |
| mkim120 (Unsolicited Dak Picks) | 6-22 | 3-11 | 3-11 | 12 | 12 | 0 | 0 | none |
| pdurkim (Omarion Himpton) | 15-13 | 7-7 | 8-6 | 7 | 7 | 0 | 1 | week 9, helped: 100.63 against 97.86 |

7. The median game moves 3 seeds of cpc 2026. Run: tjhong0104 is seed 4 with it and 5 without, wsh5022 is 5 and 3, and jkwak03 is 3 and 4. The other 9 seeds are the same. One team, mkim120, has no lucky win and no unlucky loss.
8. In cpc 2025 the seed with and the seed without the median game are the same for each of the 12 teams, because the season has no median game. The record of M1 is the head-to-head record, such as 6-8 for dkim475.
9. The draft fit is one line per position on the price. Run: four fits on the 168 picks of the cpc 2025 auction. One line for all picks explains 17.2% of the spread of the starter points. One line per position on the price explains 30.4%, on the square root of the price 30.6%, and on the log of the price 29.3%. The plain price is the simplest of the three near-equal fits. The lines are: DEF -20.70 + 53.261 per dollar (11 picks), QB 57.08 + 4.813 (19 picks), RB 18.92 + 2.554 (55 picks), TE 32.33 + 4.226 (18 picks), WR 40.42 + 0.800 (65 picks). The four fits agree on the draft ranks 1 to 5.
10. The draft rank and the draft grade of each team of cpc 2025, with starter points through week 17. Each of the 12 rosters has starters in weeks 15, 16, and 17.

| Draft rank | Grade | Manager (team) | Draft surplus | Best 2 picks: price, starter points | Worst 2 picks: price, starter points |
| --- | --- | --- | --- | --- | --- |
| 1 | A | wsh5022 (To Infinity and Bijan) | +527.03 | Patrick Mahomes $7, 282.12; Davante Adams $13, 164.20 | Matthew Golden $5, 0.00; Tyreek Hill $30, 33.30 |
| 2 | A | tjhong0104 (Pukachu) | +363.01 | Jaxon Smith-Njigba $20, 289.00; Jaylen Waddle $5, 162.12 | Jordan Love $1, 0.00; Brandon Aiyuk $1, 0.00 |
| 3 | B | jkwak03 (Tet2 Holiday) | +177.90 | Jonathan Taylor $46, 334.40; Tetairoa McMillan $21, 167.90 | De'Von Achane $44, 49.80; Jayden Reed $1, 0.00 |
| 4 | B | justinjjoo (Mr. Steinfeld & Sons) | +111.93 | Josh Allen $30, 374.62; Jakobi Meyers $5, 119.90 | Chase Brown $52, 72.40; Alvin Kamara $27, 34.30 |
| 5 | B | markim93 (Worst Chase Scenario) | +29.94 | Drake Maye $1, 316.48; Travis Kelce $3, 152.50 | Kyren Williams $39, 49.50; CeeDee Lamb $68, 30.20 |
| 6 | C | bkwon (Super Lamario Bros) | +7.31 | James Cook $33, 284.20; George Pickens $12, 110.20 | Kenneth Walker $35, 32.90; A.J. Brown $39, 28.10 |
| 7 | C | DumpsterFiresRUs (Lieutenant Dan's Legs) | -117.73 | Zay Flowers $10, 172.50; Cam Skattebo $1, 100.90 | T.J. Hockenson $13, 18.10; Justin Jefferson $74, 32.40 |
| 8 | C | TeamJu (Lil Fridge) | -128.59 | Stefon Diggs $1, 145.10; Jalen Hurts $30, 305.06 | Jahmyr Gibbs $67, 69.00; Justin Herbert $1, 0.00 |
| 9 | D | bjpicard96 (Hooked on BoNix) | -159.22 | Drake London $39, 152.10; Quinshon Judkins $2, 91.50 | Jayden Daniels $27, 97.34; Omarion Hampton $37, 45.10 |
| 10 | D | heyyitsjk (toot toot) | -236.93 | Jaylen Warren $2, 169.30; Khalil Shakir $1, 73.40 | Bucky Irving $50, 62.50; Colston Loveland $7, 2.20 |
| 11 | F | dkim475 (Woody's World) | -266.31 | Christian McCaffrey $64, 356.90; Rhamondre Stevenson $1, 79.30 | Joe Burrow $24, 15.86; Derrick Henry $63, 48.00 |
| 12 | F | steveekimm (TOP HEAVY) | -308.34 | Saquon Barkley $62, 213.80; Amon-Ra St. Brown $56, 121.70 | Lamar Jackson $35, 136.56; J.J. McCarthy $1, 0.00 |

11. The best pick of the cpc 2025 draft is Drake Maye of markim93, with a pick surplus of +254.6. The worst is Joe Burrow of dkim475, with -156.7.
12. The fit works on a snake draft. Run: the 180 picks of norcal 2026 through week 15, with the pick number in place of the price. The lines slope down, such as RB 203.44 - 1.278 per pick. The fit explains 41.6% of the spread, and the 12 managers get the draft ranks 1 to 12 with no tie. These numbers move until week 17 ends.
13. The player of M12 is often a best pick. Run: in 10 of the 12 teams of cpc 2025, the ride or die player is one of the 2 picks with the highest pick surplus, such as Christian McCaffrey for dkim475.
14. The neighbor rule holds for every deck with the new map. Run: a throwaway script holds the map above and the ground fallback of \`looksOf\` in \`packages/wrapped/site/player/deck-state.ts\`. It checked the full manager deck, and each of the 64 decks that drop a set of M3, M6, M7, M8, M11, and M15. It checked the full league deck, and each of the 32 decks that drop a set of L2, L4, L5, L11, and L12. These are all the cards that can drop out. No two neighbors share a family or a ground in any of the 98 decks. The 12 decks of cpc 2025 and the decks of norcal are among them.
15. M9 can not be Number in its old place. Run: with M9 as Number or List, no place of M9 and M15 alone passes the 64 decks. M8 before M9 breaks the full deck, and M9 after M10 puts M5 beside M10 when M6, M7, and M8 drop. With M8 moved, 1,560 maps pass. The map above is one of them.
16. The live facts of cpc 2025 still match the published decks. Run: the facts of a live fetch against the data of each card of \`packages/wrapped/site/fixtures/cpc-2025.json\`. 1 card of 174 differs: M10 of wsh5022. So \`wrapped-cards\` writes about 30 cards for this change: L9, L13, L14, M5 and M9 of 12 managers, M14 of TeamJu, and the drifted M10. Each card takes one call to write and one call to check, about 60 calls.
17. The commands of the tests run today. Run: \`make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025\` took 4.7 s, \`CLIENT=cpc SEASON=2026\` took 3.5 s, and \`CLIENT=norcal SEASON=2026\` took 3.4 s. Each ended with exit 0 and printed one line per manager, such as "dkim475 (Woody's World): 6-8, seed 9, place 7, The most bad breaks. Cards: M1 M2 M3 M4 M5 M6 M7 M8 M9 M10 M11 M12 M13 M14."
18. The route of a manager deck is on record, not run today. The record of AT-8 of season-wrapped, \`.scratch/season-wrapped/pr-4/evidence/AT-8/session.txt\`, shows that \`/?wrapped=9\` opens the deck of dkim475 in the state \`playoff-17\`, with a group named "Card 1 of 14".

## PR-1: The luck rank, the median card, and the draft grade

- [ ] Depends on: none
- [ ] Files: \`packages/wrapped/python/src/wrapped/manager_facts.py\`, \`league_facts.py\`, and \`prose.py\`, with a new module for the luck rank and a new module for the draft grade beside them; \`packages/wrapped/python/tests/\`; \`packages/wrapped/site/schema/wrapped.ts\`, \`cards/manager.tsx\`, \`cards/league.tsx\`, \`cards/card-view.tsx\`, \`cards/parts.tsx\`, \`player/deck-state.ts\`, \`player/deck.css\`, and the tests beside them; \`packages/wrapped/site/fixtures/cpc-2025.json\`; \`apps/site/e2e/wrapped-fit.spec.ts\`; \`verify-map/features/wrapped-facts.md\` and \`front-door.md\`, where a recipe names the cards; \`GLOSSARY.md\`.
- [ ] Change: The facts get the luck rank, the median record, and the draft grade, by the rules of "What changes". \`ManagerFacts\` gets the luck with its 4 factors and ranks, the median card, and the draft with the grade, the rank, the draft surplus, and the 2 best and the 2 worst picks. \`LeagueFacts\` gets the luck card and the best and the worst draft. The median card is None in a season with no median game. The luck stat of a title is the luck score, and its label takes the luck rank. The order of the cards follows the map of "What changes", in the facts and in \`LOOKS\` of \`deck-state.ts\`. The new ids are L14 and M15. \`manager_lines\` adds to each line the luck rank and the draft grade with its rank, and in a season with the median game the head-to-head record, the median record, and the seed without the median game. \`card_lines\` adds one line for L14 and names the best and the worst draft in the line of L9. \`prose.py\` gets the facts of L14 and M15 and the new facts of L9, M1, M5, M9, and M14. A luck fact never says "all-play". The site gets the cards L14 and M15, the new M5 and M9, the line of M1, and the line of L9, each with ui-sdk through its wrapper (ADR 0037). The copy says "manager", never "rival", and names no internal name. The builder uses the skills of the design bar: \`transitions-dev\`, \`transitions-polish\`, \`apple-design\`, \`animate\`, \`emil-design-eng\`, \`make-interfaces-feel-better\`, \`critique\`, and \`polish\`. The text comes from one run: copy \`packages/wrapped/site/fixtures/cpc-2025.json\` to \`clients/cpc/build/2025/wrapped.json\`, then run \`env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped-cards CLIENT=cpc SEASON=2025 CARDS=L9,M5,M9\`. Save its output for AT-5. Copy the new \`wrapped.json\` over the fixture, and remove the build files. Run it only when no \`make check-fast\` runs. When a card takes its template text, fix the writer or the check, then write only that card again. For M15, the builder shows Brian a throwaway preview from the real facts of cpc 2026 with the template text. No test reads that preview, and no commit holds it. Then comes the design stop: the builder sends the preview links of cpc and norcal and stops for the go of Brian. \`GLOSSARY.md\` gets three terms in the section Wrapped, and the term Card then says L1 to L14 and M1 to M15. **Luck rank**: "The place of a team in the luck of the regular season, from 1, the luckiest, to the count of teams. It orders the teams by the mean of four factor ranks: points against, opponent points against projection, own starts under projection, and Schedule luck. A tie goes to the team with fewer points against. _Avoid_: Luck (alone), all-play pace, luck score (that is the mean, not the place)". **Median record**: "The wins and the losses of a team in the median games of the regular season. Only a season with the median game has it. The head-to-head record and the median record sum to the record. _Avoid_: Median wins (alone), league average record". **Draft grade**: "The letter of the draft of a manager: A for draft ranks 1 and 2, B for 3 to 5, C for 6 to 8, D for 9 and 10, F for 11 and 12. The draft rank orders the managers by the draft surplus, the sum of the pick surpluses. A pick surplus is the starter points of a pick for the team that drafted him minus the points that his price usually buys, from one least-squares line per position on the league draft. _Avoid_: Draft value (that is the cost rank against the points rank of one player), draft score".
- [ ] Result: each manager deck tells the luck rank and the draft grade, a deck of a season with the median game tells the median record, and the league deck names the luckiest teams and the best draft.
- [ ] Unit: Python tests read the saved Sleeper sample of cpc 2025. They check each factor rank of item 2 of "Proven before this plan", a shared factor rank, the tie of the luck score at 4.00, the exact Schedule luck of two equal teams, and the label of a luck title at luck ranks 1, 2, 11, and 12. With the median game turned on in the settings of the sample, they check the median record, the seed with and without it, a lucky win, an unlucky loss, the week with the largest gap, and a team with no such week. With it off, they check that M15 is None and that M1 has no median record. They check the line of each position, a position with one price, a snake draft with the pick number, the pick surplus, the draft rank, and the grade at ranks 2, 3, 5, 6, 8, 9, 10, and 11. They check the facts of L9, L14, M1, M5, M9, M14, and M15 of the text, and the order of the cards. Site tests check that the schema takes L14 and M15, and that M15 renders from the real facts of one manager of cpc 2026. The test of the neighbor rule in \`card-view.test.tsx\` checks each deck of the fixture, each of the 64 manager decks, and each of the 32 league decks of item 14. The tests of one hero and of at most 4 rows cover the new cards. \`wrapped-fit.spec.ts\` covers the new cards at the 4 sizes.
- [ ] Live:

AT-1: The luck rank of each team of cpc 2025
Flow: none: the test runs a pipeline command and reads its output.
When: run \`make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025\`. Save the printed lines and \`clients/cpc/build/2025/wrapped-facts.json\`. Do not commit the output. Remove the file after the test.
Then: the luck ranks 1 to 12 go, in this order, to bkwon, DumpsterFiresRUs, TeamJu, jkwak03, steveekimm, bjpicard96, tjhong0104, wsh5022, justinjjoo, heyyitsjk, markim93, and dkim475. The luck of dkim475 has 1486.50 points against with factor rank 10, -57.46 opponent points against projection with factor rank 9, 74 starts under projection of 126 with factor rank 6, and 6 head-to-head wins against 7.91 All-play wins with factor rank 12. The luck card of the league names Super Lamario Bros 1st, Lieutenant Dan's Legs 2nd, Worst Chase Scenario 11th, and Woody's World 12th. The title of TeamJu is "The fewest points against", and no title holds the word "luckiest" or "unluckiest". No line of a manager holds M15.

AT-2: The draft grade of each team of cpc 2025
Flow: none: the test runs a pipeline command and reads its output.
When: run \`make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025\`. Save the printed lines and \`clients/cpc/build/2025/wrapped-facts.json\`. Do not commit the output. Remove the file after the test.
Then: the draft ranks 1 to 12 go, in this order, to wsh5022, tjhong0104, jkwak03, justinjjoo, markim93, bkwon, DumpsterFiresRUs, TeamJu, bjpicard96, heyyitsjk, dkim475, and steveekimm. The grades are A, A, B, B, B, C, C, C, D, D, F, and F. The draft of dkim475 has the draft surplus -266.31. Its 2 best picks are Christian McCaffrey, $64, 356.90 starter points, and Rhamondre Stevenson, $1, 79.30. Its 2 worst picks are Joe Burrow, $24, 15.86, and Derrick Henry, $63, 48.00. The line of L9 names To Infinity and Bijan as the best draft with grade A and a draft surplus of 527.03. It names TOP HEAVY as the worst draft with grade F and -308.34.

AT-3: The median record of each team of cpc 2026
Flow: none: the test runs a pipeline command and reads its output.
When: run \`make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2026\`. Save the printed lines and \`clients/cpc/build/2026/wrapped-facts.json\`. Do not commit the output. Remove the file after the test.
Then: the line of each of the 12 managers holds M15 right after M1. The line of wsh5022 gives the record 17-11, the head-to-head record 10-4, the median record 7-7, seed 5, and seed 3 without the median game. The median card of wsh5022 has 5 lucky wins and 2 unlucky losses. Its week is week 12, where the median game hurt: a score of 96.49 beat bjpicard96 and was under the median of 109.78. The seed without the median game is 5 for tjhong0104, who has seed 4, and 4 for jkwak03, who has seed 3. The other 9 managers have the same seed with and without it. The median card of mkim120 has the median record 3-11, 0 lucky wins, 0 unlucky losses, and no week.

AT-4: A deck of norcal has no median card, and its draft grade reads the pick
Flow: none: the test runs a pipeline command and reads its output.
When: run \`make -C apps/pipeline wrapped-facts CLIENT=norcal SEASON=2026\`. Save the printed lines and \`clients/norcal/build/2026/wrapped-facts.json\`. Do not commit the output. Remove the file after the test.
Then: the command ends with exit 0. No line of a manager holds M15, and no line gives a median record. Each line of the 12 managers holds M5 and M9, a luck rank, and a draft grade. The 12 luck ranks are 1 to 12, each one time, and so are the 12 draft ranks. Each pick of a draft card names a round and a pick, and no dollar amount.

AT-5: One text run writes only the changed cards, with no model key
Flow: none: the test runs a pipeline command and reads its output.
When: copy \`packages/wrapped/site/fixtures/cpc-2025.json\` of the commit before this PR to \`clients/cpc/build/2025/wrapped.json\`. Run \`env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped-cards CLIENT=cpc SEASON=2025 CARDS=L9,M5,M9\` one time, at the build of the cards. Save the printed lines, \`wrapped.json\`, and \`wrapped-review.md\`. The evidence is the output of that one run. Do not run it again for the evidence, and do not commit the build files.
Then: the review names the writer \`claude -p\`. The list of the cards written again holds L9, L13, and L14 of the league deck, and M5 and M9 of each of the 12 managers. The line "Template cards" says 0. The league deck of \`wrapped.json\` has 14 cards in the order L1 to L12, L14, L13. The deck of dkim475 has 14 cards in the order M1, M2, M3, M4, M8, M5, M6, M7, M9, M10, M11, M12, M13, M14. No title has more than 6 words, and no text has more than 30 words. The fixture \`packages/wrapped/site/fixtures/cpc-2025.json\` of the PR equals this \`wrapped.json\`.

AT-6: The luck card of dkim475 shows the luck rank on a phone
Flow: Front door
When: run \`bin/verify launch --client cpc --season-state playoff-17\`. Open \`/?wrapped=9\` at the size phone. Tap the right half 5 times.
Then: the card is "Card 6 of 14". Its one hero reads "12th" with the words "Your luck rank" and "of 12". It has 3 rows: 1,486.50 points against, -57.46 for the opponents against their projections, and 74 of 126 starts under projection. A card can word a minus value as "under". The card has no row with the schedule of another team. No text box overlaps another, and no text leaves the card.

AT-7: The draft card of dkim475 shows the grade and 4 picks on a tablet
Flow: Front door
When: run \`bin/verify launch --client cpc --season-state playoff-17\`. Open \`/?wrapped=9\` at the size tablet. Press the right arrow key 8 times.
Then: the card is "Card 9 of 14". Its one hero reads the grade "F" with "11th of 12". It has 4 rows, each with a headshot: Christian McCaffrey with $64 and 356.9 starter points, Rhamondre Stevenson with $1 and 79.3, Joe Burrow with $24 and 15.9, and Derrick Henry with $63 and 48.0. A card can show a point value with 1 or 2 decimals. The card before it, card 8, and the card after it, card 10, each have a different ground and a different layout from card 9.

AT-8: The league deck shows the luck card, the drafts, and the titles on a desktop
Flow: Front door
When: run \`bin/verify launch --client cpc --season-state playoff-17\`. Open \`/?wrapped=league\` at the size desktop. Press the right arrow key 8 times, then 4 times, then 1 time. Save the card after each group of presses.
Then: the top shows 14 bars. Card 9 of 14 shows the steal against the bust, and one line that names To Infinity and Bijan as the best draft with grade A and TOP HEAVY as the worst draft with grade F. Card 13 of 14 has 4 rows: Super Lamario Bros 1st, Lieutenant Dan's Legs 2nd, Worst Chase Scenario 11th, and Woody's World 12th. Card 14 of 14 shows the titles. Lil Fridge has the title "The fewest points against", and no title holds the word "luckiest" or "unluckiest".

AT-9: A deck of a season with no median game has no median card
Flow: Front door
When: run \`bin/verify launch --client cpc --season-state playoff-17\`. Open \`/?wrapped=9\` at the size tablet-wide. Step through each card with the right arrow key, and save each card.
Then: the deck has 14 cards. Card 1 shows the record 6-8 and no median record. Card 2 is the chart of the score of each week. No card shows a median record or the label of the median card. On each card no text box overlaps another, and no text leaves the card.

- [ ] Perf: The metric is the gzip size of the JavaScript that \`/\` loads before a deck opens. The probe is the network log of \`bin/verify\` at the size phone, in the state \`playoff-17\`. The baseline is the same size on main, measured first. A growth over 1 KB fails: the new cards load only when a deck opens.

## What stays unproven

1. The median card in a played deck. No finished season has the median game, so no test of the site plays M15 or the median line of M1. The first real play is the publish of cpc 2026, about 2027-01-04. Before it, the proof is AT-3 on the facts, a render test on the real facts of cpc 2026, and the throwaway preview at the design stop.
2. The text of M15 by the real writer. The run of this plan writes no M15, because cpc 2025 has none. The full run of the 2026 publish writes it first.
3. The numbers of AT-3 can move if Sleeper corrects a stat of weeks 1 to 14 of 2026. The numbers of AT-4 are not fixed, because norcal 2026 runs to week 17.
4. Whether the grades read as fair to the league. The fit explains 30.4% of the spread of the starter points, and a trade ends the count of a pick for the team that drafted him.
5. Whether one text run gives 0 template cards. A full run gave 0 about 1 time in 3. This run writes about 30 cards, and the builder writes a failed card again alone.
6. The look and the motion of the new cards. Brian judges them at the design stop, and no test can.
7. No run of today launched \`bin/verify\`. Item 18 of "Proven before this plan" reads a record of 2026-12-21.
8. The exact count of text calls. Item 16 gives about 60, from 1 drifted card today. A new drift of the live facts adds cards.

## Comments
