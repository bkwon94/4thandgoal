# 14: The records name the diff run, the full run, and the lock

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-41, AT-43, AT-44, AT-45, AT-46 and AT-47.

**App:** both

**What to build:** One new ADR and the glossary record the new rules. Each rule that a script holds lives in that script and its docstring, so the AGENTS.md files and the skills gain no line for it (ADR 0040). `rerun.yml` and `rebuild.yml` come under the select rule if they set the time until a PR can merge.

**Blocked by:** 05, 09, 10, 11.

**Status:** done

- [x] The ADR records the diff run, the full run, the lock, the cleanup, and the reasons.
- [x] The glossary has Diff run, Full run, and Select rule, each with one meaning.
- [x] The AGENTS.md files and the skills gain no line for a rule that a script holds. A line that says the old behavior, such as "CI always runs every member", changes or goes. Each use of a glossary term has the glossary meaning.
- [x] The close comment says whether `rerun.yml` and `rebuild.yml` set the time until a PR can merge. If yes, they use the select rule.
- [x] AT-44 to AT-47 hold.

## Comments

### Close comment (ticket 14, 2026-12-09)

- The ADR is `docs/adr/0041-a-pr-gets-a-diff-run-and-the-full-run-gates-the-deploy.md`. It records the select rule, the diff run, the full run, the soft block, the lock, the cleanup, the sparse checkout, and the reasons.
- `GLOSSARY.md` already holds Diff run, Full run, and Select rule, one entry each.
- Old lines changed: `implement/build.md`, `implement/pr.md`, and `review/SKILL.md` said that `Check` on a PR runs the full check. They now say the diff run. `implement/evidence.md` names the local `make check`, not "the full check". `apps/site/AGENTS.md` said that CI runs both site halves on each pull request. No skill and no AGENTS.md file gained a line for a rule that a script holds.
- `rerun.yml` and `rebuild.yml` set the time until a PR can merge. Both run on each PR to `main`, and `gh pr checks --watch` in the skills waits on them. Only `verdict` is a required check, so neither blocks a merge by itself. On 15 recent PRs, `Rerun` took 37 to 184 s and `Rebuild` took 86 to 162 s. Two full checkouts took about 60 to 75 s before `Rebuild` read the scope, so a records-only PR waited about 75 s, over the ceiling of 30 s.
- Fix: each workflow has a first job `select`. It checks out the merge commit at depth 2 and only `scripts/scope.py` and the scripts of `main`, then runs `scope.py HEAD^1 HEAD`. The heavy job runs only when the scope selects it. `scope.py` gives the records line of the select rule, because `scripts/select_rule.py` calls it. `scripts/test_ci_side_select.py` holds the shape.
- AT-44: `python3 scripts/retry_rule.py` exits 0. AT-45: each `runs-on` is `ubuntu-latest`, and no line names Land. AT-46: the one `schedule` trigger is `refresh.yml`, a Fly ping that runs no test, and no workflow reverts a commit. AT-47: no workflow runs a site evidence run, and `git merge-base --is-ancestor 7c0c71ae HEAD` exits 0.
- Not proven here: a real CI run of the new `select` jobs. The time of a records-only PR needs a real PR after the push.

2026-12-10: Closes with the squash merge of the spec PR.
