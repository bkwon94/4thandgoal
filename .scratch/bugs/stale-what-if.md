# The What-if answers from an older week

Kind: bug
Status: done
Branch: `bug-stale-what-if`.
Source: the session of 2026-12-01.
Boundary: holds. 2 items of one kind; no new term or ADR (the gate of ADR 0017 stays, and its path list gains the sim files that the image holds); no moved seam; each done condition is one sentence.

## Items

### 1. The week card shows the games of an older week after a result is set

Done condition: After you select a Week 13 outcome, the root-for list still shows the Week 13 matchups once the update completes, also when the API answers from week 11.
Method: diagnosing-bugs
Cause: `useWhatIf` in `packages/sim/site/page/use-what-if.ts` takes an answer of any week, and `heldCard` returns the card of that answer when the weeks differ. So the page shows Week 12 and its odds.
Red: at `588e65a4` with `packages/sim/site/page/week-card.test.tsx` of `1644c1c2`, `cd apps/site && bun test --isolate ../../packages/sim/site/page/week-card.test.tsx`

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
Cause: the path list of the job `changes` in `.github/workflows/deploy-api.yml` holds no published sim file, though the image holds it and `what_if.py` reads the latest one. So the gate writes `api=false` for a publish whose only API input is a new `sim.json`.
Red: at `4bf417c0` with `scripts/test_deploy_api_gate.py` of `30ecc5f0`, `python3 -B -m unittest discover -s scripts -p 'test_deploy_api_gate.py' -v`

```text
FAIL: test_a_publish_of_a_new_week_sim_file_deploys_the_api (test_deploy_api_gate.ThePathGate.test_a_publish_of_a_new_week_sim_file_deploys_the_api)
AssertionError: 'api=false' != 'api=true'
- api=false
+ api=true
Ran 4 tests in 0.402s
FAILED (failures=1)
```

Green: at `30ecc5f0`, `python3 -B -m unittest discover -s scripts -p 'test_deploy_api_gate.py' -v`

```text
test_a_change_to_only_the_site_deploys_nothing (test_deploy_api_gate.ThePathGate.test_a_change_to_only_the_site_deploys_nothing) ... ok
test_a_change_to_the_api_deploys_the_api (test_deploy_api_gate.ThePathGate.test_a_change_to_the_api_deploys_the_api) ... ok
test_a_publish_of_a_new_week_sim_file_deploys_the_api (test_deploy_api_gate.ThePathGate.test_a_publish_of_a_new_week_sim_file_deploys_the_api) ... ok
test_a_publish_with_no_week_sim_file_deploys_nothing (test_deploy_api_gate.ThePathGate.test_a_publish_with_no_week_sim_file_deploys_nothing) ... ok
Ran 4 tests in 0.407s
OK
```
Test verdict: PASS

## Smoke

Smoke: flow `The Race`, a temporary flow of this run, because the flow list has no flow of the sim page and the pick gave none. It opens `/sim/2026/`, taps "Win and beat the median", and expects the Week 13 heading after the answer of the local API. "Smoke run: 1 flow, 1 passed, 0 failed". The first run was red on one overlap: the flow ended mid-page, under the sticky header. The flow now scrolls to the top at its end. Shots in `.scratch/bugs/stale-what-if/smoke/`.

## Comments

The close comment:

1. Closes with the squash merge of the PR of `bug-stale-what-if`. Commits: `1644c1c2`, `30ecc5f0`, and `588e65a4`, which holds the fixtures of item 1 with no fix. Date: 2026-12-01.
2. The loop of each item went red, then green. `make check-fast BASE=main` passes, with 2066 site tests and 271 script tests.
3. The path gate still omits `rankings.json`, `waiver.json`, and the `sim`, `eggs`, and `managers` packages, which the image holds. A comment in `apps/api/Dockerfile.dockerignore` says that each push to `main` deploys the API, which is false. The flow list of `verify` has no flow of the sim page.
4. Read 25 files: packages/sim/site/page/use-what-if.ts, packages/sim/site/page/sim-page.tsx, packages/sim/site/page/week-card.tsx, packages/sim/site/page/week-card.test.tsx, packages/sim/site/page/README.md, packages/sim/site/fixtures/sim.ts, packages/sim/site/fixtures/what-if-api.ts, packages/sim/site/fixtures/README.md, packages/sim/site/lib/what-if-api.ts, packages/sim/site/schema/what-if.ts, packages/sim/site/page/in-playoffs.test.tsx, packages/sim/site/stage/sim-stage.test.tsx, packages/sim/python/src/sim/published.py, apps/site/src/app/_routes/sim/your-sim-page.tsx, apps/site/AGENTS.md, apps/api/src/cornerstone_api/what_if.py, apps/api/Dockerfile.dockerignore, .github/workflows/deploy-api.yml, .github/workflows/check.yml, scripts/changed_apps.py, scripts/test_changed_apps.py, docs/adr/0015-a-port-has-one-fake.md, docs/adr/0017-a-deploy-of-the-api-runs-on-every-green-main-push.md, apps/pipeline/docs/runbook-site-api.md, .claude/skills/verify/SKILL.md.
