# The What-if answers from an older week

Kind: bug
Status: in-progress
Branch: `bug-stale-what-if`.
Source: the session of 2026-12-01.
Boundary: holds. 2 items of one kind; no new term or ADR (the gate of ADR 0017 stays, and its path list gains the sim files that the image holds); no moved seam; each done condition is one sentence.

## Items

### 1. The week card shows the games of an older week after a result is set

Done condition: After you select a Week 13 outcome, the root-for list still shows the Week 13 matchups once the update completes, also when the API answers from week 11.
Method: diagnosing-bugs
Cause: `useWhatIf` in `packages/sim/site/page/use-what-if.ts` takes an answer of any week, and `heldCard` returns the card of that answer when the weeks differ. So the page shows Week 12 and its odds.
Red: at `3ca02aaa` with `packages/sim/site/page/week-card.test.tsx` and `packages/sim/site/fixtures` of `1644c1c2`, `cd apps/site && bun test --isolate ../../packages/sim/site/page/week-card.test.tsx`

```text
error: expect(received).toEqual(expected)
  {
-   "heading": "Week 13 vs NFC Least",
+   "heading": "Week 12 vs Teez Nuts",
    "rootFor": [
-     "Nico Collinsizer beats The Blue Tent→ 25%The Blue Tent wins→ 16%",
-     "Chili's Baby Back Gibbs beats 💿 🐑→ 22%💿 🐑 wins→ 16%",
-     "Unsolicited Dak Picks beats Teez Nuts→ 22%Teez Nuts wins→ 19%",
-     "Omarion Himpton beats Bengals Buddies→ 21%Bengals Buddies wins→ 18%",
-     "Lil Fridge beats Immaculate Concepcion→ 20%Immaculate Concepcion wins→ 19%",
+     "Immaculate Concepcion beats Bengals Buddies→ 96%Bengals Buddies wins→ 91%",
+     "Nico Collinsizer beats Omarion Himpton→ 95%Omarion Himpton wins→ 91%",
+     "The Blue Tent beats 💿 🐑→ 93%💿 🐑 wins→ 92%",
+     "NFC Least vs Lil FridgeDoesn't matter",
+     "Unsolicited Dak Picks vs Chili's Baby Back GibbsDoesn't matter",
    ],
(fail) a tap on a result tile > keeps the week 13 heading, matchups, and odds when the API answers from week 11 [49.74ms]
 9 pass
 1 fail
 77 expect() calls
Ran 10 tests across 1 file. [1170.00ms]
```

Green: at `1644c1c2`, `cd apps/site && bun test --isolate ../../packages/sim/site/page/week-card.test.tsx`

```text
 10 pass
 0 fail
 84 expect() calls
Ran 10 tests across 1 file. [1304.00ms]
```
Test verdict: pending

### 2. A publish of a new sim file does not deploy the API

Done condition: A push to `main` whose only API input is a new `clients/*/published/*/week-*/sim.json`, such as `dcb77b8b`, passes the path gate of `deploy-api.yml`.
Method: diagnosing-bugs
Cause: pending
Red: pending
Green: pending
Test verdict: pending

## Comments
