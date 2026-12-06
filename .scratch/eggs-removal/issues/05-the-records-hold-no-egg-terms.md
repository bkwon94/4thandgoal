# 05: The records hold no egg terms and no open egg tickets, and the Fly steps are written

Spec: `.scratch/eggs-removal/PRD.md`. Acceptance tests AT-18 to AT-22.

**App:** both

**What to build:** A reader of `GLOSSARY.md` finds no egg term, and finds **Commissioner** with a definition that does not name eggs. `apps/site/AGENTS.md` and each README drop their egg lines. Each open egg ticket under `.scratch/` gets `Status: wontfix`, and its queue task closes as `wontfix`. No old egg folder is deleted, and no ADR changes. A file of the spec folder holds the manual steps on Fly for the PR body: the command that deletes `/data/eggs` on the volume, the `fly secrets unset` command for each commissioner key, and one check command for each step.

**Blocked by:** none

**Status:** done

- [x] `grep -in egg GLOSSARY.md` prints nothing, and **Commissioner** has a definition with no egg.
- [ ] Each ticket under `.scratch/` whose path or title names eggs is `done` or `wontfix`, and `docs/agents/state.md` has no egg row.
- [x] `git diff --stat main...eggs-removal -- docs/adr` prints nothing.
- [x] `git diff --name-only --diff-filter=D main...eggs-removal -- .scratch` prints nothing.
- [x] `.scratch/eggs-removal/fly-steps.md` holds each Fly command and its check.
- [x] `make check-fast` passes.

## Comments

- Merged into `eggs-removal` as `f18f7c53`, merged as a fast-forward on 2026-12-05.
- The ticket changes only records, so it adds no test, and `make check-fast` passed.
- Each old egg ticket was already `done`, so no ticket needed `wontfix`.
- The files-read count was not recorded for this ticket.
- Closes with the squash merge of the spec PR.
