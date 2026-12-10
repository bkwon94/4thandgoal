# Must Watch picks the games with playoff stakes

Kind: quick-win
Status: done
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
Test verdict: PASS

## Smoke

Smoke: none, no site or API change.

## Rebuild

Rebuild:
- cpc `facts.json` `$.data.next[0].must_watch`: Lil Fridge vs Bo Girds swings 39 points of playoff odds, so it becomes Must Watch.
- cpc `facts.json` `$.data.next[0].reason`: The new Must Watch game gets the reason of its streak and its rematch.
- cpc `facts.json` `$.data.next[2].must_watch`: NFC Least vs Unsolicited Dak Picks swings 0, so it is no longer Must Watch.
- cpc `facts.json` `$.data.next[2].reason`: A game that is not Must Watch has no reason.
- cpc `facts.json` `$.data.next[3].must_watch`: The Blue Tent vs Bengals Buddies swings 31 points of playoff odds, so it becomes Must Watch.
- cpc `facts.json` `$.data.next[3].reason`: The new Must Watch game gets the reason of the cut and its rematch.
- cpc `facts.json` `$.data.next[4].must_watch`: Teez Nuts vs the 8 team swings 0, so it is no longer Must Watch.
- cpc `facts.json` `$.data.next[4].reason`: A game that is not Must Watch has no reason.
- cpc `facts.json` `$.sheet.facts.NX.3v6.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.3v6.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.3v6.numbers[9]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.3v6.numbers[10]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.4v11.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.4v11.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.4v11.numbers[9]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.4v11.numbers[10]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.1v2.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.1v2.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.1v2.numbers[9]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.5v8.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.NX.5v8.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- cpc `facts.json` `$.sheet.facts.SW.4v11`: The swing fact follows the Must Watch games.
- cpc `facts.json` `$.sheet.facts.SW.5v8`: The swing fact follows the Must Watch games.
- cpc `facts.json` `$.sheet.facts.SW.3v6`: The swing fact follows the Must Watch games.
- cpc `facts.json` `$.sheet.facts.SW.1v2`: The swing fact follows the Must Watch games.
- cpc `facts.json` `$.sheet.chapters[11].fact_ids[68]`: The next week chapter cites the swing facts of the new Must Watch games.
- cpc `facts.json` `$.sheet.chapters[11].fact_ids[69]`: The next week chapter cites the swing facts of the new Must Watch games.
- cpc `page.json` `$.next[0].must_watch`: Lil Fridge vs Bo Girds swings 39 points of playoff odds, so it becomes Must Watch.
- cpc `page.json` `$.next[0].reason`: The new Must Watch game gets the reason of its streak and its rematch.
- cpc `page.json` `$.next[2].must_watch`: NFC Least vs Unsolicited Dak Picks swings 0, so it is no longer Must Watch.
- cpc `page.json` `$.next[2].reason`: A game that is not Must Watch has no reason.
- cpc `page.json` `$.next[3].must_watch`: The Blue Tent vs Bengals Buddies swings 31 points of playoff odds, so it becomes Must Watch.
- cpc `page.json` `$.next[3].reason`: The new Must Watch game gets the reason of the cut and its rematch.
- cpc `page.json` `$.next[4].must_watch`: Teez Nuts vs the 8 team swings 0, so it is no longer Must Watch.
- cpc `page.json` `$.next[4].reason`: A game that is not Must Watch has no reason.
- norcal `facts.json` `$.data.next[0].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `facts.json` `$.data.next[0].reason`: The reason follows the Must Watch mark of the game.
- norcal `facts.json` `$.data.next[3].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `facts.json` `$.data.next[3].reason`: The reason follows the Must Watch mark of the game.
- norcal `facts.json` `$.data.next[4].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `facts.json` `$.data.next[4].reason`: The reason follows the Must Watch mark of the game.
- norcal `facts.json` `$.data.next[5].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `facts.json` `$.data.next[5].reason`: The reason follows the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.1v5.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.1v5.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.1v5.numbers[9]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.6v9.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.6v9.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.4v8.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.4v8.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.3v10.text`: The Must Watch line of the fact follows the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.3v10.numbers[8]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.NX.3v10.numbers[9]`: The numbers of the Must Watch line follow the Must Watch mark of the game.
- norcal `facts.json` `$.sheet.facts.SW.6v9`: The swing fact follows the Must Watch games.
- norcal `facts.json` `$.sheet.facts.SW.4v8`: The swing fact follows the Must Watch games.
- norcal `facts.json` `$.sheet.facts.SW.1v5`: The swing fact follows the Must Watch games.
- norcal `facts.json` `$.sheet.facts.SW.3v10`: The swing fact follows the Must Watch games.
- norcal `facts.json` `$.sheet.chapters[10].fact_ids[75]`: The next week chapter cites the swing facts of the new Must Watch games.
- norcal `facts.json` `$.sheet.chapters[10].fact_ids[76]`: The next week chapter cites the swing facts of the new Must Watch games.
- norcal `page.json` `$.next[0].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `page.json` `$.next[0].reason`: The reason follows the Must Watch mark of the game.
- norcal `page.json` `$.next[3].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `page.json` `$.next[3].reason`: The reason follows the Must Watch mark of the game.
- norcal `page.json` `$.next[4].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `page.json` `$.next[4].reason`: The reason follows the Must Watch mark of the game.
- norcal `page.json` `$.next[5].must_watch`: The change in playoff odds ranks this game in or out of Must Watch.
- norcal `page.json` `$.next[5].reason`: The reason follows the Must Watch mark of the game.

## Comments

- Closes with the squash merge of the PR of `win-must-watch-stakes`. Commits: `61186389`, `890a3b35`. Date: 2026-12-08.
- The loop went red at `61186389` and green at `890a3b35`; the pipeline suite passes, and `make check-fast BASE=main` exits 0.
- After the merge, rebuild the week 13 facts of cpc and norcal from the saved data, rewrite `next_week` and `rankings`, and publish each client again.
- Read 9 files: AGENTS.md, apps/pipeline/AGENTS.md, GLOSSARY.md, docs/agents/issue-tracker.md, docs/adr/0033-a-quick-run-skips-the-spec-flow.md, packages/week/python/src/week/facts_league.py, packages/week/python/src/week/tunables.py, packages/week/python/src/week/sheet/base.py, scripts/rebuild.py.
