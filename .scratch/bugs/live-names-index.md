# The Live name swap misses the Managers index

Kind: bug
Status: in-progress
Branch: `bug-live-names-index`.
Source: the session of 2026-11-30.
Boundary: holds. 1 item of one kind; no new term or ADR; no moved seam; each done condition is one sentence.

## Items

### 1. The Managers index shows the published name of a renamed team

Done condition: On the Managers index, each row of a renamed team shows the Live name after the Sleeper calls answer, in the muted letters and in the ink letters of an open row.
Method: diagnosing-bugs
Cause: `RollName` in `packages/managers/site/page/index-list.tsx` writes each letter in its own text node, and `swapText` in `packages/league/site/live-names.tsx` reads one text node at a time, so it finds no full old name in a row.
Red: at `8a0ef20b` with `packages/managers/site/page/index-list.test.tsx` of `5ee1780f`, `(cd apps/site && bun test --isolate ../../packages/managers/site/page/index-list.test.tsx)`

```text
error: expect(received).toEqual(expected)

-     "ink": "The Chili's Baby Back Gibbs Appreciation Society",
-     "muted": "The Chili's Baby Back Gibbs Appreciation Society",
+     "ink": "All You Need Is Love",
+     "muted": "All You Need Is Love",

-     "ink": "Nix",
-     "muted": "Nix",
+     "ink": "Teehee",
+     "muted": "Teehee",

-     "ink": "👩‍👩‍👧 Bijan 🏳️‍🌈 Mustard",
-     "muted": "👩‍👩‍👧 Bijan 🏳️‍🌈 Mustard",
+     "ink": "Maye d'force B with U",
+     "muted": "Maye d'force B with U",

(fail) IndexList > shows the Live name of each renamed team in the muted letters and in the ink letters [1110.62ms]

 4 pass
 1 fail
 34 expect() calls
Ran 5 tests across 1 file. [1.82s]
```

Green: at `5ee1780f`, `(cd apps/site && bun test --isolate ../../packages/managers/site/page/index-list.test.tsx)`

```text
 5 pass
 0 fail
 22 expect() calls
Ran 5 tests across 1 file. [762.00ms]
```

Test verdict: FAIL Question 3: no named flow is the Managers index, and the opened `Manager page` shots show only one manager's own page, so the smoke run does not show the changed index rows with a Live name.

## Smoke

Smoke: flows `Front door`, `Passphrase`, `Week report`, `Managers index`, `Manager page`, `Analyzer`, `Power rankings`, `Midseason report`. "Smoke run: 8 flows, 8 passed, 0 failed". Shots in `.scratch/bugs/live-names-index/smoke/`. The steps of this run are in `.scratch/bugs/live-names-index/steps.json`.

## Comments

The builder ran the smoke flows once before this run. That run had 7 flows, 6 passed, and 1 failed: `Manager page` at 390x660 WebKit, step 4 `{"wait":"url"}`. A probe of that step failed 4 of 120 times on the base build and 6 of 120 times on the fix build, so the flake is on `main` too. This run does not fix it. The fix round adds the flow `Managers index` to the flow list, and steps of this run that open and filter the row of the renamed team. The first smoke run of the fix round had 8 flows, 7 passed, and 1 failed: the selector of the added step used `:text-is`, which matches no split name, and `:has-text` replaced it.
