# Fast loop: map

App: both. The change also touches `apps/api/`, `scripts/`, the `Makefile`, `.github/workflows/`, the prek hook, and the `4ag` skills.
Spec branch: `fast-loop`.

## DESTINATION

One spec that makes the Mac do much less work for each test run, and that makes free CI as fast as it can be. A PR with code changes gets a green diff run in 180 s or less, and the other ceilings in decision 01 also pass.

## DECISIONS SO FAR

- The destination: free runners only, one spec for both clocks, five ceilings plus a stretch goal, a diff run on each PR, a full run on main that gates the deploy, and three new glossary terms. `decisions/01-grill-destination.md`.
- The baselines: the hook takes 68 s on any site or `.scratch` change, because it runs all 2060 site tests. One evidence run takes under 31 s and grows no swap. `decisions/02-research-local-baselines.md`.
- The evidence files stay on `main`. Each CI job and each agent worktree uses a sparse checkout that drops the evidence of other features. `decisions/05-grill-evidence-files.md`.

## NOT YET SPECIFIED

- How does the select rule map paths to tests, and what does it miss? `decisions/03-research-select-rule.md`.
- Which CI levers save the most, measured on the main of today? `decisions/04-research-ci-levers.md`.
- What happens when the full run on main is red? `decisions/06-grill-red-full-run.md`.
- Do the agent evidence runs move to a GitHub job, or stay local and run lighter? `decisions/07-grill-evidence-runs.md`.
- What limits the idle weight of the Mac? `decisions/08-grill-idle-weight.md`.
- The hand-off to the spec. `decisions/09-spec-hand-off.md`.

## OUT OF SCOPE

- Paid larger runners. Brian chose free only.
- A self-hosted runner. The Mac has too few cores, and it would add load to the Mac.
- A rewrite of the history to remove the old evidence files. It needs a force push to `main`.
- A move of tests to a nightly run. Brian chose a full run on each push to main instead.
