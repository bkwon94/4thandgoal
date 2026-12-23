# Wrapped league cards

Status: in-progress
Outcome: The league deck of Season Wrapped tells league stories, not the story of one team: L4 Bad breaks shows the count of bad breaks of each of the 12 teams with the leader lit, and L5 shows the team that won the most upsets against the team that lost the most upsets as the favorite, so that both cards read as league cards.

## What changes

Two cards of the league deck change. Brian approved the outcome on 2026-12-23. One PR builds them. L6 Closest and biggest stays as it is.

**1. L4 Bad breaks.** Today the card draws the win-chance line of the worst single bad break of one team. M6 of each manager deck draws the same chart. The new L4 shows one bar for each of the 12 teams. The height of a bar is the count of bad breaks of that team. The count is the count of the losses with a bad break, as GLOSSARY.md, "Bad break", says. It is the same count as M6 and as the title "The most bad breaks". The bars go from the highest count to the lowest, then by the lower roster id. The bar of the leader is lit.

- The hero is the count of the leader and its team name, such as "7" over "Woody's World".
- The visual is the 12 bars. It reuses `LeagueBars` of M14 in `packages/wrapped/site/cards/parts.tsx`, with the line of the league average.
- The leader is the team with the most bad breaks. A tie goes to the team with fewer losses, so a larger share of its losses were bad breaks. A second tie goes to the lower roster id.
- The text names the leader and gives one line on the worst bad break of the season. The worst bad break stays a fact: the loss with the most kinds, then the smallest margin, then the earliest week.

**2. L5 Upsets.** Today the card shows one game, the upset of the year, with two scores. The new L5 is a Versus card of two teams:

- The left side is the team with the most upset wins: the wins as the underdog.
- The right side is the team with the most upset losses: the losses as the favorite.
- Each side shows its team name and its count. The visual is one mark for each upset of that side, and the height of a mark is the projection gap of the game.
- A tie on either side goes to the team with the larger sum of the projection gaps of those games. A second tie goes to the lower roster id.
- When one team leads both sides, the right side takes the next team in the order of the right side. No league of the runs had such a team.
- The text gives the count of upsets of the season, such as 33 in cpc 2025, and the biggest upset. The biggest upset stays a fact: the upset with the largest projection gap, as today.

An upset follows GLOSSARY.md, "Favorite": a game of the regular season where the team with the smaller sum of the starter projections scores more. A game with equal projections has no favorite. The code counts the upsets this way today, in `upset` of `league_facts.py`.

**3. The text.** L4 and L5 join the cards with a text of 14 words or fewer: L9, L14, M5, M9, and M15 today. Each fact of L5 that the text can cite has an id that holds `.upset`, because rule 13 of `prompts/notes.md` allows the word "upset" only in a sentence that cites such a fact. The fact of the hero player of the biggest upset leaves the facts of L5. The 14 words have no room for it, and the card shows no player.

**4. L6 stays.** L6 still skips the game of the worst bad break and the game of the biggest upset, because the text of L4 and of L5 names them. So L6 of cpc 2025 stays the same.

**The card map.** Both cards keep their family and their ground, so the neighbor rule holds with no change of `LOOKS` in `packages/wrapped/site/player/deck-state.ts`. Only L4 and L5 change. The manager deck does not change. A card in bold is changed.

| Place | Card | Family | Ground | The one hero |
| --- | --- | --- | --- | --- |
| 1 | L1 A season in full | Number | Brand | the total points |
| 2 | L2 Champion | Path | Dark | the champion name |
| 3 | L3 Where the points went | List | Accent | 3 rows |
| 4 | **L4 Bad breaks** | Chart | Dark | the count of the leader, over one bar per team |
| 5 | **L5 Upsets** | Versus | Brand | the most upset wins against the most upset losses as the favorite |
| 6 | L6 Closest and biggest | Number | Dark | the margin |
| 7 | L7 Busiest managers | List | Cool 1 | 3 rows |
| 8 | L8 Best waiver pickup | Player | Brand | the pickup |
| 9 | L9 Draft steal and bust | Versus | Dark | the steal against the bust |
| 10 | L10 Above and below the line | Chart | Accent | the bars |
| 11 | L11 Trade of the year | Versus | Cool 2 | the two sides |
| 12 | L12 Race to the bottom | Path | Dark | the path down |
| 13 | L14 The luck of the league | List | Cool 1 | 4 rows |
| 14 | L13 Titles | Number, then List | Brand | your title |

**The design stop.** The builder builds the facts, the text, and the 2 cards. Then the builder makes a preview of cpc and of norcal, sends Brian the links, and stops. The builder records no evidence, runs no smoke run, runs no Judge, and opens no PR before the go of Brian on the preview. Brian found the first Wrapped cards "plain" and then "crowded". So each of the 2 cards holds the title, one hero, one visual, and at most 2 lines of text, with at least 24 px between two blocks. `apps/site/e2e/wrapped-fit.spec.ts` proves the gap in WebKit at the 4 sizes.

**The text run.** The text of L4 and L5 comes from one run of `env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped-cards CLIENT=cpc SEASON=2025 CARDS=L4,L5`. No full run of `make wrapped` is in this plan. Each run has no `ANTHROPIC_API_KEY`, so the writer is `claude -p`. The output of the run replaces `packages/wrapped/site/fixtures/cpc-2025.json` whole.

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | The bad breaks and the upsets as league cards | none | Brian reads it before the merge: it changes two cards of the league deck. The design stop comes before the evidence |

Choices that Brian can reverse at the go:

1. L4 counts the losses with a bad break, as M6 and the titles do. A win with an early exit stays out of the count. Such wins are 5 in cpc 2025.
2. A tie for the lead of L4 goes to the team with fewer losses, then to the lower roster id. The other choice lights each tied team.
3. The bars of L4 reuse `LeagueBars` of M14, with the line of the league average, 4.42 in cpc 2025.
4. A tie on a side of L5 goes to the larger sum of the projection gaps, then to the lower roster id.
5. When one team leads both sides of L5, the right side takes the next team.
6. The visual of L5 is one mark for each upset of a side, with the projection gap as its height.
7. The facts of L5 drop the hero player of the biggest upset.
8. L6 still skips the game of the worst bad break and of the biggest upset.
9. The label of L5 in `LABELS` of `card-view.tsx` changes from "Upset" to "Upsets".
10. In cpc 2025 Woody's World leads L4, holds the right side of L5, and lost the biggest upset. The tie rule of choice 4 puts it on the right side over Super Lamario Bros. The lower roster id would put Super Lamario Bros there.

Not in this plan:

- A change of M6, of a title, or of a card that this plan does not name.
- A full text run of a season.
- A deck of cpc 2026. The build refuses a season that Sleeper has not finished.

## Proven before this plan

Each run was on 2026-12-23, in the worktree of this plan at commit 22d04f611. The numbers of cpc 2025 come from throwaway scripts on the saved Sleeper sample `packages/wrapped/python/tests/fixtures/cpc-2025.json`, and a live fetch of cpc 2025 gave the same numbers. The numbers of cpc 2026 and norcal 2026 come from the same scripts on a live fetch. The scripts call `bad_breaks_by_team`, `losses`, `projection`, `bad_breaks`, and `upset` of the code on main. They sit in the session scratchpad. No run called a Claude model. Each file that a run wrote under `clients/` is removed, and `git status` showed no change.

1. The count of bad breaks of each team of cpc 2025, weeks 1 to 14, by kind. One loss can be more than one kind. The leader, Woody's World with 7, has no tie. The sum is 53, and the mean is 4.42.

| Manager (team) | Bad breaks | Losses | 2 points or less | Collapse | As the favorite | Above the median | Early exit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dkim475 (Woody's World) | 7 | 8 | 1 | 1 | 5 | 2 | 1 |
| justinjjoo (Mr. Steinfeld & Sons) | 6 | 6 | 0 | 0 | 3 | 4 | 1 |
| bkwon (Super Lamario Bros) | 6 | 7 | 0 | 1 | 5 | 1 | 1 |
| tjhong0104 (Pukachu) | 5 | 5 | 1 | 1 | 4 | 2 | 1 |
| heyyitsjk (toot toot) | 5 | 9 | 1 | 0 | 1 | 2 | 1 |
| markim93 (Worst Chase Scenario) | 5 | 9 | 0 | 0 | 2 | 4 | 1 |
| bjpicard96 (Hooked on BoNix) | 4 | 9 | 1 | 0 | 3 | 0 | 0 |
| jkwak03 (Tet2 Holiday) | 4 | 6 | 0 | 0 | 4 | 0 | 0 |
| wsh5022 (To Infinity and Bijan) | 3 | 6 | 0 | 0 | 2 | 0 | 1 |
| DumpsterFiresRUs (Lieutenant Dan's Legs) | 3 | 7 | 0 | 0 | 1 | 2 | 0 |
| TeamJu (Lil Fridge) | 3 | 6 | 0 | 0 | 3 | 0 | 0 |
| steveekimm (TOP HEAVY) | 2 | 6 | 0 | 0 | 0 | 1 | 1 |

2. How the code counts an upset today. `upset` reads each head-to-head game of the regular season. The favorite is the team with the larger sum of the Sleeper projections of its starters. An upset is a game where the underdog scores more. A game with equal projections is skipped. cpc 2025 has 33 upsets, the fact "upsets": 33. No game of the 3 leagues had equal projections or equal scores. For each of the 36 teams, the upset losses equal the count of the kind "Lost as the favorite" of its bad breaks.
3. The upsets of each team of cpc 2025. The left side has no tie: TOP HEAVY won 6. The right side ties at 5: Woody's World and Super Lamario Bros. The sum of the projection gaps is 65.05 for Woody's World and 46.95 for Super Lamario Bros, so the tie rule gives Woody's World. No team leads both sides.

| Manager (team) | Upset wins | Upset losses as the favorite |
| --- | --- | --- |
| steveekimm (TOP HEAVY) | 6 | 0 |
| bjpicard96 (Hooked on BoNix) | 5 | 3 |
| DumpsterFiresRUs (Lieutenant Dan's Legs) | 4 | 1 |
| heyyitsjk (toot toot) | 3 | 1 |
| markim93 (Worst Chase Scenario) | 3 | 2 |
| TeamJu (Lil Fridge) | 3 | 3 |
| justinjjoo (Mr. Steinfeld & Sons) | 2 | 3 |
| bkwon (Super Lamario Bros) | 2 | 5 |
| jkwak03 (Tet2 Holiday) | 2 | 4 |
| dkim475 (Woody's World) | 2 | 5 |
| wsh5022 (To Infinity and Bijan) | 1 | 2 |
| tjhong0104 (Pukachu) | 0 | 4 |

4. cpc 2026 has the median game, and its regular season of weeks 1 to 14 is over. 33 upsets. L4 ties at 7: Teez Nuts with 7 losses and Bo Girds with 9 losses. The tie rule gives Teez Nuts. The code of today gives Teez Nuts too, by the lower roster id 5. The left side of L5 is Bengals Buddies with 8, no tie. The right side ties at 6: Bo Girds with a gap sum of 88.98 and Teez Nuts with 48.98. The tie rule gives Bo Girds. So the two cards name two different teams. No team leads both sides.

| Manager (team) | Bad breaks | Losses | 2 points or less | Collapse | As the favorite | Above the median | Early exit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DumpsterFiresRUs (Teez Nuts) | 7 | 7 | 2 | 1 | 6 | 3 | 0 |
| bkwon (Bo Girds) | 7 | 9 | 0 | 2 | 6 | 3 | 1 |
| pdurkim (Omarion Himpton) | 6 | 7 | 1 | 0 | 5 | 1 | 1 |
| tjhong0104 (The Blue Tent) | 5 | 6 | 1 | 0 | 4 | 4 | 2 |
| justinjjoo (NFC Least) | 5 | 10 | 0 | 0 | 2 | 1 | 2 |
| bjpicard96 (Immaculate Concepcion) | 4 | 9 | 1 | 1 | 1 | 1 | 1 |
| dkim475 (Chili's Baby Back Gibbs) | 4 | 4 | 0 | 0 | 4 | 1 | 2 |
| mkim120 (Unsolicited Dak Picks) | 4 | 11 | 1 | 0 | 4 | 0 | 1 |
| jkwak03 (💿 🐑) | 3 | 5 | 0 | 0 | 1 | 1 | 2 |
| steveekimm (Nico Collinsizer) | 3 | 9 | 1 | 0 | 0 | 1 | 1 |
| wsh5022 (Bengals Buddies) | 2 | 4 | 0 | 0 | 0 | 2 | 1 |
| TeamJu (Lil Fridge) | 1 | 3 | 0 | 0 | 0 | 0 | 1 |

| Manager (team) | Upset wins | Upset losses as the favorite |
| --- | --- | --- |
| wsh5022 (Bengals Buddies) | 8 | 0 |
| tjhong0104 (The Blue Tent) | 5 | 4 |
| bjpicard96 (Immaculate Concepcion) | 4 | 1 |
| jkwak03 (💿 🐑) | 4 | 1 |
| TeamJu (Lil Fridge) | 3 | 0 |
| steveekimm (Nico Collinsizer) | 3 | 0 |
| justinjjoo (NFC Least) | 1 | 2 |
| DumpsterFiresRUs (Teez Nuts) | 1 | 6 |
| bkwon (Bo Girds) | 1 | 6 |
| dkim475 (Chili's Baby Back Gibbs) | 1 | 4 |
| mkim120 (Unsolicited Dak Picks) | 1 | 4 |
| pdurkim (Omarion Himpton) | 1 | 5 |

5. norcal 2026 has no median game, and its regular season of weeks 1 to 14 is over. 32 upsets. The leader of L4 is Breece Mode with 7, no tie. The left side of L5 is puurdygood with 6, no tie. The right side ties 4 ways at 4. The gap sums are Hock Tua 💦 43.02, Breece Mode 38.74, kaiedmonds 32.85, and BobBuckstein 19.99. The tie rule gives Hock Tua 💦. No team leads both sides.

| Manager (team) | Bad breaks | Losses | 2 points or less | Collapse | As the favorite | Above the median | Early exit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| smiddyj7 (Breece Mode) | 7 | 8 | 0 | 0 | 4 | 3 | 2 |
| VarsityBlue2 (VarsityBlue2) | 6 | 9 | 1 | 2 | 3 | 1 | 4 |
| ebashrr (The Mean Machine) | 6 | 11 | 1 | 0 | 2 | 2 | 1 |
| Davlionman (Davlionman) | 6 | 6 | 0 | 0 | 2 | 3 | 1 |
| CoachOpa (Skol Daddy) | 5 | 7 | 0 | 1 | 2 | 3 | 0 |
| Mitseeker5000 (Mitseeker5000) | 5 | 6 | 0 | 0 | 1 | 4 | 1 |
| JuJuCase (Hock Tua 💦) | 5 | 5 | 0 | 0 | 4 | 2 | 1 |
| rgomes7 (The Dart Side) | 5 | 10 | 0 | 0 | 1 | 0 | 4 |
| BobBuckstein (BobBuckstein) | 4 | 6 | 0 | 0 | 4 | 0 | 0 |
| bkwon (Bo Girds) | 4 | 7 | 0 | 0 | 3 | 1 | 3 |
| kaiedmonds (kaiedmonds) | 4 | 5 | 0 | 0 | 4 | 2 | 0 |
| puurdygood (puurdygood) | 2 | 4 | 0 | 0 | 2 | 1 | 0 |

| Manager (team) | Upset wins | Upset losses as the favorite |
| --- | --- | --- |
| puurdygood (puurdygood) | 6 | 2 |
| VarsityBlue2 (VarsityBlue2) | 4 | 3 |
| CoachOpa (Skol Daddy) | 4 | 2 |
| bkwon (Bo Girds) | 4 | 3 |
| Davlionman (Davlionman) | 4 | 2 |
| BobBuckstein (BobBuckstein) | 3 | 4 |
| kaiedmonds (kaiedmonds) | 3 | 4 |
| Mitseeker5000 (Mitseeker5000) | 2 | 1 |
| rgomes7 (The Dart Side) | 2 | 1 |
| ebashrr (The Mean Machine) | 0 | 2 |
| JuJuCase (Hock Tua 💦) | 0 | 4 |
| smiddyj7 (Breece Mode) | 0 | 4 |

6. The worst bad break and the biggest upset stay as facts for the text. Run: `make -C apps/pipeline wrapped-facts` for each league, exit 0 each time.
   - cpc 2025: the worst bad break is week 12, Pukachu lost to TOP HEAVY 99.64 to 100.36, of the kinds one_score_loss, collapse, and lost_as_favorite. The biggest upset is week 9, Hooked on BoNix beat Woody's World 101.52 to 101.38, with projections of 93.33 to 123.27, a gap of 29.94.
   - cpc 2026: the worst bad break is week 3, The Blue Tent lost to Bengals Buddies 113.93 to 114.33. The biggest upset is week 8, Immaculate Concepcion beat Bo Girds 118.89 to 88.20, with projections of 95.14 to 128.98.
   - norcal 2026: the worst bad break is week 2, VarsityBlue2 lost to Mitseeker5000 151.16 to 152.94. The biggest upset is week 6, The Dart Side beat Hock Tua 💦 108.06 to 98.88, with projections of 102.27 to 136.49.
7. L6 of cpc 2025 skips both games today. Run: the line of L6 names the closest game as week 13, TOP HEAVY beat Hooked on BoNix 89.20 to 87.44, by 1.76. The worst bad break of week 12, by 0.72, is the closer game, and the skip keeps it off L6.
8. The live facts of cpc 2025 match the fixture. Run: `changed_cards` of `prose.py` on the live facts against `packages/wrapped/site/fixtures/cpc-2025.json` finds no changed card in any of the 13 decks. So the text run of this plan writes only L4 and L5, unless Sleeper data moves before the build.
9. The neighbor rule holds. `LOOKS` keeps L4 as Chart on Dark and L5 as Versus on Brand. Run: `bun test ../../packages/wrapped/site/cards/card-view.test.tsx -t neighbor` in `apps/site` gave 2 pass and 0 fail. These tests check each deck of the fixture, the 64 manager decks, and the 32 league decks that drop a set of L2, L4, L5, L11, and L12. The new L4 and L5 drop on the same conditions as today: no loss with a bad break, and no upset.
10. The route of the league deck runs today. Run: `bin/verify launch --client cpc --season-state playoff-17`, then `bin/verify browser open /?wrapped=league --size desktop` and 3 presses of `bin/verify browser press --key ArrowRight`. The group "Card 4 of 14" shows the eyebrow "Bad breaks" and a win chance of 95.4%. The next card, "Card 5 of 14", has the eyebrow "Upset" and the two scores 101.52 and 101.38. The deck moves on by its timer: when the steps were slow, 3 presses showed "Card 5 of 14". So each site test steps until it sees its card.
11. The commands of the tests run today. Run: `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025` took 5.2 s, `CLIENT=cpc SEASON=2026` took 4.6 s, and `CLIENT=norcal SEASON=2026` took 4.4 s. Each ended with exit 0 and printed one line per league card, such as "L4 Bad breaks: Woody's World (dkim475) has 7. The worst is week 12, ...".

## PR-1: The bad breaks and the upsets as league cards

- [ ] Depends on: none
- [ ] Files: `packages/wrapped/python/src/wrapped/league_facts.py` and `prose.py`; `packages/wrapped/python/tests/test_league_facts.py` and `test_prose.py`; `packages/wrapped/site/schema/wrapped.ts`, `cards/league.tsx`, `cards/parts.tsx`, `cards/card-view.tsx`, `player/deck.css`, and the tests beside them; `packages/wrapped/site/fixtures/cpc-2025.json`; `apps/site/e2e/wrapped-fit.spec.ts`.
- [ ] Change: The facts of L4 and L5 follow "What changes". `BadBreaks` of `league_facts.py` gets the count of each team, in the order of the bars, and keeps the leader, its count, its key, and the worst bad break. The leader takes the tie rule of "What changes". `Upset` gives way to a model of L5 with the count of upsets, the left side, the right side, and the biggest upset. Each side holds its team, its count, and its games, each with its week and its projection gap. `margins` still skips the game of the worst bad break and of the biggest upset. `card_lines` gives one line for L4 with each team and its count, the leader, and the worst bad break. It gives one line for L5 with the count, each side with its count, and the biggest upset. `prose.py` gives L4 the facts of the leader, its key, and the worst bad break, and gives L5 the facts of the count, the 2 sides, and the biggest upset, each with an id that holds `.upset`. L5 has no fact of a hero player. `SHORT_TEXT_CARDS` gets L4 and L5. The site gets the schema of the 2 cards, L4 with `LeagueBars` and the leader lit, and L5 as a Versus card with one mark per upset. Each part uses ui-sdk through its wrapper (ADR 0037). The label of L5 is "Upsets". The copy says "manager", never "rival", and names no internal name. The builder uses the skills of the design bar: `transitions-dev`, `transitions-polish`, `apple-design`, `animate`, `emil-design-eng`, `make-interfaces-feel-better`, `critique`, and `polish`. `wrapped-fit.spec.ts` gets a check that two blocks of L4 or L5 have a gap of at least 24 px: the title, the hero, the visual, and the text. The text comes from one run: copy `packages/wrapped/site/fixtures/cpc-2025.json` to `clients/cpc/build/2025/wrapped.json`, then run `env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped-cards CLIENT=cpc SEASON=2025 CARDS=L4,L5`. Save its output for AT-5. Copy the new `wrapped.json` over the fixture, and remove the build files. Run it only when no `make check-fast` runs. When a card takes its template text, fix the writer or the check, then write only that card again. For norcal, the builder shows Brian a throwaway preview from the real facts of norcal 2026 with the template text. No test reads that preview, and no commit holds it. Then comes the design stop: the builder sends the preview links of cpc and norcal and stops for the go of Brian.
- [ ] Result: the league deck shows the bad breaks of all 12 teams with the leader lit, and the team that won the most upsets against the team that lost the most as the favorite.
- [ ] Unit: Python tests read the saved Sleeper sample of cpc 2025. They check the count of each of the 12 teams of item 1 of "Proven before this plan", the leader, and the order of the bars. They check the tie rule of L4 on a copy of the sample with one score changed so that two teams tie, and a second tie at the same count of losses. They check the 33 upsets, the upset wins and the upset losses of each team of item 3, the tie of the right side at 5, the rule when one team leads both sides on a changed copy of the sample, and the biggest upset of week 9. They check that the closest game of L6 stays week 13. They check the fact ids of L4 and L5, that each fact of L5 holds `.upset`, that L5 has no hero fact, and that `text_words` gives 14 for L4 and L5. Site tests check that the schema takes the new L4 and L5, that L4 draws 12 bars with exactly one lit, and that L5 shows 6 against 5 with one mark per upset. The tests of the neighbor rule, of one hero, of the weeks in the text of L4, and of the closest game read the new data. `wrapped-fit.spec.ts` covers L4 and L5 at the 4 sizes, with the gap of 24 px.
- [ ] Live:

AT-1: The bad breaks of each team of cpc 2025
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025`. Save the printed lines and `clients/cpc/build/2025/wrapped-facts.json`. Do not commit the output. Remove the file after the test.
Then: the line of L4 gives the 12 teams with their counts in this order: Woody's World 7, Mr. Steinfeld & Sons 6, Super Lamario Bros 6, Pukachu 5, toot toot 5, Worst Chase Scenario 5, Hooked on BoNix 4, Tet2 Holiday 4, To Infinity and Bijan 3, Lieutenant Dan's Legs 3, Lil Fridge 3, and TOP HEAVY 2. It names Woody's World as the leader. It names the worst bad break: week 12, Pukachu lost to TOP HEAVY 99.64 to 100.36. In `wrapped-facts.json`, the count of each manager on the L4 card equals the count of the M6 card of that manager.

AT-2: The upsets of cpc 2025
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2025`. Save the printed lines and `clients/cpc/build/2025/wrapped-facts.json`. Do not commit the output. Remove the file after the test.
Then: the line of L5 gives 33 upsets. It names TOP HEAVY with 6 upset wins and Woody's World with 5 upset losses as the favorite. It names the biggest upset: week 9, Hooked on BoNix beat Woody's World 101.52 to 101.38, with projections of 93.33 to 123.27. In `wrapped-facts.json`, the right side of L5 holds 5 games with the projection gaps 5.12, 29.94, 18.67, 1.39, and 9.93, a sum of 65.05. The line of L6 names the closest game as week 13, TOP HEAVY beat Hooked on BoNix, by 1.76.

AT-3: The tie rules hold on cpc 2026, a season with the median game
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=cpc SEASON=2026`. Save the printed lines and `clients/cpc/build/2026/wrapped-facts.json`. Do not commit the output. Remove the file after the test.
Then: the command ends with exit 0. The line of L4 gives Teez Nuts 7 and Bo Girds 7 first, and names Teez Nuts as the leader. The line of L5 gives 33 upsets. It names Bengals Buddies with 8 upset wins and Bo Girds with 6 upset losses as the favorite. It names the biggest upset: week 8, Immaculate Concepcion beat Bo Girds 118.89 to 88.20.

AT-4: The cards hold on norcal 2026, another league
Flow: none: the test runs a pipeline command and reads its output.
When: run `make -C apps/pipeline wrapped-facts CLIENT=norcal SEASON=2026`. Save the printed lines and `clients/norcal/build/2026/wrapped-facts.json`. Do not commit the output. Remove the file after the test.
Then: the command ends with exit 0. The line of L4 gives 12 teams and names Breece Mode as the leader with 7. The line of L5 gives 32 upsets. It names puurdygood with 6 upset wins and Hock Tua 💦 with 4 upset losses as the favorite, out of 4 teams with 4. It names the biggest upset: week 6, The Dart Side beat Hock Tua 💦 108.06 to 98.88.

AT-5: One text run writes L4 and L5, with no model key
Flow: none: the test runs a pipeline command and reads its output.
When: copy `packages/wrapped/site/fixtures/cpc-2025.json` of the commit before this PR to `clients/cpc/build/2025/wrapped.json`. Run `env -u ANTHROPIC_API_KEY make -C apps/pipeline wrapped-cards CLIENT=cpc SEASON=2025 CARDS=L4,L5` one time, at the build of the cards. Save the printed lines, `wrapped.json`, and `wrapped-review.md`. The evidence is the output of that one run. Do not run it again for the evidence, and do not commit the build files.
Then: the printed lines start with "Writer: claude -p.". The list "Cards written again" holds "the league deck L4" and "the league deck L5". The line "Template cards" says 0. The league deck of `wrapped.json` has 14 cards in the order L1 to L12, L14, L13. The text of L4 and of L5 each has 14 words or fewer, and each title has 6 words or fewer. The text of L5 holds the number 33. The text of L4 names no week other than week 12. The fixture `packages/wrapped/site/fixtures/cpc-2025.json` of the PR equals this `wrapped.json`.

AT-6: The bad breaks card shows each team on a phone
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/?wrapped=league` at the size phone. Press the right arrow key until the group "Card 4 of 14" shows. Save the card.
Then: the card has the eyebrow "Bad breaks". Its one hero reads 7 with the name Woody's World. It shows 12 bars from high to low, and only the first bar is lit. It shows no win-chance line and no percent. The text has at most 2 lines. No text box overlaps another, and no text leaves the card.

AT-7: The upsets card shows the two sides on a tablet
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/?wrapped=league` at the size tablet. Press the right arrow key until the group "Card 5 of 14" shows. Save the card.
Then: the card has the eyebrow "Upsets". The left side reads TOP HEAVY with 6, and the right side reads Woody's World with 5. The left side has 6 marks and the right side has 5 marks. The text holds 33. The card shows no player and no headshot. The text has at most 2 lines. No text box overlaps another, and no text leaves the card.

AT-8: The league deck keeps its neighbors on a desktop
Flow: Front door
When: run `bin/verify launch --client cpc --season-state playoff-17`. Open `/?wrapped=league` at the size desktop. Step through cards 3 to 6 with the right arrow key, and save each card.
Then: the deck has 14 cards. Card 3 and card 6 each have a different ground and a different layout from their neighbor among card 4 and card 5. Card 4 and card 5 have a different ground from each other. Card 6 shows the closest game of week 13, by 1.76, and the biggest blowout of week 10, by 97.04.

- [ ] Perf: The metric is the gzip size of the JavaScript that `/` loads before a deck opens. The probe is `bin/verify browser network` at the size phone, in the state `playoff-17`. The baseline is the same size on main, measured first. A growth over 1 KB fails: the 2 cards load only when a deck opens.

## What stays unproven

1. The look and the motion of the 2 cards. Brian judges them at the design stop, and no test can.
2. Whether the text of the real writer fits 14 words and 2 lines on the first try. No run of this plan called a model.
3. Whether one text run gives 0 template cards. The builder writes a failed card again alone.
4. The check of the 24 px gap. It does not exist yet, so no run of this plan proves it on the cards of today.
5. The rule when one team leads both sides of L5. No league of the runs had such a team, so only a unit test on a changed sample proves it.
6. A played deck with a tie for the lead of L4. Only cpc 2026 has one, and no deck of cpc 2026 plays before its publish.
7. The numbers of AT-3 and AT-4 can move if Sleeper corrects a stat of weeks 1 to 14 of 2026. The numbers of AT-1, AT-2, and AT-5 can move if Sleeper changes the data of 2025, and then the text run writes more cards.
8. The timer of the deck. A slow session can move the deck past a card, so the site tests step until they see the card.

## Comments
