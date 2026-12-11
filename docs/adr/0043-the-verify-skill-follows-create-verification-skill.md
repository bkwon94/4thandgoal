# The verify skill follows create-verification-skill, with a feature map and one CLI

This ADR changes ADR 0042 in part. ADR 0042 kept the `verify` skill and its `flows.json`, and it made no second
verification skill. The `verify` skill had a flow list and a smoke run. It had no feature map, no Doctor, and no way to
drive one user action. An agent that read it cold could run a smoke run, but it could not prove one feature from each
entry point. Brian decided in the plan `.scratch/verify-feature-map/PLAN.md` to rebuild the skill to the pstack skill
`create-verification-skill`, pstack 0.15.51.

## The facts

- PR-1 of that plan added the CLI `bin/verify`. `launch` keeps one instance alive, `doctor` checks it, `browser` sends one user action per command, `run` records a terminal command, and `cleanup` stops only what the CLI started.
- The example `references/feature-map-example/` of `create-verification-skill` sets the feature entry contract: a README with five sections, and one file per feature with an H1, one paragraph, and four H2s in order.
- The pstack skill `maintain-verification-skill` keeps a feature map honest after the app changes.

## The decisions

1. **The skill is `4ag:verify`.** It moves to `.claude/plugin/skills/verify/`, beside the other 4ag skills. Its
   sections are Launch, Doctor, Drive, Evidence, Cleanup, and Helpers, as `create-verification-skill` sets. The
   cost: each reader of the old path `.claude/skills/verify/` changes in the same PR.
2. **The feature map is the source of each journey.** `features/` holds a README and one file per user-facing
   feature. The harness name of the third H2 is `verify`, so the H2 is "Driving it with verify". Each labeled bullet
   pairs one user action with an exact `bin/verify` command and the result that a user sees. A journey that the data
   cannot reach stays as written, and its reason goes in Gotchas. The cost: a change of a feature changes its
   feature file in the same PR.
3. **One CLI drives the map.** `bin/verify map check` fails on a break of the contract. `bin/verify map drive`
   runs a recipe with no agent, and skips a bullet whose condition `(Trades open)` or `(Trades closed)` differs
   from the build. `bin/verify features` lists the map. The cost: a bullet holds no step that needs judgment.
4. **The handles are a role and an accessible name.** A selector appears only where the name holds data that
   changes each week. The cost: a publish can change a name in a recipe, such as "Week 13".

## What still holds

- The smoke run and its `flows.json` stay the automatic gate of `4ag:build` and `4ag:fix`, until PR-3 of the plan.
- The evidence run and its `steps.json` files stay, until PR-4 of the plan.
- `/pstack:maintain-verification-skill` is the upkeep of the skill. No second verification skill is made.
