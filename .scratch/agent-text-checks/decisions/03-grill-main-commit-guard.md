# 03: How does the main commit guard tell an agent from Brian?

Map: `.scratch/agent-text-checks/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

Candidate 9 of `inv-1.md` is a prek hook step that fails a commit on `main`, except for the publish paths. A hook sees only the branch and the staged paths. It cannot see who commits. Does the guard also stop Brian, does an environment variable open it, or does the guard check only the harness? The spec needs the rule before it can delete step 1 of the flow in the root `AGENTS.md`.

## Decision

Brian decided on 2026-12-08: the guard stops each commit on `main`, from an agent or from Brian. It does not try to tell them apart.

1. A step of the prek hook reads the branch and the staged paths. It fails a commit when the branch is `main`.
2. The one exception is a commit whose staged paths all sit in the three publish folders of ADR 0019: `clients/<slug>/published/<season>/`, `clients/<slug>/data/<season>/`, and `clients/<slug>/build/<season>/`. The guard uses the same path list as the rule `publish/scope`.
3. No environment variable and no flag opens the guard.
4. The failure line gives the fix: make a branch, and open a PR.

The reasons. Each commit on `main` from 2026-11-08 to 2026-12-08 is a squash merge of a PR or a commit of `publish`, so Brian needs no switch. An agent can set a variable, so a switch for Brian is also a switch for the agent. A check of the harness fails in reverse, because `publish` can run inside a harness shell. A hook sees only the branch and the staged paths, so the rule uses only those.

The facts behind it. The GitHub ruleset `main` guards the push, and nothing guards a local commit. A local commit on `main` stops the fast-forward of the main checkout, and the 4ag skills load from that checkout. A fast-forward pull makes no commit, so the guard never stops it.

Notes for the spec. ADR 0019 says that no agent commits on `main`. The guard is stricter, so decision ticket 07 covers a line in the ADR. The comment "No hook guards main" in `.codex/config.toml` becomes false and changes in the same ticket as the guard.
