# 14: The records name the diff run, the full run, and the lock

Spec: `.scratch/fast-loop/PRD.md`. Acceptance tests AT-41, AT-43, AT-44, AT-45, AT-46 and AT-47.

**App:** both

**What to build:** One new ADR and the glossary record the new rules. Each rule that a script holds lives in that script and its docstring, so the AGENTS.md files and the skills gain no line for it (ADR 0040). `rerun.yml` and `rebuild.yml` come under the select rule if they set the time until a PR can merge.

**Blocked by:** 05, 09, 10, 11.

**Status:** ready-for-agent

- [ ] The ADR records the diff run, the full run, the lock, the cleanup, and the reasons.
- [ ] The glossary has Diff run, Full run, and Select rule, each with one meaning.
- [ ] The AGENTS.md files and the skills gain no line for a rule that a script holds. A line that says the old behavior, such as "CI always runs every member", changes or goes. Each use of a glossary term has the glossary meaning.
- [ ] The close comment says whether `rerun.yml` and `rebuild.yml` set the time until a PR can merge. If yes, they use the select rule.
- [ ] AT-44 to AT-47 hold.

## Comments
