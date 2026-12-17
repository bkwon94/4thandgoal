# A property run explores the site, and gates no PR

This ADR adds to ADR 0043. The smoke run drives a fixed recipe per feature, so it finds only the faults that a recipe
reaches. A UI bug that no fixed test covers can reach a merge. Brian decided in the plan
`.scratch/bombadil-property-tests/PLAN.md` to add a property run with Bombadil 0.8.1, the npm package
`@antithesishq/bombadil`.

Decision 3 is replaced by ADR 0049: `4ag:build` and `4ag:fix` run two property runs after the smoke run, and a red run stops the section.

## The facts

- Bombadil drives Chromium with random clicks, scrolls, text, back, forward, and reloads, and checks each exported property in each state. It has no seed option, so a run cannot repeat.
- The spike of the plan gave a clean run each time on a clean tree: four runs of 3 minutes on cpc with the default properties, each with 0 violations and 1090 to 1799 states.
- A planted fault fired its property. A replay of a trace finds the first violation, then stops.
- The shell of a session holds `ANTHROPIC_API_KEY` and `TYPESAFE_API_KEY`. The live instance of `bin/verify launch` can hold them too. With both keys removed, the API answers 503 or 500, and it sends no request to a model.

## The decisions

1. **One command runs it.** `bin/verify property-run --out <folder>` launches its own instance of one client in a
   temp folder, lets Bombadil explore it for a time limit, and stops the instance at the end. It writes `run.log`,
   `run.trace`, and `api.log`, and prints one `violation:` line per property and URL. The cost: each run does one build.
2. **A run calls no model.** The command removes both keys from its env before the launch, and it never uses the live
   instance. The cost: a run sees only the wait state and the error state of an answer of Claude.
3. **A run gates no PR.** No check and no CI job starts a property run of the site. An agent runs it by hand, after
   the smoke run. A later plan decides a gate from the runs of real PRs. The cost: a violation shows only when an agent
   runs it.
4. **The properties live in `apps/site/properties/spec.ts`.** It exports the four default properties of Bombadil, the
   default actions, and one first action that keeps the passphrase `localtest`. A violation becomes one fixed test or
   one check, with the trace as the evidence, and the fix goes in through `4ag:fix`.
5. **A trace stays out of the repo.** One trace is 20 to 30 MB. The out folder of a run is a temp folder, and the
   evidence of a test is the printed output.

## What still holds

- The smoke run stays the automatic gate of `4ag:build` and `4ag:fix`. Bombadil drives Chromium only, and the smoke run tests WebKit at 390x660.
- The rules spec `e2e/property-run-rules.spec.ts` proves the command on a temp page in the project "rules". It runs one Bombadil run that stops at the first violation, not a property run of the site.
