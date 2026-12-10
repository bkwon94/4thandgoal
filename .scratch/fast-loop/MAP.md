# Fast loop: map

App: both. The change also touches `apps/api/`, `scripts/`, the `Makefile`, `.github/workflows/`, the prek hook, and the `4ag` skills.
Spec branch: `fast-loop`.

## DESTINATION

One spec that makes the Mac do much less work for each test run, and that makes free CI as fast as it can be. A PR with code changes gets a green diff run in 180 s or less, and the other ceilings in decision 01 also pass.

## DECISIONS SO FAR

- The destination: free runners only, one spec for both clocks, five ceilings plus a stretch goal, a diff run on each PR, a full run on main that gates the deploy, and three new glossary terms. `decisions/01-grill-destination.md`.
- The baselines: the hook takes 68 s on any site or `.scratch` change, because it runs all 2060 site tests. One evidence run takes under 31 s and grows no swap. `decisions/02-research-local-baselines.md`.
- The select rule: the member map plus Bun `--changed`, with a list of paths that force the full set. Two rules disagree on `GLOSSARY.md`, and the member graph misses `apps/pipeline/tests/fakes.py`. `decisions/03-research-select-rule.md`.
- The CI levers: the sparse checkout first, then the skip of a records-only PR, the api shards, and the slow pipeline test. The full run has a floor of about 250 s. The 5 min ceiling from merge to live needs the deploy build beside the full run. `decisions/04-research-ci-levers.md`.
- A red full run: the next `4ag` skill stops and offers a Bug run, the deploy waits for green, and a PR can still merge. A `publish` push gets a select-rule run, not a full run. `decisions/06-grill-red-full-run.md`.
- The evidence runs stay on the Mac. Each run is lighter, and a lock with a logged wait caps the runs at the same time. `decisions/07-grill-evidence-runs.md`.
- One lock with 2 slots caps every heavy run on the Mac, and each run cleans up all that it started. `decisions/08-grill-idle-weight.md`.
- Land is not used for now. Its free Action works only in CI, and it is a closed binary, 9 days old. The spec builds only the select rule of ticket 03. `decisions/10-research-land.md`.
- The spec is `PRD.md`, approved 2026-11-29. The deploy build runs beside the full run. `decisions/09-spec-hand-off.md`.
- The evidence files stay on `main`. Each CI job and each agent worktree uses a sparse checkout that drops the evidence of other features. `decisions/05-grill-evidence-files.md`.

## NOT YET SPECIFIED

None.

## OUT OF SCOPE

- Paid larger runners. Brian chose free only.
- A self-hosted runner. The Mac has too few cores, and it would add load to the Mac.
- A rewrite of the history to remove the old evidence files. It needs a force push to `main`.
- A move of the evidence runs to a GitHub job. Each round would be slower, and its jobs would slow `Check`.
- Land: its merge flow breaks ADR 0019, its runners cost money, and Brian chose not to use its free Action for now. A later spec can try the Action when it is more mature.
- A move of tests to a nightly run. Brian chose a full run on each push to main instead.

This line is a throwaway change for the fast-loop evidence, AT-14 run 2.
