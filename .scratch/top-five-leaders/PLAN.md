# Top five leaders

Status: in-progress
Outcome: The Position leaders chapter of the week page shows the top five players at each position, not the top three, so a manager sees more of the best players of the week.

## What changes

The cut `ordered[:3]` in `position_leaders` of `packages/week/python/src/week/facts_league.py` becomes `ordered[:5]`.
The page data, the fact sheet, and the topic answers read this one list, so each one gets five rows for each position.
The site shows each row that it gets, so the site needs no code change. Only its comments say "three".

| PR | Title | Depends on | Review gate |
| --- | --- | --- | --- |
| PR-1 | Five leaders at each position | none | none: the change adds rows and no interaction |

## Proven before this plan

1. The cut is in `packages/week/python/src/week/facts_league.py` line 550, not in a pipeline file. Run: `rg -n "ordered\[:3\]" packages apps`. It found one match.
2. The site needs no code change. Run: a throwaway Bun test rendered `PositionLeaders` with five rows for each board. It showed 5 list items, ranks 1 to 5. The test file is deleted.
3. Each position has at least five started players in both clients. Run: the `LEAD.<pos>.1` facts of week 12 and week 13 give 12 QB, 34 to 38 RB, 35 to 43 WR, 13 to 16 TE, and 12 DEF. NorCal has no DEF board.
4. Eight pipeline tests fail with `ordered[:5]`, and no other test fails. Run: `pytest apps/pipeline/tests -n 4` with the cut at 5 gave 8 failed, 1805 passed. The failures: `test_golden.py` facts.json and page.json, five tests of `test_sheet.py`, and `test_position_leaders_hold_five_boards_and_fifteen_rows` of `test_render.py`. The API tests that match leader, free_answer, or topic gave 207 passed.
5. An old week gets five rows only from `make facts`, then `make page-json`. Run: `make page-json CLIENT=cpc WEEK=13` alone kept 3 rows, because page.json reads the saved facts.json. After `make facts CLIENT=cpc WEEK=13`, page.json had 5 rows on each board. No command called Claude.
6. A rebuilt old week shows the default headshot for rows 4 and 5. Run: after step 5, each row 4 and 5 had `../../images/headshot-default.svg`. `run_page_json` makes no network call. A full build fetches each headshot.
7. The sheet chapter keeps its sentence range `(2, 4)`. The chapter gets 25 `LEAD.` facts, not 15. The site shows only the blurb sentences that name the top player, so rows 4 and 5 need no prose.
8. The headshot fetches of one fixture render go from 14 to 22. Run: a throwaway probe test of `render_week` on the week 6 fixture, with the cut at 3, then at 5.

## PR-1: Five leaders at each position

- [ ] Depends on: none
- [ ] Files: `packages/week/python/src/week/facts_league.py`, `packages/week/python/src/week/page.py`, `packages/week/site/chapters/position-leaders.tsx`, `packages/week/site/chapters/position-leaders.test.tsx`, `apps/pipeline/tests/test_sheet.py`, `apps/pipeline/tests/test_render.py`, the golden files that `make -C apps/pipeline golden` rewrites.
- [ ] Change: Cut the started lines of each position at five. Change each comment and docstring that says "three" or "first to third" to five.
- [ ] Result: A new build writes five rows on each board of page.json, and 25 `LEAD.` facts for a league with five positions.
- [ ] Unit: Change the asserts of the 8 failed tests from 3 rows to 5 rows and from 15 facts to 25. Rewrite the golden files with `make -C apps/pipeline golden`. `make check-fast` passes.
- [ ] Live:

AT-1: The week 13 page data of cpc holds five leaders at each position
Flow: none: the test reads the page data that the pipeline writes, not a page of the site.
When: in the PR worktree, run `make -C apps/pipeline facts CLIENT=cpc WEEK=13`, then `make -C apps/pipeline page-json CLIENT=cpc WEEK=13`. Do not commit the output.
Then: `clients/cpc/build/2026/week-13/page.json` has 5 boards, QB, RB, WR, TE, DEF, each with ranks 1 to 5. The QB board reads Brock Purdy 28.32, Jordan Love 24.76, Josh Allen 22.68, Kirk Cousins 22.68, Caleb Williams 21.16.

AT-2: The week 13 page data of norcal holds five leaders at each of its four positions
Flow: none: the test reads the page data that the pipeline writes, not a page of the site.
When: in the PR worktree, run `make -C apps/pipeline facts CLIENT=norcal WEEK=13`, then `make -C apps/pipeline page-json CLIENT=norcal WEEK=13`. Do not commit the output.
Then: `clients/norcal/build/2026/week-13/page.json` has 4 boards, QB, RB, WR, TE, each with ranks 1 to 5. The TE board reads Isaiah Likely 18.7, George Kittle 14.8, Dalton Kincaid 14.1, Trey McBride 13.4, Pat Freiermuth 12.8.

AT-3: The Position leaders chapter of cpc week 13 shows five rows on a phone
Flow: Week report
When: after AT-1, the reader opens the week 13 page of cpc at 390x660 in iPhone WebKit, scrolls to "Position leaders", and taps the chip WR.
Then: the WR list shows five rows, ranks 1 to 5: Justin Jefferson 34.4, Carnell Tate 27.7, Rome Odunze 27.4, Ja'Marr Chase 23.2, Matthew Golden 22.6. No row overlaps another part, and the shots at 810x980, 1080x740, and 1280x800 show the same five rows.

- [ ] Perf: Metric: the count of headshot fetches of one `render_week` of the week 6 fixture. Probe: a test that counts the `sleepercdn.com/content/nfl/players/` URLs of the fetch. Baseline on `main`: 14. It fails above 24, which is 14 plus the 10 new rows.

## What stays unproven

1. The look of five rows on a real phone. AT-3 drives iPhone WebKit, not a real iPhone.
2. The blurb that Claude writes from a sheet with 25 `LEAD.` facts. No run called the writer. The first weekly build after the merge shows it.
3. The old published weeks 6 to 13. They keep three rows until a republish runs, and a republish by `make facts` and `make page-json` gives rows 4 and 5 the default headshot.
4. The topic answer "Position leaders and recent trades". Its fact names the best rank of the team of the reader. With five rows, more teams get a leader fact, such as "4th at QB", in place of the count of trades.

## Comments
