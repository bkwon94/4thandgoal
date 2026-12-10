# Read audit of agent text, 4thandgoal logs
Script: /private/tmp/claude-503/s/750970200161/scratchpad/inv6.py (run with python3 -I). Raw data: /private/tmp/claude-503/s/750970200161/scratchpad/inv6.json.

## Scope
- Sessions: 1113 jsonl files. 159 are main sessions. 954 are subagent logs.
- Date range: 2026-10-29 to 2026-12-08.
- Folders: 8, the main repo and 7 worktree or scratch folders. No folder holds the name "cornerstone".
- "Sessions" below means jsonl files, so a subagent counts as one.
- AGENTS.md and CLAUDE.md load in the system prompt. A Read of them is extra. Counts for them show re-reads only.
- Method limit: shell reads are matched by regex for cat, head, tail, less, bat, sed on .md paths. Some reads may be missed.

## Top 30 by sessions that opened the file
| Sessions | File |
|---|---|
| 190 | apps/site/AGENTS.md |
| 130 | GLOSSARY.md |
| 108 | .claude/plugin/skills/quick/format.md |
| 89 | docs/agents/issue-tracker.md |
| 80 | .claude/plugin/skills/implement/evidence.md |
| 55 | .claude/plugin/skills/implement/build.md |
| 55 | apps/pipeline/AGENTS.md |
| 54 | AGENTS.md |
| 53 | docs/agents/state.md |
| 46 | packages/design/site/ui/README.md |
| 38 | .claude/plugin/skills/quick/judge.md |
| 34 | .claude/plugin/skills/implement/judge.md |
| 32 | .claude/plugin/skills/plan/formats.md |
| 31 | .claude/plugin/skills/implement/pr.md |
| 29 | .claude/plugin/skills/to-acceptance/format.md |
| 25 | .claude/plugin/skills/plan/build-out.md |
| 22 | packages/sim/README.md |
| 20 | .claude/plugin/skills/quick/SKILL.md |
| 19 | docs/adr/0033-a-quick-run-skips-the-spec-flow.md |
| 18 | .claude/skills/verify/SKILL.md |
| 18 | docs/adr/README.md |
| 18 | packages/sim/site/fixtures/README.md |
| 15 | .claude/plugin/skills/implement/SKILL.md |
| 15 | packages/design/site/parts/README.md |
| 14 | packages/analyzer/site/form/README.md |
| 12 | docs/agents/codex.md |
| 11 | apps/api/src/cornerstone_api/README.md |
| 11 | docs/adr/0035-each-ui-sdk-part-has-one-wrapper.md |
| 11 | packages/sim/site/page/README.md |
| 10 | .claude/plugin/skills/review/SKILL.md |

Other .md files opened often: apps/site/CLAUDE.md 115, EVIDENCE.md 50, ACCEPTANCE.md 50, apps/pipeline/CLAUDE.md 50, apps/api/CLAUDE.md 45, apps/api/AGENTS.md 36, CLAUDE.md 25.
SKILL.md files load through the Skill tool, so their Read counts are low by design.

## Zero opens (27 of 129 tracked files in the list)
- READMEs (13): apps/pipeline/src/cornerstone/README.md, apps/pipeline/src/cornerstone/sheet/README.md, apps/site/src/lib/data/README.md, packages/design/site/format/README.md, packages/league/python/src/league/provider/README.md, packages/managers/site/fixtures/README.md, packages/managers/site/schema/README.md, packages/midseason/site/act-three/README.md, packages/rankings/site/fixtures/README.md, packages/rankings/site/schema/README.md, packages/sim/site/lib/README.md, packages/week/python/src/week/sheet/README.md, packages/week/site/schema/README.md.
- ADRs (14): 0001, 0002, 0005, 0006, 0007, 0008, 0009, 0010, 0011, 0017, 0018, 0020, 0022, 0027.
- No skill file and no docs/agents file has zero opens.

## Skill tool calls (calls, sessions)
- tdd 286 (212); apple-design 145 (90); transitions-dev 137 (96); make-interfaces-feel-better 91 (54); emil-design-eng 87 (49).
- mattpocock-skills:diagnosing-bugs 86 (63); mattpocock-skills:tdd 85 (69); grilling 77 (31); domain-modeling 77 (31); ui-sdk 74 (55).
- typesafe:typesafe-ai 72 (46); polish 70 (62); animate 69 (43); critique 58 (54); mattpocock-skills:research 47 (32).
- transitions-polish 42; to-tickets 38; to-spec 34; prototype 30; code-review 27; 4ag:to-acceptance 22; mattpocock-skills:prototype 21.
- 4ag:to-tickets 20; resolving-merge-conflicts 20; 4ag:to-spec 19; mattpocock-skills:grilling 19; mattpocock-skills:domain-modeling 17.
- claude-api 13; superpowers:systematic-debugging 13; mattpocock-skills:writing-for-agents 11; 4ag:quick 10; handoff 9; cpc:plan 9.
- 4ag:plan 7; verify 7; ai:building-pydantic-ai-agents 7; clarify 5; cpc:to-acceptance 6; cpc:implement 4; cpc:to-spec 4; cpc:to-tickets 4; rex 4; todoist-cli 4; frontend-design 4; agent-browser 3; ste 2.
- One call each: 4ag:implement, design, break-ui, mattpocock-skills:grill-with-docs, mattpocock-skills:code-review, anthropic-skills:skill-creator.
- The cpc:* names are the old plugin name. 4ag:review has no Skill call.
