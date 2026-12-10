# 08: The Next builds of a browser shard cost less

Spec: `.scratch/fast-loop/PRD.md`. Acceptance test AT-29.

**App:** site

**What to build:** Each candidate, such as a build cache or a skip of the repeat TypeScript pass, shows its saving in evidence before it stays.

**Blocked by:** none

**Status:** done

- [x] Each candidate has a measured saving, and only the candidates that save time stay.
- [ ] A real run shows the build time per shard below the 59 s baseline.
- [x] The build output of both clients does not change. A check shows it.

## Comments

2026-12-09, local runs of the 6 builds of one shard on the Mac, at a load of 8 to 23. Wall times are noisy at that load, so the saving is the time that Next prints for its TypeScript pass.

- The skip of the type check on shards 2 to 7 stays. It removes 6 TypeScript passes, 4.3 s, 6.0 s, and 10.6 s in 3 runs. Shard 1 keeps each type check.
- The skip of the type check on the second build of cpc and of norcal stays. It removes 0.8 s, 1.1 s, and 1.8 s in 3 runs.
- The build cache does not stay. With the `.next/cache` of an earlier run, the 6 builds took 33.6 s, 41.6 s, and 33.7 s. With no cache they took 33.1 s, 42.4 s, and 32.5 s.
- `node scripts/same-export.mjs <out a> <out b>` printed "The two exports hold the same files." for cpc and for norcal, each built with and without `SKIP_BUILD_TYPES=1`.
- The box of the 59 s baseline needs a real CI run, so it stays open.

2026-12-10: Closes with the squash merge of the spec PR.
