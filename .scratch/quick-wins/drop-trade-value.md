# Remove Trade Value from the Roster grade

Kind: quick-win
Status: done
Branch: `win-drop-trade-value`.
Source: the session of 2026-11-30.
Boundary: Brian overrides rule 3. 1 item of one kind; no new term or ADR; the key `trade_value` leaves the parts of `managers.json`; each done condition is one sentence.

## Items

### 1. The Roster grade has three parts

Done condition: For each client, the Roster grade reads only projection 50, production 33, and depth 17, no page or Answer names Trade Value as a part of the grade, and the site still builds from a published `managers.json` that holds the old part.
Method: tdd
Red: at `80031268` with `apps/site/src/grade-three-parts.test.tsx` of `1b9c1a97`, `cd apps/site && bun test --isolate src/grade-three-parts.test.tsx`

```text
src/grade-three-parts.test.tsx:
error: expect(received).toEqual(expected)
  {
-   "depth": 17,
-   "production": 33,
-   "projection": 50,
+   "depth": 15,
+   "production": 30,
+   "projection": 45,
+   "trade_value": 10,
  }
(fail) The Roster grade has three parts > weighs projection 50, production 33, and depth 17 in the pipeline
@@ -3,2 +3,3 @@
    "production",
+   "trade_value",
    "depth",
(fail) The Roster grade has three parts > reads an old managers file that holds trade_value, and drops that part
Expected length: 3
Received length: 4
(fail) The Roster grade has three parts > draws three arcs of one row, with no Trade Value and no hole in the grid
 0 pass
 3 fail
```

The hook runs the site unit tests, so it rejects a red commit. The loop and the fix share one commit, as "When the hook runs the loop" says.

Green: at `1b9c1a97`, `cd apps/site && bun test --isolate src/grade-three-parts.test.tsx`

```text
bun test v1.4.5 (a7733435c)
 3 pass
 0 fail
 22 expect() calls
Ran 3 tests across 1 file.
```

`make check-fast BASE=main` passes at `1b9c1a97`. The loop reads the fixture `managers.json` that still holds the old part, so it proves the site drops the part as it reads the file.
Test verdict: PASS

## Smoke

Smoke: flows `Front door`, `Manager page`, `Analyzer`. "Smoke run: 3 flows, 3 passed, 0 failed". Shots in `.scratch/quick-wins/drop-trade-value/smoke/`.

## Comments

One commit attempt of the builder failed in the hook, and its log was not saved, so the cause is not known. The next attempt and each later `make check-fast` pass.
On the week 11 data, the branch changes two letters: roster 9 of cpc goes from A to B, and roster 2 of norcal goes from D to C. The other three part ranks match the published file.

Closes with the squash merge of the PR of `win-drop-trade-value`. Commits: `80031268`, `1b9c1a97`, `ec9c0056`, `68ce1928`, `a48f5ef0`, `b062fb30`. Date: 2026-11-30.
The loop went red with 0 pass and 3 fail, then green with 3 pass and 0 fail, and `make check-fast BASE=main` passes.
The published letters keep the old formula until the next weekly build of each client.
Read 8 files: packages/managers/python/src/managers/grade.py, packages/managers/python/src/managers/tunables.py, packages/managers/site/schema/managers.ts, packages/managers/site/page/grade-dial.tsx, apps/api/src/cornerstone_api/personal_facts.py, apps/api/src/cornerstone_api/free_tools.py, apps/site/src/grade-three-parts.test.tsx, GLOSSARY.md.
