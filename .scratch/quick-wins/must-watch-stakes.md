# Must Watch picks the games with playoff stakes

Kind: quick-win
Status: in-progress
Branch: `win-must-watch-stakes`.
Source: the session of 2026-12-08.
Boundary: holds. 1 item of one kind; no new term or ADR, only the definition of the existing term Must Watch changes; no moved seam, `page.json` keeps its shape; the done condition is one sentence.

## Items

### 1. Rank the Must Watch games by the change in playoff odds first

Done condition: With the saved cpc week 13 data, the two Must Watch games for week 14 are Lil Fridge vs Bo Girds and The Blue Tent vs Bengals Buddies, because the next-week games rank first by the sum of the change in playoff odds that a win or a loss makes for each team, then by the storyline score, and only by the storyline score when no odds exist.
Method: tdd
Red: at `61186389`, `cd apps/pipeline && uv run --exact --package cornerstone pytest tests/test_facts_league.py -k week_13 -q`

```text
>       assert must_watch == [("Lil Fridge", "Bo Girds"), ("The Blue Tent", "Bengals Buddies")]
E       AssertionError: assert [('NFC Least'...Nuts', '💿 🐑')] == [('Lil Fridge...als Buddies')]
E         At index 0 diff: ('NFC Least', 'Unsolicited Dak Picks') != ('Lil Fridge', 'Bo Girds')
FAILED tests/test_facts_league.py::test_week_13_must_watch_games_are_the_two_with_the_largest_swing_in_playoff_odds
1 failed, 50 deselected in 2.90s
```

Green: at `890a3b35`, `cd apps/pipeline && uv run --exact --package cornerstone pytest tests/test_facts_league.py -k week_13 -q`

```text
.                                                                        [100%]
1 passed, 50 deselected in 3.39s
```
Test verdict: pending

## Rebuild

Rebuild:
- cpc `page.json` `$.next[0].must_watch`: Lil Fridge vs Bo Girds swings 39 points of playoff odds, so it becomes Must Watch.
- cpc `page.json` `$.next[0].reason`: the new Must Watch game gets the reason of its streak and its rematch.
- cpc `page.json` `$.next[2].must_watch`: NFC Least vs Unsolicited Dak Picks swings 0, so it is no longer Must Watch.
- cpc `page.json` `$.next[2].reason`: a game that is not Must Watch has no reason.
- cpc `page.json` `$.next[3].must_watch`: The Blue Tent vs Bengals Buddies swings 31 points of playoff odds, so it becomes Must Watch.
- cpc `page.json` `$.next[3].reason`: the new Must Watch game gets the reason of the cut and its rematch.
- cpc `page.json` `$.next[4].must_watch`: Teez Nuts vs the 8 team swings 0, so it is no longer Must Watch.
- cpc `page.json` `$.next[4].reason`: a game that is not Must Watch has no reason.
- cpc `page.json` `$.blurbs.next_week`: the prose of the next week names the new Must Watch games.
- cpc `facts.json` `$.data.next`: the `must_watch` and `reason` values change as in `page.json`.
- cpc `facts.json` `$.sheet.facts["NX.3v6"].text`: the fact gains the Must Watch line.
- cpc `facts.json` `$.sheet.facts["NX.1v2"].text`: the fact gains the Must Watch line.
- cpc `facts.json` `$.sheet.facts["NX.4v11"].text`: the fact loses the Must Watch line.
- cpc `facts.json` `$.sheet.facts["NX.5v8"].text`: the fact loses the Must Watch line.
- cpc `facts.json` `$.sheet.facts["SW.3v6"]`: the swing fact of a new Must Watch game appears.
- cpc `facts.json` `$.sheet.facts["SW.1v2"]`: the swing fact of a new Must Watch game appears.
- cpc `facts.json` `$.sheet.facts["SW.4v11"]`: the swing fact of a game that is no longer Must Watch goes away.
- cpc `facts.json` `$.sheet.facts["SW.5v8"]`: the swing fact of a game that is no longer Must Watch goes away.
- cpc `facts.json` `$.sheet.chapters[?(@.key=="next_week")].fact_ids`: the next week chapter cites `SW.3v6` and `SW.1v2` in place of `SW.4v11` and `SW.5v8`.

## Comments
