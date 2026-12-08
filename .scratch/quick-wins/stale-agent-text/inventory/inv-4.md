# Inventory 4: GLOSSARY.md

File: `GLOSSARY.md`, 73,056 bytes, 1,405 lines, 303 terms in 15 sections, 268 `_Avoid_` lines (12,913 bytes).
Method: a script split the file into terms. It searched `apps/`, `packages/`, and `scripts/` for each term as an identifier, and for a definition (`export`, `type`, `class`, `def`, a constant). Then I read the code for each RESTATES, ENFORCED, and STALE row below.

Facts that change the picture:
- Code cites the glossary as its source of meaning: 103 `GLOSSARY.md` references in 46 code files, such as `team_facts.py:27` ("GLOSSARY.md, \"Race group\"") and `measures.py:329`. A delete of a term breaks those pointers.
- Only 6 of 303 terms have no hit in code: Cascade, Jev tree, Game week, Pass target, Product name, Ticket branch.
- About 150 terms map to a real exported type, class, component, or constant. Most of the rest of the hits are local variable names.
- Each term has three claim kinds: the definition, the numbers or rules inside it, and the `_Avoid_` list. Claim counts below use that split.

## Per-section tables

### Site language (54 terms, 11,607 bytes). Sample of 10.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Top band holds brand mark, theme button, pill bar, menu button | RESTATES | `packages/design/site/shell/top-band.tsx:1-10` docstring and imports of `PillBar`, `MenuSheet`, `ThemeButton` |
| Page column: centered column that holds page content | RESTATES | `packages/design/site/parts/page-column.tsx:17` `PageColumn` |
| Chapter rail marks the chapter in view on desktop | RESTATES | `packages/design/site/parts/chapter-rail.tsx:30` |
| Week chip opens the strip of the weeks | RESTATES | `packages/managers/site/page/manager-hero.tsx:30` `WeekChip` |
| Tier: phone, tablet, desktop ranges | JUDGMENT CONCISE | Domain word; no single type names the three tiers |
| Chapter vs Card vs Tile word split | JUDGMENT CONCISE | Copy and naming choice; no code says it |
| Race group: In at 75%+, Bubble 25-75%, Out under 25% | RESTATES | `packages/analyzer/python/src/analyzer/team_facts.py:23` `IN_FROM, BUBBLE_FROM = 75, 25` |
| Honest miss: 3 closest Topics, logged 90 days | RESTATES | `apps/api/src/cornerstone_api/miss_log.py:3,14` `KEEP = timedelta(days=90)` |
| Route: Jev answers 8 typed questions, 10 with pages | RESTATES | `apps/api/src/cornerstone_api/ask_wording.py:176` docstring |
| `_Avoid_`: Masthead, header, nav bar, top bar, banner | ENFORCEABLE | Lint: `scripts/glossary_words.py` reads each `_Avoid_` list, fails on the word in copy strings and identifiers |

Counts for the rest (44 terms): RESTATES 20, JUDGMENT CONCISE 22, JUDGMENT VERBOSE 2. All 54 `_Avoid_` lines: ENFORCEABLE.
Note: the section intro names only "the Cornerstone Fantasy Football League". Now `clients/` holds `cpc` and `norcal`. Class: STALE in part. The Client language section covers the two clients.

### The code (10 terms, 1,932 bytes). Full.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| A part never reads a file, the env, or a route | ENFORCED (fs, env, config, loader) | `apps/site/src/component-rule.test.ts` "finds no component that reads a file, reads the env, imports the config, or imports a loader". The route part has no check: ENFORCEABLE, add `next/navigation` to `BANNED` |
| Primitive: a shadcn control under the parts | STALE | ADR 0039 (`docs/adr/0039-the-whole-site-is-built-from-ui-sdk.md`) builds the whole site from ui-sdk wrappers. `packages/design/site/ui/` holds the wrappers. `packages/design/site/ui/README.md:1` still says "shadcn primitives" too |
| A primitive knows nothing of the league | ENFORCEABLE | Test: no file in `packages/design/site/ui/` imports `@cpc/league`, `lib/data`, or a schema |
| Shell: top band, pill bar, theme button | RESTATES | `packages/design/site/shell/` folder and `top-band.tsx` |
| Loader: one build-time reader, checks the shape | RESTATES | `apps/site/src/lib/data/` loaders parse with zod |
| Only the app layer calls a loader | ENFORCED | `component-rule.test.ts` rule `components/no-loader` |
| Stage line never says a step is done | ENFORCEABLE | Test over the stage line strings in `packages/analyzer/site/`: no "done", "finished", "complete" |
| Mesh: grid art of the analyzer hero during a wait | JUDGMENT CONCISE | Name of a visual; `apps/site/e2e/analyzer-stage.spec.ts` tests it but does not define it |
| Role token: a part uses a role token where one exists | ENFORCED in part | `design/no-raw-color` and `design/no-arbitrary-value` in `.oxlintrc.json`; tests `apps/site/src/design-rule-no-raw-color.test.ts`, `design-rule-no-arbitrary-value.test.ts` |
| Scale step: a size token with no role | JUDGMENT CONCISE | Token naming word |
| Wrapper: the only file that imports one ui-sdk part | ENFORCED | `.oxlintrc.json` `no-restricted-imports` on `@ui-sdk/*`; test `apps/site/src/design-rule-ui-sdk-import.test.ts` |
| Behavior: interaction logic with no look | JUDGMENT CONCISE | Design word |
| 10 `_Avoid_` lists | ENFORCEABLE | Identifier lint over `packages/**/site` file and export names |

### The fact sheet (17 terms, 3,299 bytes). Sample of 5.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Fact: one sentence with its id and names | RESTATES | `apps/api/src/cornerstone_api/comparison.py:18` `class Fact`, `packages/league/python/src/league/models.py` |
| Blurb, Jev check, Jev answer shapes | RESTATES | `packages/league/python/src/league/models.py:693,718,725` |
| Banned word rule of a fact (under 8 words, no names) | ENFORCEABLE | Already partly checked in writer guards; a pytest on each fact template could assert it |
| Cascade | JUDGMENT CONCISE | No code hit; domain word only |
| Writer: the step that writes prose from facts | RESTATES | `apps/api/src/cornerstone_api/claude_stream.py:158` `class Writer` |

Counts for the rest (12): RESTATES 5, JUDGMENT CONCISE 7. 7 `_Avoid_` lines: ENFORCEABLE.

### The season (16 terms, 4,678 bytes). Sample of 5.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Key starter: 3 of last 4 weeks, then 2 of 3 | RESTATES | `packages/week/python/src/week/tunables.py:19-24` and `packages/midseason/python/src/midseason/injury.py:18-20` |
| Streak on the line: 3 or more in a row | RESTATES | `packages/week/python/src/week/facts_league.py:49` `STREAK_ON_THE_LINE = 3` |
| Remaining schedule: weeks N+2 to 14 | RESTATES | `apps/pipeline/src/cornerstone/season_schedule.py:13` |
| Standing: write "rose from 5th to 3rd", never "moved" | ENFORCEABLE | pytest over standing fact templates: no "moved" |
| Clinched or out: "in" in code, "In" on the page | ENFORCEABLE | Test: page strings use the capital form; Python literals use the lower form |

Counts for the rest (11): RESTATES 5, JUDGMENT CONCISE 5, JUDGMENT VERBOSE 1.

### Power rankings (16 terms, 3,272 bytes). Sample of 4.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Quality win: a win over a top-4 team | RESTATES | `packages/rankings/python/src/rankings/power_rankings.py:13` `QUALITY_TOP = 4` |
| Form streak: h2h counts 2, median counts 1 | RESTATES | `power_rankings.py:132` `_form_streak` |
| Power rank from 1 to 12 | RESTATES | Rank range follows team count; code builds it |
| Opener: code check compares its first 3 words | RESTATES | The writer guard in `packages/rankings/python/` does this check |

Counts for the rest (12): RESTATES 5, JUDGMENT CONCISE 7.

### Trades, Start or sit, The page, The platform (15 terms, 2,908 bytes)

Counts: RESTATES 6 (for example `Swap`, `WeekLineup` in `apps/api/src/cornerstone_api/`, `Provider`, `Bundle` in `packages/league/python/src/league/`), JUDGMENT CONCISE 8, ENFORCEABLE 0. "Game week" has no code hit.

### The analyzer (52 terms, 14,889 bytes). Sample of 10.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Rate limit: 5 per minute, 20 per day | RESTATES | `packages/analyzer/python/src/analyzer/tunables.py:57,60` |
| Trade block: at most 3 players | RESTATES | `packages/analyzer/site/form/trade-block.tsx:19` `BLOCK_MAX = 3` |
| Shortlist holds 10 offers | RESTATES | `packages/analyzer/python/src/analyzer/finder_search.py:48` `SHORTLIST_KEEP = 10` |
| Bullets: 3 to 5; finder 2 to 4 | RESTATES | `advisor.py:36` and `finder_pick.py:61` `MIN_BULLETS, MAX_BULLETS` |
| In progress: under 4 h 30 min past kickoff | RESTATES | `packages/league/python/src/league/tunables.py:47` `IN_PROGRESS_MINUTES` |
| Superstar: top 8 trade values | RESTATES | `tunables.py:15` `SUPERSTAR_RANK = 8` |
| Handcuff: 25% carry share is no handcuff | RESTATES | `tunables.py:45` `HANDCUFF_CARRY_SHARE = 25` |
| The line: 36 at RB and WR, 24 at QB and TE | JUDGMENT CONCISE | No literal constant found by rg; the value looks derived. Check by hand before a delete |
| Lean, Case, Fairness, Mark types | RESTATES | `packages/analyzer/site/lib/analyze-types.ts:13-20` |
| Line and hole: never "replacement", "tier", "floor", "gap" | ENFORCED | `apps/pipeline/tests/test_measures.py` `test_no_roster_fit_reason_uses_replacement_tier_floor_or_gap` (`FIT_BANNED`) |

Counts for the rest (42): RESTATES 16, JUDGMENT CONCISE 18, JUDGMENT VERBOSE 8. 44 other `_Avoid_` lines: ENFORCEABLE.

### Player data from nflverse (12 terms, 2,487 bytes). Sample of 3.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Neutral pass rate: score within 7 | RESTATES | `packages/league/python/src/league/nflverse_usage.py:22` `NEUTRAL_SCORE = 7` |
| Lucky or Unlucky award: at least 5 points | RESTATES | `packages/week/python/src/week/facts_nflverse.py:16` `EXPECTED_AWARD_FLOOR = 5.0` |
| WOPR: 1.5 x target share + 0.7 x air yards | RESTATES | `tunables.py:34` comment; `snapshot.py` reads the nflverse value |

Counts for the rest (9): RESTATES 5, JUDGMENT CONCISE 4.

### The waiver page (30 terms, 9,241 bytes). Sample of 4.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Need share 0.35, covered 0.12 | RESTATES | `packages/waiver/python/src/waiver/tunables.py:23` `NEED_SHARE` |
| Each bucket needs ROS projection above 0 | ENFORCEABLE | Property test in `packages/waiver/python/tests`: every bucket player has projection > 0 |
| Board score: weighted sum of three 0-1 scores | RESTATES | `packages/waiver/python/src/waiver/board.py:41` |
| Research claim: 7 days, no URL is dropped | RESTATES | `packages/league/python/src/league/models.py:481` and its reader |

Counts for the rest (26): RESTATES 8, JUDGMENT CONCISE 10, JUDGMENT VERBOSE 8. 30 `_Avoid_` lines: ENFORCEABLE.

### The midseason report (34 terms, 7,824 bytes). Sample of 4.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Injury toll and Key starter rule | RESTATES | `packages/midseason/python/src/midseason/injury.py:46,59` |
| Position top 10: 10 players by points | RESTATES | `packages/midseason/python/src/midseason/top10.py:43` |
| Callout names the next team after 3 headlines | RESTATES | `packages/midseason/python/src/midseason/spread.py:60` `spread_rule` |
| Schedule luck: h2h wins minus All-play wins | RESTATES | `packages/midseason/python/src/midseason/luck.py:135` |

Counts for the rest (30): RESTATES 16, JUDGMENT CONCISE 12, JUDGMENT VERBOSE 2. 34 `_Avoid_` lines: ENFORCEABLE.

### Client language (24 terms, 5,797 bytes). Sample of 3.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Base role and Derived role of the brand | RESTATES | `packages/design/site/brand/brand.ts:18,36` |
| League settings shape | RESTATES | `packages/league/python/src/league/league_settings.py:50` |
| Product name | JUDGMENT CONCISE | No code hit |

Counts for the rest (21): RESTATES 6, JUDGMENT CONCISE 15. 24 `_Avoid_` lines: ENFORCEABLE.

### Workflow (23 terms, 4,412 bytes). Full in short form.

| claim | class | evidence or check sketch |
| --- | --- | --- |
| Map, Fog, Decision ticket, Spec, Acceptance test, Evidence | JUDGMENT CONCISE | Process words; no code defines them |
| Spec branch and Ticket branch names | ENFORCEABLE | Script in `scripts/`: branch name matches `<slug>` or `<slug>-<NN>` in the 4ag skills |
| Record branch: no agent commits on it | ENFORCEABLE | prek hook: fail a commit when `git branch --show-current` is `main`, unless the publish paths alone are staged |
| Test verdict: PASS, FAIL, or BLOCKED only | ENFORCED | `scripts/verdict.py` and `scripts/test_verdict.py`; `.github/workflows/verdict.yml` |
| Judge, Evidence flag | JUDGMENT CONCISE | Role words |
| Queue is the Todoist project `4thandgoal` | RESTATES | `scripts/queue.py:20` `PROJECT = "4thandgoal"` |
| Merge sweep at the start of each `4ag` skill | RESTATES | All 8 `.claude/plugin/skills/*/SKILL.md` start with `python3 scripts/queue.py sweep`. ENFORCEABLE: `scripts/test_skill_smoke.py` could assert the line |
| Quick run: up to five items of one kind | ENFORCEABLE | Test on the quick file parser: at most 5 items, one kind |
| Bug must show red before the fix | JUDGMENT CONCISE | Agent process |
| Flaky test: never a retry | ENFORCED | `scripts/retry_rule.py`, `scripts/test_retry_rule.py` |
| Wait task, Done condition, Smoke run, Flow list, Retro | JUDGMENT CONCISE | Process words |
| 23 `_Avoid_` lists | ENFORCEABLE | Same `_Avoid_` lint over `.scratch/` and skill text |

## Totals

Claim counts are rough. Each term gives one definition claim, and each `_Avoid_` line gives one claim. Numbers and hard rules inside a definition count as extra claims.

| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT (concise / verbose) | STALE | delete could remove |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GLOSSARY.md | 73,056 | about 145 | 7 | about 285 (268 `_Avoid_` + 17 rules) | about 140 / 21 | 2 | about 30% (22 KB) |

How the 30% adds up:
- The `_Avoid_` lines are 12.9 KB (18%). Move them to a data file that a lint reads, then delete them from the glossary.
- The numbers that restate a constant in a `tunables.py` or a type are about 6 KB (8%). Keep the term, cut the number, and name the constant.
- The definitions that only restate a component or a type are about 3 KB (4%).
- Keep each domain definition. Code cites it 103 times, and it is the source of meaning for a person and an agent.

## Top 10 ENFORCEABLE claims with the best value

1. `_Avoid_` lists (268 lines). Sketch: `scripts/glossary_words.py` parses each `_Avoid_` line. It fails on a banned word in site copy strings, in fact templates, and in exported names. Shrinks: GLOSSARY.md by 12.9 KB.
2. Record branch: no agent commits on `main`. Sketch: a prek hook fails a commit on `main` unless only `clients/<slug>/{published,data,build}/<season>/` is staged. Shrinks: GLOSSARY.md, AGENTS.md "The flow" step 1.
3. Primitive knows nothing of the league. Sketch: add `packages/design/site/ui/**` to `component-rule.test.ts` with a ban on league packages and `lib/data`. Shrinks: GLOSSARY.md "The code".
4. Part never reads a route. Sketch: add `next/navigation` and `next/router` to `BANNED` in `apps/site/src/component-rule.test.ts`. Shrinks: GLOSSARY.md "Part".
5. Numbers in a definition equal the code constant. Sketch: a pytest maps each term to its constant, such as "Race group" to `IN_FROM`, and asserts the glossary text holds the same value. Better: delete the number and name the constant. Shrinks: about 6 KB.
6. Stage line never says a step is done. Sketch: a bun test over the stage line strings fails on "done", "finished", "complete". Shrinks: GLOSSARY.md "Stage line".
7. Merge sweep starts each `4ag` skill. Sketch: `scripts/test_skill_smoke.py` asserts each `SKILL.md` holds `python3 scripts/queue.py sweep`. Shrinks: GLOSSARY.md "Merge sweep" and the skill prose about it.
8. Quick run holds up to five items of one kind. Sketch: a script test of the quick file parser rejects 6 items or mixed kinds. Shrinks: GLOSSARY.md "Quick run", AGENTS.md quick line.
9. Spec branch and Ticket branch names. Sketch: a script check that the branch name matches `^<slug>(-\d{2})?$` for a feature in `.scratch/`. Shrinks: GLOSSARY.md "Spec branch", "Ticket branch".
10. Each waiver bucket player has projection above 0. Sketch: a hypothesis test in `packages/waiver/python/tests` over each bucket. Shrinks: four repeated sentences in "The waiver page".

STALE items to fix now:
- "Primitive" says "a shadcn control". ADR 0039 makes ui-sdk wrappers the source. `packages/design/site/ui/README.md:1` has the same stale text.
- The "Site language" intro names one league. `clients/` holds two.
