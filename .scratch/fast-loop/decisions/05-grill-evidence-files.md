# 05: Where the evidence PNG files live

Map: `.scratch/fast-loop/MAP.md`.

**Kind:** grill

**Blocked by:** none

**Status:** done

## Question

The evidence PNG files make up most of the 847 MB in `.scratch`, and each job checks them out. Choose one:

1. a sparse checkout in each job that drops `/.scratch/*/evidence/`. The record rule does not change.
2. a delete of the evidence files from `main` when a spec closes. The PR history keeps them. This changes the record rule.

The local clone and each worktree also pay for these files.

## Decision

Brian chose option 2 on 2026-11-28. The evidence files stay on `main`, so the record rule does not change.

1. Each CI job uses a sparse checkout with `filter: blob:none`, and the checkout drops `/.scratch/*/evidence/`. CI then fetches no evidence file.
2. Each agent worktree also uses a sparse checkout. It drops the evidence folders of every feature except its own.

The reasons:

- `.scratch` is 1.3 GB on 2026-11-28, and it holds 7,351 evidence files. Each job and each new worktree checks out all of it.
- No CI test reads a real file under `.scratch/*/evidence/`. `apps/pipeline/tests/test_evidence_flags.py` builds its own fixtures. `apps/site/e2e/evidence.ts` reads only the evidence folder of the feature that the agent builds. The tracker and README rules read only markdown files.
- A delete from `main` saves less than it seems to. The `.git` folder is also 1.3 GB, because the history keeps each file.
- A rewrite of the history would make `.git` smaller. It needs a force push to `main`, so it is out of scope.

The spec must prove that no test or skill reads an evidence file of another feature.
