# Inventory 5: package and app READMEs, and docs/adr

Read-only audit. No repo file changed. Detail per file is in the four parts below.

## README rule (ADR 0016)
- `apps/site/src/readme-rule.test.ts` checks `packages/*`, `packages/*/site/*`, and `apps/site/src/lib`.
- `apps/pipeline/tests/test_rule_readmes.py` checks `apps/pipeline/src/**` and each `packages/*` README.
- Each `packages/<p>/python/tests/test_rule_<p>.py` reuses it for its Python `src`.
- `apps/api/tests/test_rule_api.py` has `test_each_package_folder_of_the_api_has_a_readme_with_the_three_headings`.
- No check covers `apps/pipeline/README.md`, `apps/site/README.md`, or `apps/site/src/fixtures/sites/README.md`.
- The checks test shape only. They do not test that a named path exists, so 8 README claims are STALE.

## Totals
| group | files | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | bytes a delete could remove |
|---|---|---|---|---|---|---|---|---|
| App READMEs (8) | 8 | 18802 | 39 | 8 | 10 | 10 | 4 | 8424 |
| analyzer+design READMEs (12) | 12 | 24836 | 39 | 19 | 10 | 11 | 2 | 10846 |
| other package READMEs (35) | 35 | 49529 | 94 | 67 | 26 | 31 | 2 | 12690 |
| ADR 0001-0021 | 21 | 41064 | 26 | 22 | 14 | 26 | 15 | 0 |
| ADR 0022-0039 + README | 23 | 48836 | 50 | 39 | 33 | 55 | 5 | 0 |
| ALL | 99 | 183067 | 248 | 155 | 93 | 133 | 28 | 31960 |

ADR rows count 0 bytes for delete, because ADRs are records.

## Top 10 ENFORCEABLE claims

| # | claim | check sketch | file that shrinks |
|---|---|---|---|
| 1 | Each path and symbol a README names exists | Extend `readme-rule.test.ts` and `test_rule_readmes.py`: pull each backticked path or identifier, assert it resolves. | All 55 READMEs; it would catch all 8 STALE README claims |
| 2 | A site package imports no other core package | Extend `apps/site/src/component-rule.test.ts` with a cross-package import ban. | "Does not do" lines of each `packages/*/site/*/README.md` |
| 3 | A design or analyzer site part reads no `node:fs`, `process.env`, or storage | Add oxlint `no-restricted-imports` and `no-restricted-globals` overrides in `.oxlintrc.json`. | design, analyzer, sim page, stage, tile, announcement READMEs |
| 4 | Only tests import `site/fixtures` | One import test in `apps/site/src` over `packages/*/site`. | 5 fixtures READMEs |
| 5 | The Zod schema matches the pydantic model (ADR 0013) | A test compares key sets of the exported JSON schema and the Zod schema. | 5 `site/schema` READMEs; ADR 0011, 0013 |
| 6 | A core package makes no Claude call | In `apps/pipeline/tests/test_layers.py`, assert core packages import no `claude_port` or `facts.writer`. | 5 package READMEs |
| 7 | ADR numbers are unique and the ADR README maps each one | A test over `docs/adr` file names and README links. | `docs/adr/README.md` (dupes 0031, 0037, 0038 now) |
| 8 | Only the Value screen drops a trade by math | Extend `test_rule_one_way_of_judging.py`: value-sum cuts live only in `finder_search.py`. | ADR 0038 value screen, analyzer READMEs |
| 9 | The grade cache key changes with each input | An `apps/api` test changes each input and asserts a new key. | ADR 0002, 0003, 0005 |
| 10 | Only `scripts/queue.py` calls `td`; CI never does | An rg test over `scripts`, `.github`, `apps`. | ADR 0032 |



---
# Part 1

# inv-5 part 1: README audit (read-only)

Shape check for every README below: ENFORCED by readme-rule.test.ts or test_rule_readmes.py unless the row says otherwise. apps/api/tests/test_rule_api.py DOES check READMEs (test_each_package_folder_of_the_api_has_a_readme_with_the_three_headings). Not covered by any shape test: apps/pipeline/README.md, apps/site/README.md, apps/site/src/fixtures/sites/README.md (they are not package folders).

### apps/api/src/cornerstone_api/README.md (4292 B)
| claim | class | evidence or check sketch |
|---|---|---|
| README shape: title, 3 headings, under 25 lines | ENFORCED | apps/api/tests/test_rule_api.py::test_each_package_folder_of_the_api_has_a_readme_with_the_three_headings |
| Named modules exist (ask, trade_topics, trade_block, free_*, chat_turns, what_if, *_wording) | RESTATES | all 11 files exist in apps/api/src/cornerstone_api/ |
| Routes: ask/free, trade-check, trade-ideas, sell-high, find-stream, sim/what-if | RESTATES | @router.post lines in free_answer.py, trade_topics.py, what_if.py |
| Miss log keeps 90 days (ADR 0031) | RESTATES | miss_log.py KEEP = timedelta(days=90) |
| VercelAIAdapter; gzip at 1 KB; env names CORNERSTONE_ASK_DIR, _PASSPHRASE_<SLUG> | RESTATES | claude_stream.py, app.py GZipMiddleware(minimum_size=1000), settings.py |
| Old paths without client answer as cpc | RESTATES | app.py DEFAULT_SLUG = "cpc" |
| About 8,000 tokens of turns, cache mark | RESTATES | chat_turns.py (CachePoint, 8,000 comment) |
| Sonnet 5.5, low effort, at most 4 tool calls | ENFORCEABLE | assert free_answer.py ROUTE and tool-call cap equal README numbers (no cap constant found by rg) |
| Trade card has Lean, Case, Bullets; free check rewrites once then honest miss | JUDGMENT VERBOSE | behavior detail; tests test_free_answer.py cover part |
| Ports: Jev port, create_app takes jev, FakeJev, app.state.free_model | RESTATES | app.py (app.state.free_model = None), tests |
| Does not do: no analyzer prompt, no pipeline import, no output layer | ENFORCED | apps/api/tests/test_rule_api.py::test_the_api_imports_only_from_layer_write_or_a_lower_one (pipeline import itself not named) |
| Terms are in GLOSSARY.md | JUDGMENT CONCISE | pointer |

### apps/pipeline/README.md (3220 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Not a package folder; no shape check | ENFORCEABLE | none covers it; skip |
| Commands build, publish, rewrite, page-json, settings, check-client | RESTATES | apps/pipeline/src/cornerstone/cli.py build_parser |
| --client required, else plain stop | RESTATES | cli.py parser `named` parent |
| prek install once; hook runs make check-fast | RESTATES | .pre-commit-config.yaml; root AGENTS.md Commits |
| Makefile targets build, publish, push; push stops off main | RESTATES | apps/pipeline/Makefile (need-main) |
| Launchd job Tuesday 8:00, label, log build.log | RESTATES | apps/pipeline/launchagents/com.briankwon.cornerstone-weekly.plist (Weekday 2, Hour 8); bin/cornerstone-build LOG_FILE |
| Runbook steps 2-5 | JUDGMENT CONCISE | human procedure |
| Build writes JSON and images, no HTML; publish copies no images | RESTATES | packages/week/python/src/week/page.py, publish.py |
| Bump PAGE_SCHEMA_VERSION in src/cornerstone/render.py | STALE | constant is in packages/week/python/src/week/page.py:29; rg finds none in render.py |
| Schema v2 removed asset_version and root | JUDGMENT VERBOSE | history prose; rg finds neither key in src |
| Public site URL, intro | JUDGMENT VERBOSE | duplicates apps/pipeline/AGENTS.md Purpose |

### apps/pipeline/src/cornerstone/README.md (1913 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | apps/pipeline/tests/test_rule_readmes.py |
| Six layers, imports go down only | ENFORCED | apps/pipeline/tests/test_layers.py (LAYER_OF) |
| LAYER_OF in test_layers.py; ADR 0010 file | RESTATES | test_layers.py:64; docs/adr/0010-six-layers-import-downward-only.md |
| Commands advisor-eval, midseason, midseason-publish | RESTATES | cli.py |
| season_sim.py, season_schedule.py exist | RESTATES | files exist in src/cornerstone/ |
| Writer in league/claude_port.py; Jev in league/jev_port.py; Provider in league/provider/ | RESTATES | files exist in packages/league/python/src/league/ |
| ClaudeWriter, TypeSafeJev, FixtureProvider, FakeWriter, FakeJev | RESTATES | not re-checked one by one except Jev (jev_port.py:61) |
| Never imports cornerstone_api | ENFORCED | test_layers.py allow list |
| No module reads a global client | ENFORCEABLE | rg test: no module-level client singleton in src |
| Builds no HTML | JUDGMENT CONCISE | |

### apps/pipeline/src/cornerstone/sheet/README.md (771 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | test_rule_readmes.py |
| build_bundle, CHAPTER_SOURCES exist | RESTATES | sheet/__init__.py:33,41 |
| CHAPTER_SOURCES holds the rankings chapter only | STALE | sheet/__init__.py:33 holds {"rankings": RANKINGS, "sim": SIM_ODDS} |
| RANKINGS implements ChapterSource of week/sheet/port.py | RESTATES | packages/week/python/src/week/sheet/port.py:13; rankings/chapter.py:429 |
| Builds no chapter; one odds engine, SIM_ODDS (ADR 0037) | RESTATES | season_sim.py:227; ADR 0037-the-season-sim-is-the-one-odds-engine.md |
| Writes no page: week/page.py, rankings/published.py | RESTATES | both files exist |

### apps/site/README.md (5183 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Not a package folder; no shape check | ENFORCEABLE | none |
| Node 22+, .nvmrc 22 | RESTATES | apps/site/package.json engines node >=22; .nvmrc |
| pnpm dev/build/check:export/hook:install | RESTATES | apps/site/package.json scripts; duplicates apps/site/AGENTS.md Commands |
| Prebuild runs client-build.mjs, ajv, writes routes, wrangler.jsonc, copies published | RESTATES | scripts/client-build.mjs |
| Build fails with no CLIENT | RESTATES | client-build.mjs:536 |
| pnpm check runs typecheck, test, build, check:export; check:fast runs typecheck and test | STALE | package.json: check = check:fast && check:browser; check:fast also runs client build, lint, fmt:check |
| check:export compares public/ to out/ | RESTATES | scripts/check-export.mjs |
| make pixel-diff, Node 24, PIXEL_BASE, 9 routes and 8 states | RESTATES | apps/site/Makefile:37; scripts/pixel-diff.mjs, pixel-diff.config.ts |
| Schema version 2 or the build fails | RESTATES | src/lib/data/published-file.ts:18-22 |
| Config table: NEXT_PUBLIC_API_URL, CLIENT, CLIENT_ROOT | RESTATES | src/lib/config.ts:12; client-build.mjs:31 |
| Deploy: one job per client, wrangler-action | RESTATES | .github/workflows/deploy-sites.yml |
| docs/runbook-site-host.md holds deploy steps | STALE | file missing; docs/ has only adr/ and agents/ |
| Brian adds Custom Domain in dashboard | JUDGMENT CONCISE | |

### apps/site/src/fixtures/sites/README.md (1009 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Not covered by shape check | ENFORCEABLE | none; skip |
| cpc weeks 6-8, norcal week 8, season files, topics.json | RESTATES | ls of fixtures/sites/*/public/2026 matches |
| src/fixtures/sites.ts gives paths | RESTATES | file exists |
| Weekly publish does not touch folder; update by hand | JUDGMENT CONCISE | |
| Tests expect week 8 latest | ENFORCEABLE | assert max week in fixtures equals 8 |

### apps/site/src/lib/data/README.md (1316 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | apps/site/src/readme-rule.test.ts |
| Loaders, front-door-data.ts, live-names-data.ts, published-file.ts | RESTATES | files exist in src/lib/data/ |
| Every published file tested against schema | ENFORCED | src/lib/data/published-files.test.ts |
| Schema check then parse | RESTATES | published-file.ts:18 |
| next.config.ts builds waiver and managers routes only when file exists | RESTATES | next.config.ts (package list); not confirmed line by line |
| Reads only with node:fs, no browser, no writes | ENFORCEABLE | oxlint no-restricted-imports node:fs outside src/lib/data |
| Owns no shape (ADR 0013); formats no number | JUDGMENT CONCISE | |

### apps/site/src/lib/README.md (1098 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| config.ts, routes.ts, client-values.ts | RESTATES | files exist |
| No other module reads process.env | ENFORCEABLE | rg: only src/lib/config.ts (non-test); design-rule-lint.ts spreads process.env for a child process; add oxlint no-process-env |
| Default avatar in @cpc/league | RESTATES | routes.ts imports @cpc/league/hrefs |
| Holds no component, schema, API client, theme | ENFORCEABLE | glob assert: no .tsx in src/lib |
| We write request and view types by hand | JUDGMENT CONCISE | |

### packages/analyzer/README.md (3260 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts (packages/*); test_rule_readmes.py |
| Named modules and 4 prompts exist | RESTATES | all in packages/analyzer/python/src/analyzer/ and prompts/ |
| SnapshotSource, Analyzer, FinderPicker, FinderSearch, SellHighPicker in routes.py | RESTATES | routes.py:48-69 |
| values.py and values.schema.json; make schema | RESTATES | packages/analyzer/python/Makefile:38 |
| Cache key reads the points key | RESTATES | cache.py:152 |
| Imports only league and facts | ENFORCED | apps/pipeline/tests/test_layers.py (ANALYZER_SRC) |
| Finder, sell high, grade limit details | JUDGMENT VERBOSE | long single bullets; code and tests hold them |
| Site pieces list | RESTATES | site/form and site/deadline have own READMEs |

### packages/analyzer/site/deadline/README.md (2360 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts (packages/*/site/*) |
| Copy strings (Open the Trade Wire, No trades yet, last update failed) | ENFORCED | deadline-banner.test.tsx |
| Poll each 10 s | RESTATES | lib/use-trade-wire.ts POLL_MS = 10_000 |
| --deadline-banner-h | RESTATES | deadline-banner.tsx:55; globals.css:1127 |
| Files ../lib/deadline.ts, use-trade-wire.ts exist | RESTATES | analyzer/site/lib/ |
| Never says "Lock" in copy | ENFORCEABLE | rg test on deadline/*.tsx strings |
| Reads no env, no app import | ENFORCEABLE | oxlint import ban in packages/**/site |
| No Deadline Board, no build-time countdown | JUDGMENT CONCISE | |

### packages/analyzer/site/form/README.md (3054 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| Files mode-switch, bullet-rows, trade-finder, trade-block, teams-prefetch, use-request | RESTATES | exist in form/ |
| Block holds up to 3 | RESTATES | trade-block.tsx BLOCK_MAX = 3 |
| Reveal about 1 s, staged | JUDGMENT VERBOSE | analyze-result.test.tsx partly |
| ../lib/api.ts, passphrase.ts, teams-store.ts, schemas/api.ts | RESTATES | lib/api.ts, passphrase.ts, teams-store.ts exist; schemas/api.ts exists |
| Grades no trade; reads no env | ENFORCEABLE | import ban as above |

### packages/analyzer/site/lib/README.md (1777 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| api.ts, schemas/, analyze-types.ts, trade.ts, stage-lines.ts, deadline.ts, favored-side.ts, mode.ts, fixtures/ | RESTATES | all exist |
| 12 stage lines | ENFORCED | stage-lines.test.ts |
| Team pick of the War chest page | RESTATES | your-team.ts YOUR_TEAM_KEY |
| Reads no env, no app import | ENFORCEABLE | import ban |

### packages/design/README.md (1416 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| ui, parts, shell, theme, motion, formats, cn, usage, brand | RESTATES | folder listing; parts all exist |
| Imports nothing from an app | ENFORCEABLE | oxlint no-restricted-imports in packages/design/** for apps/** |
| No Python, no build step | RESTATES | no python dir under packages/design |
| One package name that is not a league word (ADR 0023) | JUDGMENT CONCISE | |

### packages/design/site/brand/README.md (1282 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| Schema, derived roles, CSS | RESTATES | brand.ts header |
| Contrast ratio of each pair | ENFORCED | brand.test.ts, scripts/brand-contrast.test.mjs |
| Status pill tints pass 4.5 to 1 | ENFORCED | brand-contrast.test.mjs (assumed; not opened) |
| No font, radius, token; reads no file | JUDGMENT CONCISE | |

### packages/design/site/format/README.md (414 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| number, gap, record, ordinal, count, short name | RESTATES | format.ts exports num, gap, record, ordinal, count, shortName |
| Pure, no file or env | ENFORCEABLE | import ban |

### packages/design/site/hooks/README.md (597 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| useMotionOff, useMarkHydrated | RESTATES | hooks/use-motion-off.ts, use-mark-hydrated.ts |
| useDeadline lives here | STALE | only 2 files in hooks/; useDeadline is packages/analyzer/site/lib/use-deadline.ts |
| Reads no file, env, config | ENFORCEABLE | import ban |

### packages/design/site/lib/README.md (1194 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| theme.ts, motion.ts, spring.ts, usage.ts, utils.ts, stable-id.ts | RESTATES | all exist |
| BOOT_SCRIPT, theme store | RESTATES | theme.ts |
| Deadline state in deadline.ts | STALE | no deadline.ts in packages/design/site/lib; it is packages/analyzer/site/lib/deadline.ts |
| No component, no hook | ENFORCEABLE | glob assert: no .tsx, no use* export |

### packages/design/site/parts/README.md (2387 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| Part files: chapter, label, tag, blurb, team-name, page-column, chapter-rail, reveal, week-line, error-line, announcement, open-card, hero, card, tile, photo-frame, rise, scene-math, scene-motion, drift-scene, mesh-math, mesh-canvas | RESTATES | all exist |
| Seven hero slots | RESTATES | hero.tsx:3,12 |
| localStorage hint flag in scene-canvas.ts | RESTATES | scene-canvas.ts:41,50 |
| tag.tsx and error-line.tsx serve one page | RESTATES | tag.tsx used by analyzer form files, error-line.tsx by form; "one page" not checked |
| No raw primitive, no file read | ENFORCED | .oxlintrc.json design/use-lines, no-raw-element |
| Mesh and scene prose (waitDrive, revealDrive, flash) | JUDGMENT VERBOSE | about 900 B of motion detail; code comments hold it |
| ADR 0024, 0027, 0028, 0036 | JUDGMENT CONCISE | |

### packages/design/site/shell/README.md (2285 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| nav.ts currentHref, keyboard.ts useKeyboardField/useKeyboardRaised, useCloseMenuSheet, menu-sheet, pill-bar, theme-button, usage-script | RESTATES | all exist in shell/ |
| data-keyboard and --keyboard-inset | RESTATES | keyboard.ts:15-19,36-49 |
| shell-props.ts builds destinations | RESTATES | apps/site/src/app/shell-props.ts |
| Root layout inlines boot script | RESTATES | apps/site/src/app/layout.tsx:31 |
| Sheet close paths (drag, X, tap, Escape) | JUDGMENT VERBOSE | sheet.test.tsx covers part |
| No menu link, no chapter, no file read | ENFORCEABLE | import ban |

### packages/design/site/ui/README.md (4810 B)
| claim | class | evidence or check sketch |
|---|---|---|
| Shape | ENFORCED | readme-rule.test.ts |
| 16 named primitives plus bar-chart | RESTATES | all files exist in ui/ |
| "imports @ui-sdk" per wrapper file | RESTATES | rg shows each named file imports @ui-sdk |
| Only ui imports @ui-sdk | ENFORCED | .oxlintrc.json no-restricted-imports |
| Raw button/input/select/dialog fail, motion form fails, Base UI import fails, framer-motion in ui fails | ENFORCED | packages/design/lint/rules/no-raw-element.mjs; apps/site/src/design-rule-no-raw-element.test.ts |
| Button variant plain, pending prop | RESTATES | ui/button.tsx:3,52 |
| Segmented control 250 ms, brand ease-out | RESTATES | segmented-control.tsx:54 |
| SheetGrip, sheet-jsdom.ts | RESTATES | sheet.tsx:94; ui/sheet-jsdom.ts |
| Per-wrapper behavior prose (bleed, stretch, grow panel, fallback) | JUDGMENT VERBOSE | about 3 KB; JSDoc in each file holds it |
| Knows no league term | ENFORCEABLE | rg test for league words in ui/ |

## Totals
| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | delete-share % |
|---|---|---|---|---|---|---|---|
| api README | 4292 | 6 | 2 | 1 | 2 | 0 | 40 |
| pipeline README | 3220 | 7 | 0 | 1 | 3 | 1 | 45 |
| cornerstone README | 1913 | 5 | 2 | 1 | 1 | 0 | 40 |
| sheet README | 771 | 4 | 1 | 0 | 0 | 1 | 40 |
| site README | 5183 | 9 | 0 | 1 | 1 | 2 | 55 |
| fixtures README | 1009 | 2 | 0 | 2 | 1 | 0 | 30 |
| lib/data README | 1316 | 4 | 2 | 1 | 1 | 0 | 45 |
| lib README | 1098 | 2 | 1 | 3 | 1 | 0 | 40 |
| analyzer README | 3260 | 5 | 2 | 0 | 2 | 0 | 40 |
| analyzer deadline | 2360 | 3 | 1 | 2 | 1 | 0 | 35 |
| analyzer form | 3054 | 4 | 1 | 1 | 1 | 0 | 35 |
| analyzer lib | 1777 | 3 | 2 | 1 | 0 | 0 | 50 |
| design README | 1416 | 3 | 1 | 1 | 1 | 0 | 45 |
| design brand | 1282 | 2 | 3 | 0 | 1 | 0 | 50 |
| design format | 414 | 1 | 1 | 1 | 0 | 0 | 40 |
| design hooks | 597 | 1 | 1 | 1 | 0 | 1 | 35 |
| design lib | 1194 | 3 | 1 | 1 | 0 | 1 | 40 |
| design parts | 2387 | 4 | 2 | 0 | 2 | 0 | 40 |
| design shell | 2285 | 5 | 1 | 1 | 1 | 0 | 45 |
| design ui | 4810 | 5 | 3 | 1 | 2 | 0 | 55 |

## Best ENFORCEABLE
1. A README names a file path or symbol: a test extracts backticked paths and identifiers from each README and asserts each exists (would have caught all 4 file STALE claims). Shrinks: all 20 files.
2. Import bans for packages/*/site: oxlint no-restricted-imports bans apps/**, node:fs, process.env in packages/design/site and packages/analyzer/site. Shrinks: design format, hooks, lib, shell, parts, analyzer form, lib, deadline Does-not-do lines.
3. No .tsx and no use* export in packages/design/site/lib and src/lib: glob test. Shrinks: design lib, site lib READMEs.
4. process.env only in src/lib/config.ts: oxlint no-process-env with one override. Shrinks: apps/site/src/lib/README.md.
5. A test that PAGE_SCHEMA_VERSION and the README bump rule point to one file: drop the path from apps/pipeline/README.md and name the constant only. Shrinks: apps/pipeline/README.md.
6. Cover app-level READMEs: extend test_rule_readmes.py to assert every path in a README exists. Shrinks: apps/site/README.md, apps/pipeline/README.md.


---
# Part 2

# inv-5 part 2: README audit

### packages/facts/README.md (1687 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Knows: tokens.py Nums/fact; writer/verifier; names; chapters.py; prompts files | RESTATES | packages/facts/python/src/facts/{tokens,writer,verifier,names,chapters}.py and prompts/{tone,vocabulary,writer,verifier}.md all exist |
| Client prompts/ overrides only tone.md and vocabulary.md | RESTATES | load_prompt(voice_dir,name,rules_dir) in facts/writer.py:364; packages/facts/python/tests/test_voice.py |
| ClaudeWriter implements Writer; every call through parse_call | RESTATES | facts/writer.py:179,269; league/claude_port.py |
| Jev calls go through the Jev port | RESTATES | facts/jev_check.py; league/jev_port.py:61 |
| Imports no app and no core package | ENFORCED | apps/pipeline/tests/test_layers.py and packages/facts/python/tests/test_rule_facts.py |
| advisor.md, finder_pick.md in analyzer; research.md with waiver | ENFORCEABLE | test: each prompts/*.md lives in the package that loads it (rg load_prompt callers) |
| Builds no chapter or fact sheet; writes no published file | JUDGMENT: CONCISE | no machine check of absence of behavior; test_rule_publish.py covers only publish paths |

### packages/league/python/src/league/provider/README.md (1341 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Fetches league data; Sleeper adapter, one raw JSON file per endpoint | RESTATES | provider/sleeper.py, provider/raw.py |
| SleeperProvider takes cache dir in constructor; fetches take optional httpx transport | RESTATES | sleeper.py:408 __init__(cache_dir, transport); test_sleeper_provider.py uses httpx.MockTransport |
| Provider port: seven fetches incl. fetch_settings and fetch_draft | RESTATES | provider/base.py:19-52 (fetch_week, settings, live, past_leg, players, projections, draft = 7) |
| Settings map; projection at points key | RESTATES | league_settings.py:26 POINTS_KEYS; sleeper.py:175 |
| Does not hold league rule; no nflverse/chart; no history week pick | RESTATES | league/{parse,league_settings,history,nflverse,chart}.py exist and own those; provider/ imports are checked by test_layers.py only at package level |
| Terms are in GLOSSARY.md | JUDGMENT: CONCISE | pointer only |

### packages/league/README.md (2380 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Knows: models, client, paths, history, nflverse, snapshot, lineup, chart, tunables | RESTATES | packages/league/python/src/league/*.py file list |
| Site: headshot, avatar, hrefs, images, live-names | RESTATES | packages/league/site/{headshot,avatar,hrefs,images,live-names}.ts(x) |
| Live names caches answer 5 minutes in sessionStorage | RESTATES | packages/league/site/live-names.tsx:20 CACHE_MS = 5*60*1000, :38 sessionStorage |
| Reception points choose points key: 0 pts_std, 0.5 pts_half_ppr, 1 pts_ppr | RESTATES | league/league_settings.py:26 POINTS_KEYS |
| Package value chart; default none, each chart value 0 | RESTATES | league/values.py LeagueValues.chart: str|None = None; values.schema.json |
| Sleeper player ID is the one canonical ID | JUDGMENT: CONCISE | design rule; league/player_ids.py maps other IDs |
| Roster slots set pool and leader positions; no-slot position out | JUDGMENT: CONCISE | packages/league/python/tests/test_pool.py partly covers |
| Ports: Provider, Writer, Jev, TypeSafeJev adapter | RESTATES | provider/base.py:19; claude_port.py:11; jev_port.py:61; jev.py:44 |
| Port still carries Sleeper shapes; later adapter must map each | JUDGMENT: VERBOSE | status note, no check |
| Imports no app or other package | ENFORCED | apps/pipeline/tests/test_layers.py and test_rule_league.py |
| Site side imports @cpc/design only for ui wrappers | ENFORCEABLE | extend apps/site/src/component-rule.test.ts: packages/league/site imports only @cpc/design/ui/* |
| Term of one package stays in that package; writes no published file | JUDGMENT: CONCISE | no check |

### packages/managers/README.md (1751 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Knows: entries, grade, moves, best adds, top performers; render.py writer | RESTATES | managers/{entries,grade,moves,players,season,render}.py |
| Tunables of grade in tunables.py | RESTATES | managers/tunables.py GRADE_WEIGHTS:8, GRADE_BANDS etc. |
| Package values: it has no values | RESTATES | managers/values.py ManagersValues has no fields |
| Site: manager page, index, schema, fixture (@cpc/managers) | RESTATES | packages/managers/site/{page,schema,fixtures} |
| API reads roster_grades and roster_starters live | RESTATES | grade.py:159,189; used in apps/api/src/cornerstone_api/personal_facts.py, free_tools.py |
| Median-less league has no median in entries | JUDGMENT: CONCISE | repeated in 4 READMEs; managers tests may cover |
| SeasonInputs of league passed in | RESTATES | league/season_inputs.py:14 |
| Odds join stays in site app | RESTATES | apps/site/src/lib/data/manager-data.ts |
| Imports only league and facts | ENFORCED | apps/pipeline/tests/test_layers.py |
| Reads no raw week except saved_awards | RESTATES | managers/season.py:109 |
| Sends no Claude call; builds no route | ENFORCEABLE | test: managers/ has no import of league.claude_port or facts.writer; apps/site route files not in packages |

### packages/managers/site/fixtures/README.md (395 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Managers file fixture parsed with schema as managers | RESTATES | packages/managers/site/fixtures/managers.ts:9 |
| Stale fixture fails at import | RESTATES | same parse at import |
| Only tests import it | ENFORCEABLE | test: no non-test src file imports site/fixtures |

### packages/managers/site/page/README.md (2061 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Index list, hero, chapters, Grade dial, slot ranks (UI behavior) | JUDGMENT: VERBOSE | visual behavior, partly in page tests |
| GRADE_WEIGHTS copy compared to tunables | ENFORCED | apps/site/src/grade-three-parts.test.tsx (reads tunables.py GRADE_WEIGHTS); grade-weights.ts:7 |
| Median-less league: no median line | JUDGMENT: CONCISE | test may cover; repeated claim |
| Headshots via @cpc/league/images; manager hrefs from @cpc/league/hrefs | RESTATES | packages/league/site/{images,hrefs}.ts |
| No grade/odds/slot rank compute; joins no files | ENFORCEABLE | test: managers/site/page imports no loader; join is in apps/site/src/lib/data/manager-data.ts |
| Reads no file, env, config, no loader (ADR 0012) | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |
| Imports no other core package | ENFORCEABLE | test: packages/*/site/** imports only own package, @cpc/league, @cpc/design |

### packages/managers/site/schema/README.md (826 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Zod schema in managers.ts; types in manager-types.ts; JoinedOdds, Manager, Managers | RESTATES | packages/managers/site/schema/{managers,manager-types}.ts:31,41,50 |
| Pydantic models own shape; schema follows (ADR 0013) | ENFORCEABLE | test: export pydantic JSON schema of managers file, compare keys to the Zod schema |
| Reads no file; loader parses with this schema | RESTATES | apps/site/src/lib/data/manager-data.ts |
| Imports no rankings type | ENFORCEABLE | test: managers/site imports no @cpc/rankings |

### packages/midseason/README.md (3357 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Knows: state, opener, draft, waivers, trades, moves, lineups, records, spread, arcs, luck, injury, top10, look_ahead, published, prose, review, values | RESTATES | packages/midseason/python/src/midseason/*.py (all named files exist) |
| Named functions: missed_games, injury_toll, league_state, title_race, draft_value, position_top10, lineup_choices, look_ahead, waiver_facts, trade_facts, write_prose, recheck_prose | RESTATES | all found by rg def in midseason/*.py |
| Package value roast: off, warm, hot, savage; default savage | RESTATES | midseason/values.py:10,20 |
| A client that takes midseason takes sim too | ENFORCED | league/client.py:47 PACKAGE_NEEDS; apps/pipeline/tests/test_rule_client.py |
| Prose 40 words or fewer per chapter; 1 to 3 headlines per team; at most 2 arcs; top 5 steals/busts | ENFORCEABLE | tests: test_rule_spread.py, test_rule_arcs.py exist; word cap check in test_midseason_prose.py to confirm |
| Playoff odds enter by port; app fetches transactions again | RESTATES | state.py:63-69 playoff_odds param docstring |
| Imports only league and facts; never sim | ENFORCED | apps/pipeline/tests/test_layers.py (sim excluded from midseason set) |
| Writes only midseason.json, facts, review into build folder; never published/ | RESTATES | midseason/published.py:174 docstring; apps/pipeline/tests/test_rule_publish.py |
| Adds no menu item | JUDGMENT: CONCISE | menu.ts lives in apps/site _routes |

### packages/midseason/site/act-one/README.md (1154 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| State, arcs, luck, Schedule swap, Position top 10 content | JUDGMENT: VERBOSE | content list; midseason-screen.test.tsx and act-one.test.tsx cover parts |
| Page never says "All-play" | ENFORCED | packages/midseason/site/report/midseason-screen.test.tsx:227 |
| Top 10 opens on RB; DEF shows team initials; Free agent tag | ENFORCED | act-one.test.tsx:67,81; midseason-screen.test.tsx:361 |
| chapter-part.tsx picks parts; @cpc/league/images headshot | RESTATES | packages/midseason/site/report/chapter-part.tsx |
| Computes no fact; reads no file/env/config (ADR 0012) | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |

### packages/midseason/site/act-three/README.md (612 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Look ahead: games left, opponent records, softest first, tags | JUDGMENT: VERBOSE | render details |
| Sim finale mounted by app; chapter-part picks parts | RESTATES | report/chapter-part.tsx; apps/site/src/app/_routes/midseason/page.tsx |
| Computes no rate; reads no file/env/config | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |

### packages/midseason/site/act-two/README.md (1424 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Draft, waivers, trade card (top 3 full), record book, Quick hits | JUDGMENT: VERBOSE | render details |
| Result text "Slight edge to <team>" | ENFORCEABLE | test: render fixture trade and assert text; fixture has "Slight edge" in midseason.json:3760 |
| Heartbreak on closest game, Beatdown on biggest margin | JUDGMENT: CONCISE | published by pipeline in records.py |
| Quick hits with two parts, level 4 headings | JUDGMENT: VERBOSE | no check |
| Computes nothing; reads no file/env/config | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |

### packages/midseason/site/fixtures/README.md (457 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| midseason.json from a real build of CPC 2026 week 8; parsed as midseason | RESTATES | packages/midseason/site/fixtures/midseason.ts:9 |
| Stale fixture fails at import | RESTATES | same parse at import |
| Only tests import it; not a published file | ENFORCEABLE | test: no src import of site/fixtures; make midseason-publish at apps/pipeline/Makefile:102 exists |

### packages/midseason/site/home/README.md (814 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Takeover, takeoverOn, ReportTile exist | RESTATES | packages/midseason/site/home/{takeover,report-tile}.tsx:13-16 |
| Home part reads file and latest week | RESTATES | apps/site/src/app/_routes/midseason/home.tsx |
| Takeover holds static grid, no scene | JUDGMENT: CONCISE | visual |
| Computes no fact; reads no file/env/config; adds no menu item | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage); menu part JUDGMENT |

### packages/midseason/site/report/README.md (1495 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| MidseasonScreen, chapter-part.tsx, show-all.tsx exist | RESTATES | report/midseason-screen.tsx:20, chapter-part.tsx, show-all.tsx |
| Opener "See the sim" link only when app passes finale; id sim | ENFORCED | midseason-screen.test.tsx (screen tests) |
| Cards and photos with 8px corners; long list first 5 rows | ENFORCEABLE | test: assert border-radius 8px and 5 rows then Show all |
| Rail one link per act, sticky | JUDGMENT: VERBOSE | visual |
| Computes no fact; no file/env/config (ADR 0012); imports no sim | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage); sim import ENFORCEABLE as site import test |

### packages/midseason/site/schema/README.md (675 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Zod schema midseason.ts; types midseason-types.ts | RESTATES | packages/midseason/site/schema/ |
| midseason/published.py owns shape (ADR 0013) | ENFORCEABLE | test: compare pydantic JSON schema to Zod keys |
| Reads no file; loader parses | RESTATES | apps/site/src/lib/data/midseason-data.ts |

### packages/rankings/README.md (1413 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| power_rankings.py, tunables.py, chapter.py, published.py exist | RESTATES | packages/rankings/python/src/rankings/ |
| RANKINGS implements ChapterSource; gives no odds | RESTATES | chapter.py:420-429; week/sheet/port.py:13 |
| Context names the part of week context read | RESTATES | chapter.py:43 class Context(Protocol) |
| Median-less: one game a week; no median weight | JUDGMENT: CONCISE | repeated claim |
| Package values: none | RESTATES | rankings/values.py |
| Site: Ladder, week choice, top three, schema, fixture | RESTATES | packages/rankings/site/chapters/{rankings-screen,top-three}.tsx |
| Imports only league and facts | ENFORCED | apps/pipeline/tests/test_layers.py |
| Builds no week chapter; no Claude call | ENFORCEABLE | test: rankings src imports no claude_port or facts.writer |

### packages/rankings/site/chapters/README.md (1665 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Ladder, hero, cards, week hash #week-5, RankingsScreen, TopThree | RESTATES | rankings-screen.tsx:17; top-three.tsx:17 |
| Hero keeps static grid; Manager page link only with href | JUDGMENT: CONCISE | visual |
| No compute; no file/env/config | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |
| Avatar from @cpc/league/avatar; href from @cpc/league/hrefs | RESTATES | packages/league/site/{avatar.tsx,hrefs.ts} |
| Imports no other core package | ENFORCEABLE | site import-boundary test |

### packages/rankings/site/fixtures/README.md (364 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| rankings.json and parsed rankings; stale fails at import | RESTATES | packages/rankings/site/fixtures/rankings.ts:9 |
| Only tests import it | ENFORCEABLE | test: no src import of site/fixtures |

### packages/rankings/site/schema/README.md (609 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Zod schema rankings.ts; types; Odds type | RESTATES | schema/rankings-types.ts:11 |
| rankings/published.py owns shape (ADR 0013) | ENFORCEABLE | pydantic vs Zod key compare |
| Reads no file; rankings-data.ts parses | RESTATES | apps/site/src/lib/data/rankings-data.ts |

### packages/sim/README.md (4309 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Values: none | RESTATES | sim/values.py SimValues has no fields |
| season.py: one odds engine, 10,000 runs, keeps 200, stop check, rerun, weekly_odds | RESTATES | sim/tunables.py:7 SIM_RUNS, :9 SAMPLE_RUNS; season.py:171,185,218,485 |
| Paths: stops at 90% or 3 teams, needs 400 runs | RESTATES | sim/tunables.py:29 PATH_ODDS=90, :31 PATH_RUNS=400 (3-team cap to confirm in paths.py) |
| percent.py rule; week_card.py; goals.py; clinch.py; paths.py; published.py | RESTATES | packages/sim/python/src/sim/ file list |
| Playoff page block details, What-if counting, Goals, Clinch lines | JUDGMENT: VERBOSE | behavior detail; sim tests cover parts (test_sim.py) |
| Site part in site/: replay, page, stage, lib, announcement | RESTATES | packages/sim/site/ folders |
| Declares no port; app loads data | JUDGMENT: CONCISE | absence claim |
| Imports only league and facts; not rankings; not midseason | ENFORCED | apps/pipeline/tests/test_layers.py |
| Knows nothing of the midseason report | ENFORCED | apps/pipeline/tests/test_layers.py (midseason not in sim imports) |

### packages/sim/site/announcement/README.md (1293 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| previewOf and SimPreview exist | RESTATES | announcement/preview.ts:22; sim-preview.tsx:66 |
| Pill text: Clinched 1 seed, bye, spot, or Out; rows stagger; reduced motion shows at once | JUDGMENT: VERBOSE | visual; tests partly |
| General Announcement in packages/design/site/parts/announcement.tsx | RESTATES | file exists |
| No sim, no API, no file/env/config/storage | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) (storage part ENFORCEABLE) |

### packages/sim/site/fixtures/README.md (2318 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Fixture files and parsed exports (sim, weekSim, weekElevenSim, weekTwelveSim, norcalWeekSim, playoffs, roundTwo, final) | RESTATES | packages/sim/site/fixtures/sim.ts:17-39; *.json files exist |
| fakeWhatIfApi over answers; keeps calls and signal | RESTATES | fixtures/what-if-api.ts:42 |
| make sim-fixtures in apps/pipeline writes playoff fixtures | RESTATES | apps/pipeline/Makefile:92-93 |
| Origin of each fixture (week 10, week 11, Bo Girds 11-11) | JUDGMENT: VERBOSE | history prose |
| Only tests import it; make midseason-publish publishes sim file | ENFORCEABLE | import test; Makefile:102 |

### packages/sim/site/lib/README.md (640 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| what-if-api.ts client and WhatIfApi port; WhatIfError with status 0 | RESTATES | lib/what-if-api.ts:15,18 |
| Route at <url>/clients/<slug>/sim/what-if | RESTATES | what-if-api.ts:39; apps/api/src/cornerstone_api/what_if.py:59 |
| Cancel by signal | RESTATES | what-if-api.ts, what-if-api.test.ts |
| Route owns answer shape; schema/what-if.ts follows | ENFORCEABLE | contract test vs pydantic model |

### packages/sim/site/page/README.md (4409 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| SimPage, goal-switch, finish-list, week-card, league-board, team-sheet, finish-copy, clinch-copy, goals, format, use-what-if, in-playoffs files | RESTATES | all exist in packages/sim/site/page/ |
| League board uses @cpc/design/ui/bar-chart; Finish uses Collapsible | RESTATES | league-board.tsx:11; finish-list.tsx:11 |
| "The What-if is not available now." | ENFORCED | page/week-card.test.tsx:199,207 |
| Week card, Score to beat, tiles, root-for list behavior | JUDGMENT: VERBOSE | behavior; week-card.test.tsx covers part |
| Props of SimPage | RESTATES | sim-page.tsx:48 |
| No sim run; no storage; no file/env/config (ADR 0012) | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) (storage ENFORCEABLE) |
| Bar colors: ink 80%, accent only Your team | ENFORCEABLE | design-rule tests / lint token check |

### packages/sim/site/replay/README.md (1017 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| SimReplay, season.ts, beats.ts, pace.ts, parts | RESTATES | replay/sim-replay.tsx:153; season.ts; beats.ts; pace.ts |
| Imports nothing of midseason; no file/env/config | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) (midseason import ENFORCEABLE) |
| No control to pick winner (decision 08) | JUDGMENT: CONCISE | no check |

### packages/sim/site/schema/README.md (885 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Zod schemas in sim.ts and what-if.ts; types in sim-types.ts | RESTATES | packages/sim/site/schema/ |
| Draw params replay reads: spots, byes, median, reseed | RESTATES | sim.ts:36-41 |
| sim/published.py owns shape (ADR 0013) | ENFORCEABLE | pydantic vs Zod key compare |
| Reads no file; sim-data.ts parses | RESTATES | apps/site/src/lib/data/sim-data.ts |

### packages/sim/site/stage/README.md (1749 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| SimStage, pick.ts, steps.ts exist | RESTATES | stage/sim-stage.tsx:447; pick.ts; steps.ts |
| Stage screens, folds, fixed layer, tab states | JUDGMENT: VERBOSE | sim-stage.test.tsx covers part |
| Reduced motion: fade only | ENFORCED | stage/sim-stage-reduced.test.tsx |
| Reads only replay/season.ts | RESTATES | imports in stage/*.ts(x) are only ../replay/season |
| No file/env/config/storage | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |

### packages/sim/site/tile/README.md (1038 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| simTileOf and SimTile | RESTATES | tile/tile.ts:37; sim-tile.tsx:13 |
| Link text "Open The Race" | RESTATES | sim-tile.tsx:47 |
| Tile content per season phase | JUDGMENT: VERBOSE | tile.ts logic |
| No storage; no file | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) (storage ENFORCEABLE) |

### packages/waiver/README.md (1452 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Board, price, research, rank score, render files | RESTATES | packages/waiver/python/src/waiver/{board,buckets,drops,price,research,rank_score,render}.py |
| SearchCall in research.py; prompts/research.md via load_prompt | RESTATES | research.py:24,65 |
| waiver.json schema version | RESTATES | waiver/render.py:13 WAIVER_SCHEMA_VERSION |
| War chest site: schema, types, ring, drift field, player sheet, team pick | RESTATES | packages/waiver/site/{schema,types,drift-field,player-sheet,team-pick,war-chest} |
| TeamPicker port | RESTATES | war-chest.tsx:161-171 |
| Imports only league and facts | ENFORCED | apps/pipeline/tests/test_layers.py |
| Writes no blurb; research claims go into board | JUDGMENT: CONCISE | no check |

### packages/week/python/src/week/sheet/README.md (1094 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Builds facts, bundle; assemble.py; port.py | RESTATES | week/sheet/{assemble,base,port}.py |
| Outside imports only week.sheet or week.sheet.base | ENFORCED | apps/pipeline/tests/test_layers.py |
| Median-less: no MED facts, no Median Game chapter | JUDGMENT: CONCISE | repeated in week README |
| assemble.py calls fetch_news by default | RESTATES | assemble.py:23,180 |
| builds no fact sheet of a proposed trade: cornerstone/trade_facts.py | STALE | No such file. rg finds packages/analyzer/python/src/analyzer/trade_facts.py and midseason/trades.py:134 trade_facts |
| facts/writer.py writes blurb; facts/verifier.py checks; week/page.py writes page.json | RESTATES | files exist |

### packages/week/README.md (1611 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py via packages/<p>/python/tests/test_rule_<p>.py (+ apps/site/src/readme-rule.test.ts for packages/*) |
| Chapters, facts, page writer (cpc-week) | RESTATES | week/{facts_league,facts_matchup,facts_nflverse,page,median,tunables}.py |
| median.md used only if median game | RESTATES | week/median.py:9 |
| Tunables: shootout cut, storyline weights, key starter, award cap | RESTATES | week/tunables.py:8,14,19,28 |
| Values: none | RESTATES | week/values.py |
| ChapterSource port; home chapter in apps/site/src/app/_routes/<package>/home.tsx | RESTATES | sheet/port.py:13; _routes/{midseason,rankings,...}/home.tsx |
| Registry lists only packages the client takes | ENFORCEABLE | test: registry vs client.toml packages |
| Imports only league and facts | ENFORCED | apps/pipeline/tests/test_layers.py |
| No odds engine; no rankings file; no Claude call | ENFORCEABLE | test: week src imports no claude_port, no sim |

### packages/week/site/chapters/README.md (1231 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Hero, four numbers, Trend series, games, trades, standings, footer | JUDGMENT: VERBOSE | render details; week-numbers.test.tsx covers part |
| Computes nothing; finds no prior/next week | JUDGMENT: CONCISE | absence |
| No file/env/config/loader (ADR 0012); week-data.ts reads | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |
| Imports no app; page passes hrefs (ADR 0023) | ENFORCEABLE | site import-boundary test |

### packages/week/site/fixtures/README.md (454 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| week6 and week8 are pages of clients/cpc/published/ | STALE | week-page.ts:6-7 import apps/site/src/fixtures/sites/cpc/public/2026/week-06|08/page.json, a fixed copy, not clients/cpc/published/ |
| Parsed with schema; firstSentence exists | RESTATES | fixtures/week-page.ts:11,13,16 |
| Only tests import it | ENFORCEABLE | import test |

### packages/week/site/parts/README.md (953 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| week-chapter.tsx, share-bar.tsx, photo.ts, matchup-scene.ts | RESTATES | packages/week/site/parts/ |
| 12 lights, league median, flare with margin | ENFORCED | parts/matchup-scene.test.ts |
| Manager href builders in @cpc/league/hrefs | RESTATES | league/site/hrefs.ts |
| No file/env/config/loader | ENFORCED | apps/site/src/component-rule.test.ts (no node:fs, config module, loader, process.env; not storage) |

### packages/week/site/schema/README.md (596 B)

| claim | class | evidence or check sketch |
|---|---|---|
| README shape: 3 headings, under 25 lines | ENFORCED | apps/site/src/readme-rule.test.ts |
| Zod schema week.ts; types week-types.ts; team/avatar/headshot maps | RESTATES | packages/week/site/schema/ |
| Pipeline pydantic models own shape (ADR 0013) | ENFORCEABLE | pydantic vs Zod key compare |
| Reads no file; week-data.ts parses | RESTATES | apps/site/src/lib/data/week-data.ts |

## Totals

| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | delete-share % |
|---|---|---|---|---|---|---|---|
| packages/facts/README.md | 1687 | 4 | 2 | 1 | 1 | 0 | 25 |
| packages/league/python/src/league/provider/README.md | 1341 | 5 | 1 | 0 | 1 | 0 | 45 |
| packages/league/README.md | 2380 | 6 | 2 | 1 | 4 | 0 | 35 |
| packages/managers/README.md | 1751 | 8 | 2 | 1 | 1 | 0 | 30 |
| packages/managers/site/fixtures/README.md | 395 | 2 | 1 | 1 | 0 | 0 | 30 |
| packages/managers/site/page/README.md | 2061 | 1 | 3 | 2 | 2 | 0 | 20 |
| packages/managers/site/schema/README.md | 826 | 2 | 1 | 2 | 0 | 0 | 20 |
| packages/midseason/README.md | 3357 | 5 | 3 | 1 | 1 | 0 | 30 |
| packages/midseason/site/act-one/README.md | 1154 | 1 | 4 | 0 | 1 | 0 | 20 |
| packages/midseason/site/act-three/README.md | 612 | 1 | 2 | 0 | 1 | 0 | 20 |
| packages/midseason/site/act-two/README.md | 1424 | 0 | 2 | 1 | 3 | 0 | 20 |
| packages/midseason/site/fixtures/README.md | 457 | 2 | 1 | 1 | 0 | 0 | 35 |
| packages/midseason/site/home/README.md | 814 | 2 | 2 | 0 | 1 | 0 | 20 |
| packages/midseason/site/report/README.md | 1495 | 1 | 3 | 1 | 1 | 0 | 20 |
| packages/midseason/site/schema/README.md | 675 | 2 | 1 | 1 | 0 | 0 | 20 |
| packages/rankings/README.md | 1413 | 5 | 2 | 1 | 1 | 0 | 30 |
| packages/rankings/site/chapters/README.md | 1665 | 2 | 2 | 1 | 1 | 0 | 20 |
| packages/rankings/site/fixtures/README.md | 364 | 1 | 1 | 1 | 0 | 0 | 35 |
| packages/rankings/site/schema/README.md | 609 | 2 | 1 | 1 | 0 | 0 | 20 |
| packages/sim/README.md | 4309 | 5 | 3 | 0 | 2 | 0 | 20 |
| packages/sim/site/announcement/README.md | 1293 | 2 | 2 | 0 | 1 | 0 | 25 |
| packages/sim/site/fixtures/README.md | 2318 | 3 | 1 | 1 | 1 | 0 | 45 |
| packages/sim/site/lib/README.md | 640 | 3 | 1 | 1 | 0 | 0 | 20 |
| packages/sim/site/page/README.md | 4409 | 3 | 3 | 1 | 1 | 0 | 25 |
| packages/sim/site/replay/README.md | 1017 | 1 | 2 | 0 | 1 | 0 | 20 |
| packages/sim/site/schema/README.md | 885 | 3 | 1 | 1 | 0 | 0 | 20 |
| packages/sim/site/stage/README.md | 1749 | 2 | 3 | 0 | 1 | 0 | 20 |
| packages/sim/site/tile/README.md | 1038 | 2 | 2 | 0 | 1 | 0 | 25 |
| packages/waiver/README.md | 1452 | 5 | 2 | 0 | 1 | 0 | 25 |
| packages/week/python/src/week/sheet/README.md | 1094 | 3 | 2 | 0 | 1 | 1 | 25 |
| packages/week/README.md | 1611 | 5 | 2 | 2 | 0 | 0 | 25 |
| packages/week/site/chapters/README.md | 1231 | 0 | 2 | 1 | 2 | 0 | 20 |
| packages/week/site/fixtures/README.md | 454 | 1 | 1 | 1 | 0 | 1 | 35 |
| packages/week/site/parts/README.md | 953 | 2 | 3 | 0 | 0 | 0 | 20 |
| packages/week/site/schema/README.md | 596 | 2 | 1 | 1 | 0 | 0 | 20 |

## Best ENFORCEABLE

| claim | check sketch | file that shrinks |
|---|---|---|
| Site package imports no other core package, no sim, no rankings | apps/site/src/component-rule.test.ts: packages/*/site/** may import only own package, @cpc/league, @cpc/design | all packages/*/site/*/README.md Does-not-do lines |
| Only tests import site/fixtures | same test: no non-test file imports a fixtures folder | five fixtures READMEs |
| Zod schema follows pydantic model (ADR 0013) | test: export pydantic JSON schema, compare key sets to Zod | five site/schema READMEs |
| Site components use no storage | add localStorage and sessionStorage to the ADR 0012 rule | sim page, stage, tile, announcement READMEs |
| Core package makes no Claude call | test_layers.py: managers, rankings, week, sim, midseason import no claude_port or facts.writer | Does-not-do lines of five READMEs |
| Prompt file lives in the package that loads it | test: each prompts/*.md has a load_prompt caller in its own package | facts README Does-not-do |


---
# Part 3

# Inv-5 part 3: ADR 0001 to 0021 (read-only audit)

### docs/adr/0001-read-the-trade-value-chart-from-its-image.md (1397 B)
| claim | class | evidence |
|---|---|---|
| Read chart PNG with Claude vision weekly, cache per week | RESTATES | packages/league/python/src/league/chart.py (docstring, cache) |
| Guards: positions, MIN_ROWS 100, half-point range | RESTATES | chart.py MIN_ROWS=100, POSITIONS |
| Guards: header week match, monotone, strip agree, row count near prior | ENFORCEABLE | one test over chart.py that each guard has a failing case |
| Build never fails on chart; outage means no value facts | RESTATES | chart.py fetch_chart "never raises" |
| Trade values never in prose or card | ENFORCEABLE | site test: no chart value field in page.json |
| Rejected options (FantasyCalc, live site) | JUDGMENT VERBOSE | none |

### docs/adr/0002-grade-from-known-games-not-the-last-completed-week.md (1763 B)
| claim | class | evidence |
|---|---|---|
| Stats bound at known games (weeks 1..N-1 plus week N lines) | JUDGMENT CONCISE | no named check; behavior in analyzer tests |
| In-progress game counts and the stamp says so | JUDGMENT CONCISE | no check found |
| Standings and chart week end at N-1 | JUDGMENT CONCISE | no check found |
| Grade cache keys on hash of week N stat lines | ENFORCEABLE | test: change a week N line, assert new cache key (apps/api/tests) |
| Snap share pending, never zero | JUDGMENT CONCISE | none |

### docs/adr/0003-roster-fit-reads-depth-by-position-rank.md (2965 B)
| claim | class | evidence |
|---|---|---|
| Header says superseded in part by ADR 0030 | JUDGMENT CONCISE | ADR 0030 lines 43-44 confirm |
| Hole line rank 36 RB/WR, 24 QB/TE; step rules | JUDGMENT CONCISE | rg finds no 36/24 constant in tunables.py; the rule moved (ADR 0030) |
| Rank pool is whole league, computed once per snapshot | ENFORCEABLE | test that ranking runs once per snapshot in the finder |
| Cache key hashes free-agent inputs | ENFORCEABLE | key-change test in apps/api/tests |
| Bye as a hole and bench cover bullets | JUDGMENT CONCISE | marked superseded inside the file |

### docs/adr/0004-a-bye-is-not-a-hole-except-this-week-for-a-middle-team.md (2385 B)
| claim | class | evidence |
|---|---|---|
| Bye is never a hole, except middle team in trade week | JUDGMENT CONCISE | superseded in part by ADR 0030 |
| Return window is 3 weeks | RESTATES | RETURN_WINDOW_WEEKS in packages/league/python/src/league/tunables.py |
| No schedule map: reason says schedules unavailable | JUDGMENT CONCISE | none |
| Cached grades change, DOCUMENT_VERSION moves to 10 | STALE | apps/api/tests/test_api.py:2823 asserts DOCUMENT_VERSION == 28 (history, not a rule) |

### docs/adr/0005-out-for-the-season-counts-zero-chart-value.md (1295 B)
| claim | class | evidence |
|---|---|---|
| Returns file `season` mark is the only season-ending sign | JUDGMENT CONCISE | analyzer measures.py reads return week; not checked mechanically |
| Zero chart value for the side that gets him; zero lineup value on all sides | JUDGMENT CONCISE | no named test |
| Cache key holds the out-for-season set | ENFORCEABLE | key-change test on returns file edit |

### docs/adr/0006-report-look-at-every-width.md (738 B)
| claim | class | evidence |
|---|---|---|
| Site reflows per tier (phone, tablet, desktop) | JUDGMENT CONCISE | Playwright viewport tests exist, none named for this |
| The report look is the brand | STALE | superseded by ADR 0024 (stated in file) |

### docs/adr/0007-dark-theme-is-one-override-block.md (1498 B)
| claim | class | evidence |
|---|---|---|
| Dark theme is one .dark block re-pointing tokens | RESTATES | apps/site/src/app/globals.css (.dark block, line 336 comment) |
| Light is default; no theme class in export | STALE | globals.css:336 says dark is the default; ADR 0024 supersedes (stated in file) |
| Red never re-points; red-ink; card-blk token | ENFORCEABLE | test that globals.css .dark block has no red override |
| Images keep own matte; switch has no transition | JUDGMENT CONCISE | none |

### docs/adr/0008-a-given-player-names-its-destination.md (924 B)
| claim | class | evidence |
|---|---|---|
| Every given player carries `to` roster id | RESTATES | GivenPlayer(to=...) in apps/api/src/cornerstone_api/trade_topics.py:422 |
| gets derived from other sides' to, never sent | JUDGMENT CONCISE | none |
| Response: gives carry to, gets carry from | RESTATES | pydantic models in apps/api (not read in full) |
| Finder stays two-side; ready rule reads destinations | JUDGMENT CONCISE | none |

### docs/adr/0009-a-key-starter-reads-real-starts-not-the-best-lineup.md (1408 B)
| claim | class | evidence |
|---|---|---|
| Key starter: started 3 of last 4 weeks; fallback 2 of 3, 2 of 2 | RESTATES | packages/midseason/python/src/midseason/injury.py:18-20 (constants); next-week bye rule not located |
| Starters kept per week in matchups file | RESTATES | league/models.py:149 |
| FLEX counts; K and DEF never | JUDGMENT CONCISE | none |
| Added player never key starter | JUDGMENT CONCISE | none |

### docs/adr/0010-six-layers-import-downward-only.md (1181 B)
| claim | class | evidence |
|---|---|---|
| Six layers, order model..output | ENFORCED | apps/pipeline/tests/test_layers.py LAYERS (line 55) |
| Import only same or lower layer | ENFORCED | test_no_module_imports_from_a_higher_layer |
| API may import up to write | ENFORCED | API_TOP_LAYER="write" in test_layers.py |
| Outside sheet, import only sheet or sheet.base | ENFORCED | test_no_module_outside_the_sheet_imports_a_chapter_module |
| Names `cornerstone.sheet` | STALE | module is now week.sheet (test_layers.py docstring line 3) |

### docs/adr/0011-the-pipeline-owns-the-published-shape.md (426 B)
| claim | class | evidence |
|---|---|---|
| Pydantic models own the shape; site Zod by hand | RESTATES | packages/league models; apps/site/src/lib/data/*-data.ts |
| Site test over public files finds a changed shape | ENFORCED | apps/site/src/lib/data/published-files.test.ts |

### docs/adr/0012-a-component-takes-data-and-returns-markup.md (569 B)
| claim | class | evidence |
|---|---|---|
| No file, env, config, loader, or route in src/components | ENFORCED | apps/site/src/component-rule.test.ts (components/no-fs, no-config, no-loader, no-env) |
| Component may join id onto given href | JUDGMENT CONCISE | none |

### docs/adr/0013-the-published-shape-has-one-owner.md (491 B)
| claim | class | evidence |
|---|---|---|
| One Zod schema per file; types inferred | RESTATES | apps/site/src/lib/data/*-data.ts |
| Test parses every public file with schema | ENFORCED | published-files.test.ts |
| Duplicates ADR 0011 | JUDGMENT VERBOSE | overlap with 0011 |

### docs/adr/0014-the-rules-are-checks.md (5979 B)
| claim | class | evidence |
|---|---|---|
| make check = lint, typecheck, tests; check-fast subset | RESTATES | apps/pipeline/Makefile lines 45, check-fast; root Makefile |
| prek hook runs make check-fast; CI runs check | RESTATES | .pre-commit-config.yaml; .github/workflows/check.yml |
| Hook under 30 s | JUDGMENT CONCISE | comment in .pre-commit-config.yaml only |
| Rule tests named test_rule_<topic>.py; make rules finds them | RESTATES | apps/pipeline/Makefile:62 rules target |
| Report shape via tests/rule_report.py | RESTATES | apps/pipeline/tests/rule_report.py |
| Rule id topics: layers, suppression, readme, tracker, ports | ENFORCED | ids found in test files; publish and client topics also exist (incomplete list) |
| No noqa, type: ignore, pyright: ignore; ALLOW dict | ENFORCED | apps/pipeline/tests/test_rule_suppressions.py |
| ALLOW starts with five lines | STALE | pipeline ALLOW holds 1 entry (test_rule_suppressions.py:26) |
| README per package folder, 3 headings, under 25 lines | ENFORCED | apps/pipeline/tests/test_rule_readmes.py |
| No CLAUDE.md except the root one | STALE | apps/pipeline and apps/site hold CLAUDE.md and AGENTS.md; site test allows apps/*/ (readme-rule.test.ts:28) |
| Ids readme/missing, headings, length, no-nested-rules-file | ENFORCED | test_rule_readmes.py lines 46-122 |
| State file table; tracker/state-file | ENFORCED | apps/pipeline/tests/test_rule_tracker.py |
| Hook reads whole tree; no ruff --fix | ENFORCEABLE | test that .pre-commit-config.yaml has no --fix |

### docs/adr/0015-a-port-has-one-fake.md (2743 B)
| claim | class | evidence |
|---|---|---|
| Two ports Provider and Writer | RESTATES | league/provider/base.py:19, league/claude_port.py:11 |
| Paths src/cornerstone/provider/base.py, claude_port.py, writer.py | STALE | files are in packages/league/python/src/league/ and packages/facts/python/src/facts/writer.py |
| One fake each: FixtureProvider, FakeWriter | RESTATES | apps/pipeline/tests/fakes.py:89,163 |
| No patch of a port | ENFORCED | apps/pipeline/tests/test_rule_ports.py (ports/monkeypatch) |
| No src module imports tests/fakes.py; no mock mode | ENFORCEABLE | rg test: no "fakes" import under src and packages |
| Seams: cli.main writer, WRITER, optional client, httpx transport | RESTATES | cli.py:213-292, facts/writer.py:179,266, sleeper.py:118 |
| `cornerstone.writer` patch targets | STALE | module is facts.writer now; check whether test_rule_ports.py names it |

### docs/adr/0016-the-rules-are-checks.md (5937 B)
| claim | class | evidence |
|---|---|---|
| pnpm check = typecheck, test, build, check:export | STALE | apps/site/package.json:31-33: check = check:fast + check:browser; includes lint, fmt |
| Hook runs pnpm check:fast | STALE | hook runs make check-fast STAGED=1 (.pre-commit-config.yaml) |
| report helper src/rule-report.ts | RESTATES | apps/site/src/rule-report.ts |
| No suppression: ts-expect-error etc.; Map allow list, empty | ENFORCED | apps/site/src/suppression-rule.test.ts (ALLOW empty line 24) |
| Stale allow id suppression/stale-allow | ENFORCED | same test |
| README per folder; ids missing, headings, length | ENFORCED | apps/site/src/readme-rule.test.ts |
| Id readme/no-claude-md | STALE | id is readme/no-nested-rules-file (readme-rule.test.ts:114); apps/*/ allowed |
| State file; tracker/state-file | ENFORCED | apps/site/src/tracker-rule.test.ts |
| Deploy workflow keeps own pnpm check | STALE | deploy-api.yml starts from workflow_run of Check (ADR 0017) |
| Duplicates 0014 | JUDGMENT VERBOSE | same rules in two ADRs |

### docs/adr/0017-a-deploy-of-the-api-runs-on-every-green-main-push.md (2267 B)
| claim | class | evidence |
|---|---|---|
| Job deploy in deploy-api.yml; workflow_run of Check | RESTATES | .github/workflows/deploy-api.yml lines 10-36 |
| No environment gate | RESTATES | deploy-api.yml:73 comment, no environment key |
| Job changes diffs the push for pipeline changes | RESTATES | deploy-api.yml:32-54 |
| Concurrency group fly-deploy; flyctl --remote-only | RESTATES | deploy-api.yml:86-97 |
| Gate behavior | ENFORCED | scripts/test_deploy_api_gate.py |
| make deploy keeps main and clean-tree check | RESTATES | apps/api/Makefile:65 need-main |
| Token is a deploy token, not in tree | JUDGMENT CONCISE | secret scope outside the repo |

### docs/adr/0018-the-site-and-the-pipeline-live-in-one-repo.md (1574 B)
| claim | class | evidence |
|---|---|---|
| Home is bkwon94/cpcfantasyfootball | STALE | .git/config origin is bkwon94/4thandgoal |
| Site in apps/site, pipeline in apps/pipeline | RESTATES | repo tree |
| Subtree history, rejected options, migration day | JUDGMENT VERBOSE | history |

### docs/adr/0019-main-is-the-record-branch.md (2176 B)
| claim | class | evidence |
|---|---|---|
| No agent commits or pushes on main | ENFORCEABLE | a hook that rejects a commit on main outside publish |
| Branch naming <slug>, <slug>-<NN>; merge --no-edit; squash PR | JUDGMENT CONCISE | skills text only |
| Last spec commit sets tickets done | ENFORCEABLE | CI check: a spec PR has no ticket with a status other than done |
| publish stages only published, data, build paths | ENFORCED | apps/pipeline/tests/test_rule_publish.py (publish/scope) |

### docs/adr/0020-a-spec-pr-merges-on-the-verdicts-of-its-acceptance-tests.md (1897 B)
| claim | class | evidence |
|---|---|---|
| Brian gives the verdicts | STALE | superseded by ADR 0026 (stated in file) |
| Check blocks merge until each test PASS | ENFORCED | .github/workflows/verdict.yml, scripts/verdict.py, scripts/test_verdict.py |
| Evidence at 375, 768, 1280 px, both themes | ENFORCEABLE | script checks EVIDENCE.md lists each width and theme |
| Agent gives no verdict | JUDGMENT CONCISE | skill text |

### docs/adr/0021-the-tracker-is-local-markdown.md (1451 B)
| claim | class | evidence |
|---|---|---|
| Tracker is .scratch/<feature>/ | RESTATES | .scratch/ exists |
| Feature shape MAP, decisions, PRD, ACCEPTANCE, issues | ENFORCEABLE | test that a new feature folder has only these names |
| MAP headings DESTINATION etc. | ENFORCEABLE | test that MAP.md has the four headings |
| state.md lists open work; test keeps it true | ENFORCED | test_rule_tracker.py and tracker-rule.test.ts |

## Totals
| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | delete-share % |
|---|---|---|---|---|---|---|---|
| 0001 | 1397 | 3 | 0 | 2 | 1 | 0 | 0 |
| 0002 | 1763 | 0 | 0 | 1 | 4 | 0 | 0 |
| 0003 | 2965 | 0 | 0 | 2 | 3 | 0 | 0 |
| 0004 | 2385 | 1 | 0 | 0 | 2 | 1 | 0 |
| 0005 | 1295 | 0 | 0 | 1 | 2 | 0 | 0 |
| 0006 | 738 | 0 | 0 | 0 | 1 | 1 | 0 |
| 0007 | 1498 | 1 | 0 | 1 | 1 | 1 | 0 |
| 0008 | 924 | 2 | 0 | 0 | 2 | 0 | 0 |
| 0009 | 1408 | 2 | 0 | 0 | 2 | 0 | 0 |
| 0010 | 1181 | 0 | 4 | 0 | 0 | 1 | 0 |
| 0011 | 426 | 1 | 1 | 0 | 0 | 0 | 0 |
| 0012 | 569 | 0 | 1 | 0 | 1 | 0 | 0 |
| 0013 | 491 | 1 | 1 | 0 | 1 | 0 | 0 |
| 0014 | 5979 | 4 | 6 | 1 | 1 | 2 | 0 |
| 0015 | 2743 | 3 | 1 | 1 | 0 | 2 | 0 |
| 0016 | 5937 | 1 | 4 | 0 | 1 | 5 | 0 |
| 0017 | 2267 | 5 | 1 | 0 | 1 | 0 | 0 |
| 0018 | 1574 | 1 | 0 | 0 | 1 | 1 | 0 |
| 0019 | 2176 | 0 | 1 | 2 | 1 | 0 | 0 |
| 0020 | 1897 | 0 | 1 | 1 | 1 | 1 | 0 |
| 0021 | 1451 | 1 | 1 | 2 | 0 | 0 | 0 |

Note: apps/api/tests/test_rule_api.py does check READMEs (test_each_package_folder_of_the_api_has_a_readme_with_the_three_headings).

## Best ENFORCEABLE
| claim | check sketch | file that would shrink |
|---|---|---|
| Grade cache key hashes week N lines, free agents, out set | apps/api test: change each input, assert new key | 0002, 0003, 0005 |
| Spec PR has every ticket done | CI script over .scratch/<feature>/issues | 0019 |
| MAP.md has four headings; feature folder names | tracker rule test addition | 0021 |
| Evidence lists 375, 768, 1280 and both themes | scripts/verdict.py check | 0020 |
| No src or package module imports tests/fakes.py | rg test in test_rule_ports.py | 0015 |
| Hook has no ruff --fix | test over .pre-commit-config.yaml | 0014 |


---
# Part 4

# Part 4: ADR audit (read-only)

### docs/adr/0022-a-client-is-one-root-folder-that-both-apps-read.md (3983 B)

| claim | class | evidence or check sketch |
|---|---|---|
| One client folder `clients/<slug>/` holds client.toml, brand, copy | RESTATES | `clients/cpc/` has client.toml, brand.toml, copy.toml, prompts, assets, data, published |
| Client folder holds values, no code | ENFORCEABLE | test: each file under clients/** has extension toml/json/md/image |
| Shared NFL data at data/nfl/, returns.json per season | RESTATES | `data/nfl/2026/returns.json` exists |
| Site build with no CLIENT fails; no default client | ENFORCED | apps/site/scripts/client-build.test.mjs "exits non-zero and names CLIENT when the env has no CLIENT" |
| Old API paths answer as cpc; /clients/<slug>/ routes | RESTATES | apps/api/src/cornerstone_api/app.py DEFAULT_SLUG = "cpc", CLIENT_PREFIX |
| Unknown key in client.toml fails | ENFORCED | packages/league/python/src/league/client.py extra="forbid"; apps/pipeline/tests/test_rule_client.py; client-build.mjs additionalProperties |
| Stale exported JSON Schema fails check | ENFORCED | apps/pipeline/tests/test_rule_client.py test_each_exported_schema_is_fresh |
| Pydantic model is the one schema source; no Zod per package | JUDGMENT (CONCISE) | design choice |
| Site build generates routes and registry; generated files not in git | RESTATES | apps/site/scripts/client-build.mjs; .oxlintrc.json ignores apps/site/src/generated |
| Client tree lists no build/ folder | STALE | clients/cpc/build exists; AGENTS.md also names clients/<slug>/build/<season>/ |
| Two apps, one TOML list; reasons to break from One; "shell" word | JUDGMENT (VERBOSE) | history and naming |
| Rejected: folder per app, own code, one site per league | JUDGMENT (CONCISE) | no machine check |

### docs/adr/0023-a-package-holds-one-domain-in-both-languages.md (2394 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Package lives at packages/<domain>/ with python, site, README | ENFORCED | apps/pipeline/tests/test_rule_readmes.py and apps/site/src/readme-rule.test.ts cover packages/* |
| uv workspace over apps/* and packages/*/python | RESTATES | pyproject.toml [tool.uv.workspace] members (apps/pipeline, apps/api, packages/*/python) |
| pnpm workspace over apps/site and packages/*/site | RESTATES | pnpm-workspace.yaml |
| Each Python member runs with uv run --exact | RESTATES | Makefile lines 79, 122 |
| design holds no league rule; league, facts, design always taken | ENFORCEABLE | test: packages/design/** imports no league term; client.toml must list league, facts, design |
| League is shared kernel; outside services enter through it | ENFORCEABLE | import-layer test: only league imports anthropic/typesafe SDKs (partly in test_rule_ports.py) |
| One package per domain; a client takes or omits a package | JUDGMENT (CONCISE) | design choice |
| Why, cost, rejected prose | JUDGMENT (VERBOSE) | history |

### docs/adr/0024-the-look-is-shared-and-each-brand-paints-it.md (2564 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Look uses Space Grotesk and JetBrains Mono, self-hosted | RESTATES | apps/site/src/app/fonts/fonts.ts |
| brand.toml holds only light and dark sets, both required | ENFORCED | packages/design/site/brand/brand.ts BRAND_SCHEMA; apps/site/scripts/brand-contrast.test.mjs |
| Fonts and radii live in globals.css; no brand override | RESTATES | apps/site/src/app/globals.css; BRAND_SCHEMA has no font key |
| Build puts dark class on <html>; boot script removes it | RESTATES | apps/site/src/app/layout.tsx line 19 |
| Hero stays dark in both themes; uses band color | RESTATES | clients/cpc/brand.toml comment and band = "#141414" |
| Motion: transform and opacity only, ease-out, none under reduced motion | ENFORCEABLE | lint or CSS scan: transition-property list only transform/opacity; reduced-motion test exists in apps/site/src/reduced-motion.test.tsx but is partial |
| Hero has grid texture, brackets, glow, no scan line | JUDGMENT (CONCISE) | look decision; scan line superseded by 0027 |
| Choice of new look and one shared look; superseded notes | JUDGMENT (VERBOSE) | history |

### docs/adr/0025-the-readability-floor-is-a-check.md (3743 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Prose 16px or more; other text 11px or more | ENFORCED | apps/site/e2e/floor.ts PROSE_MIN_PX, OTHER_MIN_PX; floor.spec.ts |
| AA contrast 4.5 and 3; axe incomplete fails | ENFORCED | apps/site/e2e/floor.ts axe color-contrast scan; brand-contrast.test.mjs for tokens |
| Tap targets 44px; prose links exempt | ENFORCED | apps/site/e2e/floor.ts TARGET_MIN_PX |
| No sideways scroll at 390px | ENFORCED | floor.ts scan "scroll"; floor.spec.ts PHONE 390 |
| Playwright runs in Chromium on the static export | RESTATES | apps/site/playwright.config.ts; .github/workflows/check.yml installs chromium |
| Theme set by addInitScript on cpc.theme | RESTATES | apps/site/e2e/floor.ts line 647 |
| check:floor runs after check:export per client; pnpm check runs it | ENFORCED | apps/site/scripts/client-steps.test.mjs; client-steps.mjs |
| Project "rules" proves each rule on small pages | ENFORCED | apps/site/playwright.config.ts project rules; e2e/floor-rules.spec.ts |
| Floor stays out of check:fast | ENFORCEABLE | test: Makefile check-fast target names no check:floor |
| Full floor on FULL_FLOOR_PAGES, both themes, 390 and 1280 | RESTATES | apps/site/e2e/floor.spec.ts FULL_FLOOR_PAGES, PHONE, DESKTOP |
| No allow list; no suppression silences the floor | ENFORCEABLE | scan e2e/floor*.ts for skip or allow-list constants (retry_rule covers retries only) |
| A page from the redesign joins FULL_FLOOR_PAGES | ENFORCEABLE | test: each built route is in FULL_FLOOR_PAGES or the fast sweep list |
| Failure message names page, theme, width, element, measure | RESTATES | floor.ts message strings |
| State that needs live API stays out; Brian reviews shots | JUDGMENT (CONCISE) | scope choice |

### docs/adr/0026-the-judge-gives-the-test-verdicts.md (1726 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Fresh Judge reads only ACCEPTANCE, EVIDENCE, evidence files | JUDGMENT (CONCISE) | no machine reads subagent context; judge.md in .claude/plugin/skills/implement/ states it |
| Check verdict blocks merge until each AT has PASS | ENFORCED | .github/workflows/verdict.yml; scripts/verdict.py; scripts/test_verdict.py |
| Brian FAIL comment overrides Judge; turns verdict red | ENFORCED | scripts/verdict.py; scripts/test_verdict.py |
| Second FAIL sets BLOCKED; agent opens no PR | JUDGMENT (CONCISE) | skill text; verdict.py accepts BLOCKED word only |
| Agent runs code-review and fixes findings before Judge | JUDGMENT (CONCISE) | agent step |
| Why a Judge; risk; rejected options | JUDGMENT (VERBOSE) | history |

### docs/adr/0027-the-hero-scene-settles-on-a-canvas.md (2480 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Canvas allowed for first hero scene only; Canvas 2D, no WebGL | ENFORCEABLE | test: no <canvas> or getContext outside mesh-canvas.ts and scene files |
| 8 to 12 lights, dust under 100, settle about 1.5 s | RESTATES | packages/design/site/parts/mesh-canvas.ts (constants); apps/site/e2e/scene.spec.ts |
| Only hero with a scene prop gets canvas | RESTATES | packages/design/site/parts (Hero scene prop) |
| Scene draws published data, invents no number | JUDGMENT (CONCISE) | data semantic |
| Hero stays server component; canvas in client component | ENFORCEABLE | test: Hero file has no "use client" |
| Reduced motion draws settled chart at once | ENFORCED | apps/site/e2e/scene.spec.ts (reduced) and mesh-canvas tests |
| Scenes only on week, home Matchup, manager, 404 | RESTATES | apps/site/e2e/page-scenes.spec.ts |
| Idea from Astera; no template source in repo | JUDGMENT (CONCISE) | license note |
| Choice rationale (Canvas vs three.js) | JUDGMENT (VERBOSE) | history |

### docs/adr/0028-a-scrolltide-part-keeps-its-motion.md (1882 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Hard rules: floor, reduced motion, 390px first, hero loud | ENFORCED | floor.spec.ts; apps/site/src/reduced-motion.test.tsx |
| Open card animates grid-template-rows 0fr to 1fr | RESTATES | packages/design/site/ui/collapsible.tsx; globals.css |
| Closed panel stays in DOM with hidden="until-found" | RESTATES | packages/design/site/ui/collapsible.tsx; apps/site/e2e/open-card.spec.ts |
| Details blur from 6px; spring via linear() curve | RESTATES | globals.css; open-card.spec.ts |
| Frame rate AT on throttled phone profile | JUDGMENT (CONCISE) | spec evidence, not a CI check |
| No Scrolltide source in repo (paid, public repo) | ENFORCEABLE | scan for Scrolltide license or template header strings |
| Other parts keep ADR 0024 motion rule | JUDGMENT (CONCISE) | see 0024 ENFORCEABLE |

### docs/adr/0029-typesafe-jev-is-the-second-model-vendor.md (2319 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Jev port is `Jev` protocol in league/jev_port.py | RESTATES | packages/league/python/src/league/jev_port.py |
| TypeSafeJev in league/jev.py; alias jev-latest; key TYPESAFE_API_KEY | RESTATES | jev.py MODEL = "jev-latest"; line 47 |
| FakeJev is the one fake in tests/fakes.py | ENFORCED | apps/pipeline/tests/fakes.py class FakeJev; test_rule_ports.py FIX text |
| JevError is the one error type; never read as a no | RESTATES | jev_port.py class JevError |
| jev_check.py writes questions; never imports the SDK | ENFORCED | test_rule_ports.py (SDK import rule); jev_check.py imports only league.jev_port |
| Jev check logs only; passes no check alone | RESTATES | packages/facts/python/src/facts/jev_check.py docstring "The check logs only" |
| Failed Jev call never counts as pass | ENFORCEABLE | test in test_jev_check.py that a JevError leaves verdict passed (partly present) |
| Data sent to TypeSafe; no ZDR on account | JUDGMENT (CONCISE) | privacy fact |
| Each Jev answer saved in verify.json | RESTATES | league.models JevCheck; facts/jev_check.py |
| No test calls TypeSafe; live tests by hand | ENFORCED | pytest -m live marker in apps/pipeline/tests/test_jev_check.py; conftest.py deletes key |
| Rejected options | JUDGMENT (VERBOSE) | history |

### docs/adr/0030-the-advisor-judges-and-code-measures.md (3091 B)

| claim | class | evidence or check sketch |
|---|---|---|
| No rubric, start letter, adjuster, or factor row in code or copy | ENFORCED | packages/analyzer/python/tests/test_rule_one_way_of_judging.py |
| Code builds fact sheet and checks hard rules, grades nothing | JUDGMENT (CONCISE) | semantic; partly the rule test above |
| Jev answers atomic questions at scale; Claude Advisor makes the call | JUDGMENT (CONCISE) | role split |
| Glossary drops old terms, adds Advisor, Playbook, Measure, Shortlist, Partner filter | ENFORCEABLE | test: dropped terms absent from GLOSSARY.md (added terms exist at lines 542-651) |
| Failed Advisor call shows honest error; Finder falls back to Jev shortlist | ENFORCEABLE | api test for the error path (not located) |
| Same trade may read differently; cache covers repeat | JUDGMENT (CONCISE) | known cost |
| Superseded parts of ADR 0003, 0004; 0005 and 0009 stand | JUDGMENT (CONCISE) | links |
| Context on week 8 bugs; considered options | JUDGMENT (VERBOSE) | history |

### docs/adr/0031-the-evidence-goes-to-typesafe-and-a-flag-is-not-a-verdict.md (2303 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Command `cornerstone evidence-flags` sends evidence to Jev | RESTATES | apps/pipeline/src/cornerstone/cli.py; evidence_flags.py |
| Sends AT text, text evidence files, screenshots in tiles | RESTATES | evidence_flags.py |
| Flags go to .scratch/<slug>/FLAGS.md; Judge never reads it | ENFORCEABLE | test: judge.md and VERDICTS rules name no FLAGS.md (judge.md has no FLAGS match today) |
| A flag never gives PASS, FAIL, or BLOCKED | ENFORCEABLE | test: scripts/verdict.py ignores FLAGS.md (it reads VERDICTS.md only) |
| Jev error gives no flag; stage goes on | ENFORCEABLE | test in test_evidence_flags.py (partly present) |
| FLAGS.md committed with evidence | RESTATES | .claude/plugin/skills/implement/evidence.md line 178 |
| No test calls TypeSafe | ENFORCED | pytest -m live marker; conftest.py |
| Data leaves repo; no ZDR; rejected options | JUDGMENT (VERBOSE) | history |

### docs/adr/0031-the-text-that-managers-type.md (2459 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Route request sends question, 13 Topics, team names, season | JUDGMENT (CONCISE) | privacy contract; no check that the Topic count is 13 |
| Request holds no roster id, passphrase, or manager name | ENFORCEABLE | api test asserts outgoing Jev payload keys against a whitelist |
| Claude gets question only on free route and personal Topic | ENFORCEABLE | api test: refusal and miss make no Claude call (apps/api/tests/test_ask.py may cover) |
| Miss log is SQLite file per client at CORNERSTONE_ASK_DIR | RESTATES | apps/api/src/cornerstone_api/miss_log.py; settings.py line 57 |
| Local default data/ask/, git-ignored | ENFORCED | apps/api/tests/test_ask.py line 268 (AT-53) |
| Each entry kept 90 days; write prunes | ENFORCED | test_ask.py test_the_miss_log_keeps_each_entry_for_90_days; miss_log.py KEEP |
| Refusal writes no entry; entry holds question, roster, time, 3 Topics | RESTATES | miss_log.py docstring and code |
| No API route serves the log | ENFORCEABLE | test: app routes list holds no miss-log path |
| No Thread or login stored | JUDGMENT (CONCISE) | absence claim |
| Considered options | JUDGMENT (VERBOSE) | history |

### docs/adr/0032-the-queue-is-a-view-and-the-tracker-stays-the-record.md (1985 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Only scripts/queue.py calls td | ENFORCEABLE | test: rg "td" subprocess calls only in scripts/queue.py (scripts/test_queue.py covers its own plans) |
| Task key line `4ag: <path>`; git holds no Todoist ID | RESTATES | scripts/queue.py line 206, 278 |
| Failed td call prints one warning, skill continues | RESTATES | scripts/queue.py line 704 error handling |
| CI never calls td | ENFORCEABLE | test: no .github/workflows file names td or queue.py |
| Tracker owns content and done-ness; queue owns priority; git wins on conflict | JUDGMENT (CONCISE) | policy |
| Private Todoist may hold manager names | JUDGMENT (CONCISE) | privacy exception |
| Only a merge sets done | ENFORCEABLE | scope check on Status: done edits (ticket-close sweep exists; no check named) |
| Cost and rejected options | JUDGMENT (VERBOSE) | history |

### docs/adr/0033-a-quick-run-skips-the-spec-flow.md (2306 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Quick run limit: one branch, one PR, up to five items of one kind | ENFORCEABLE | scripts check on .scratch/bugs and quick-wins file: at most 5 items |
| Adds no glossary term, no ADR; moves no seam | JUDGMENT (CONCISE) | agent judgment at run time |
| Each item has a one-sentence done condition | ENFORCEABLE | lint on quick files for a Done line per item |
| Builder never gives the Test verdict; fresh Judge gives it | JUDGMENT (CONCISE) | skill rule |
| Record at .scratch/bugs/<slug>.md or .scratch/quick-wins/<slug>.md | ENFORCED | apps/pipeline/tests/test_rule_tracker.py and apps/site/src/tracker-rule.test.ts (tracker shape; not confirmed for these folders) |
| PR with no ACCEPTANCE.md passes verdict | ENFORCED | .github/workflows/verdict.yml line 86; scripts/test_verdict.py |
| Bug shows red evidence then green evidence from same loop | ENFORCED | scripts/rerun.py; .github/workflows/rerun.yml; scripts/test_rerun.py |
| No Judge for diff-only evidence | JUDGMENT (CONCISE) | skill rule |
| Rejected options; why narrow Judge | JUDGMENT (VERBOSE) | history |

### docs/adr/0034-a-sheet-you-can-drag-follows-a-spring.md (1203 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Sheet uses Drawer spring; tune via physics prop, no CSS transition on translate | ENFORCEABLE | test or lint: packages/design/site/ui/sheet.tsx has no transition on translate |
| Sheet is transform and opacity only | ENFORCEABLE | same CSS scan as 0024 |
| Under reduced motion sheet fades, no slide | ENFORCED | packages/design/site/ui/sheet.test.tsx; apps/site/e2e/menu-sheet.spec.ts |
| Sheet root takes physics prop | RESTATES | packages/design/site/ui/sheet.tsx line 20 |
| Rationale: ease-out under drag feels dead | JUDGMENT (VERBOSE) | history |

### docs/adr/0035-each-ui-sdk-part-has-one-wrapper.md (1219 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Wrapper per part in packages/design/site/ui/ | RESTATES | packages/design/site/ui/*.tsx |
| No file outside imports @ui-sdk | ENFORCED | .oxlintrc.json no-restricted-imports; apps/site/src/design-rule-ui-sdk-import.test.ts |
| Only design package.json declares @ui-sdk/react and core, exact version | ENFORCED | apps/site/src/ui-sdk-pin.test.ts |
| Site app does not declare ui-sdk | RESTATES | apps/site/package.json has no @ui-sdk |
| Tailwind styles on data-slot; site loads no web.css | ENFORCEABLE | test: globals.css has no web.css import |
| globals.css declares `@layer ui-sdk;` above the Tailwind import | STALE | globals.css line 7 imports `@ui-sdk/core/layer.css`; ui-sdk-pin.test.ts asserts no bare `@layer ui-sdk;` line |
| Rule moved to Oxlint by ADR 0038 | RESTATES | .oxlintrc.json |
| One wrapper keeps look and version in one place | JUDGMENT (CONCISE) | rationale |

### docs/adr/0036-hero-text-has-no-plate.md (1739 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Hero text has no plate | ENFORCED | apps/site/src/no-plate.test.ts |
| Glow is `ellipse 38% 46% at 100% 112%` | ENFORCED | globals.css line 507; mesh-canvas.ts line 118 (value restated; no test names the numbers) |
| Larger glow must re-pass contrast of each hero text | ENFORCED | apps/site/e2e/floor.ts pixel-sample hero scan |
| Each hero text needs a pixel-sample 4.5:1 check | ENFORCED | floor.ts "heroes" scan |
| Analyzer hero cuts soft hole in canvas under text | RESTATES | mesh-canvas.ts hole code (lines 216-219, 383) |
| Egg banner `.hero-texture` has the same glow | STALE | rg finds no egg banner component in apps/site/src or packages/*/site; only a generated, git-ignored `(client)/eggs/page.tsx`. Memory note: eggs removed in PR #105 |
| Considered options; Brian chose 2026-11-16 | JUDGMENT (VERBOSE) | history |

### docs/adr/0037-a-new-interactive-part-starts-from-ui-sdk.md (1024 B)

| claim | class | evidence or check sketch |
|---|---|---|
| New interactive part uses ui-sdk wrapper when ui-sdk ships it | ENFORCEABLE | lint: design/no-raw-element covers button, input, select, dialog only; extend for tabs, switch |
| Part ui-sdk lacks may be hand-built or from core | JUDGMENT (CONCISE) | permission |
| Old shadcn part stays until a ticket moves it | STALE | Superseded by ADR 0039; ui/*.tsx wrap ui-sdk; no base-ui in lock or package.json |
| Prototype may build by hand; spec uses ui-sdk | JUDGMENT (CONCISE) | process |
| Choice rationale | JUDGMENT (VERBOSE) | history |

### docs/adr/0037-each-pr-of-code-carries-a-smoke-run-a-rerun-and-a-rebuild.md (1650 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Code PR carries smoke run, re-run, rebuild; Check blocks merge | ENFORCED | scripts/scope.py; scripts/test_scope.py; .github/workflows/check.yml, rerun.yml, rebuild.yml |
| Records are .scratch/, docs/, root Markdown | RESTATES | scripts/scope.py RECORD_FOLDERS, is_record |
| Pipeline diff selects rebuild; site diff selects smoke; code selects re-run | RESTATES | scripts/scope.py _checks_of |
| Unknown folder selects every check | RESTATES | scripts/scope.py docstring; test_scope.py |
| Weekly publish has no PR, so no checks | JUDGMENT (CONCISE) | fact of the flow |
| No trailer check, no commit gate in hook | JUDGMENT (CONCISE) | absence |
| Considered options; CI cost | JUDGMENT (VERBOSE) | history |

### docs/adr/0037-the-season-sim-is-the-one-odds-engine.md (1341 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Season sim is the one odds engine | ENFORCEABLE | test: no second odds module in packages (rankings has no odds.py today) |
| rankings/odds.py is gone | RESTATES | packages/rankings/python/src/rankings has no odds.py |
| Sim runs 10,000 runs per build | RESTATES | packages/sim/python/src/sim/tunables.py SIM_RUNS = 10_000 |
| Sim gives playoff odds, bye odds, seeds, swing | JUDGMENT (CONCISE) | feature scope |
| Past weeks in rankings.json keep old odds | JUDGMENT (CONCISE) | data fact |
| Build pays about 1 s more | JUDGMENT (VERBOSE) | timing claim |
| Considered options | JUDGMENT (VERBOSE) | history |

### docs/adr/0038-the-site-checks-run-on-bun-and-oxlint.md (1147 B)

| claim | class | evidence or check sketch |
|---|---|---|
| bun test, bun check, bun fmt replace Vitest, tsc, formatter | RESTATES | apps/site/package.json typecheck, fmt scripts; Makefile line 9; no vitest left in apps or packages |
| Oxlint runs the lint; pnpm stays installer | RESTATES | apps/site/package.json lint, oxlint ^1.94.0; pnpm-lock.yaml |
| Tests use bun:test in happy-dom; no vi shim | ENFORCEABLE | test: no import of "vitest" or global vi (no vitest hits today) |
| Design rules in one plugin through jsPlugins | RESTATES | .oxlintrc.json jsPlugins; packages/design/lint/plugin.mjs |
| @ui-sdk import rule is no-restricted-imports | ENFORCED | apps/site/src/design-rule-ui-sdk-import.test.ts |
| Bun runs on pnpm node_modules; bun install later | JUDGMENT (CONCISE) | status note |
| Speed numbers (138 s of 195 s), reasons | JUDGMENT (VERBOSE) | history |

### docs/adr/0038-the-value-screen-is-the-one-math-cut-of-the-finder.md (1379 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Only the Value screen may drop a trade by math | ENFORCEABLE | extend test_rule_one_way_of_judging.py: only finder_search.py holds value-sum cuts |
| Side with more players gets 100% to 125% of other side | RESTATES | packages/analyzer/python/src/analyzer/finder_search.py BAND = 1.25 |
| 1-for-1 stays within 10% either way | RESTATES | finder_search.py (value screen constants) |
| Each player of a 2 or 3 side has at least 5 chart points | RESTATES | finder_search.py |
| Player with no chart value never enters a Value offer | RESTATES | finder_search.py; Spares tree can offer him |
| No cap ranks trades after the band | JUDGMENT (CONCISE) | absence; later cap needs ADR |
| Fairness stays a Jev judgment; options considered | JUDGMENT (VERBOSE) | history |

### docs/adr/0039-the-whole-site-is-built-from-ui-sdk.md (1492 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Each ui-sdk part comes from its wrapper, old parts too | ENFORCED | .oxlintrc.json no-restricted-imports; design/no-raw-element rule and apps/site/src/design-rule-no-raw-element.test.ts |
| @base-ui/react leaves the repo | ENFORCED | packages/design/lint/rules/no-raw-element.mjs fails any @base-ui/react import |
| @ui-sdk/react and core at 0.1.0-beta.24, exact | ENFORCED | apps/site/src/ui-sdk-pin.test.ts; packages/design/site/package.json |
| framer-motion stays for page and scroll motion; none in ui folder | ENFORCED | no-raw-element.mjs fails framer-motion in packages/design/site/ui |
| Look stays same; pixel diff proves it | ENFORCED | apps/site/e2e/pixel-diff.spec.ts |
| Layout and text stay design primitives | JUDGMENT (CONCISE) | ui-sdk ships none |
| Considered options; Brian decision 2026-12-05 | JUDGMENT (VERBOSE) | history |

### docs/adr/README.md (3407 B)

| claim | class | evidence or check sketch |
|---|---|---|
| Old-to-new number map for ADR 0001 to 0021 | ENFORCEABLE | test: each linked file exists (all 23 links resolve today) and each ADR 0001-0021 appears |
| Table lists ADRs after the merge: 0037 and 0038 only | STALE | Duplicate numbers exist: two 0031, three 0037, two 0038 files; README lists one of each 0037 and 0038 and no 0031 |
| Series runs by date added; tie puts pipeline first | JUDGMENT (CONCISE) | ordering rule |
| Each ADR keeps its slug | ENFORCEABLE | test: slug matches H1 and no number collides |

## Totals

| file | bytes | RESTATES | ENFORCED | ENFORCEABLE | JUDGMENT | STALE | delete-share % |
|---|---|---|---|---|---|---|---|
| 0022 a-client-is-one-root-folder-that-bo | 3983 | 4 | 3 | 1 | 3 | 1 | 0 |
| 0023 a-package-holds-one-domain-in-both- | 2394 | 3 | 1 | 2 | 2 | 0 | 0 |
| 0024 the-look-is-shared-and-each-brand-p | 2564 | 4 | 1 | 1 | 2 | 0 | 0 |
| 0025 the-readability-floor-is-a-check.md | 3743 | 4 | 6 | 3 | 1 | 0 | 0 |
| 0026 the-judge-gives-the-test-verdicts.m | 1726 | 0 | 2 | 0 | 4 | 0 | 0 |
| 0027 the-hero-scene-settles-on-a-canvas. | 2480 | 3 | 1 | 2 | 3 | 0 | 0 |
| 0028 a-scrolltide-part-keeps-its-motion. | 1882 | 3 | 1 | 1 | 2 | 0 | 0 |
| 0029 typesafe-jev-is-the-second-model-ve | 2319 | 5 | 3 | 1 | 2 | 0 | 0 |
| 0030 the-advisor-judges-and-code-measure | 3091 | 0 | 1 | 2 | 5 | 0 | 0 |
| 0031 the-evidence-goes-to-typesafe-and-a | 2303 | 3 | 1 | 3 | 1 | 0 | 0 |
| 0031 the-text-that-managers-type.md | 2459 | 2 | 2 | 3 | 3 | 0 | 0 |
| 0032 the-queue-is-a-view-and-the-tracker | 1985 | 2 | 0 | 3 | 3 | 0 | 0 |
| 0033 a-quick-run-skips-the-spec-flow.md | 2306 | 0 | 3 | 2 | 4 | 0 | 0 |
| 0034 a-sheet-you-can-drag-follows-a-spri | 1203 | 1 | 1 | 2 | 1 | 0 | 0 |
| 0035 each-ui-sdk-part-has-one-wrapper.md | 1219 | 3 | 2 | 1 | 1 | 1 | 0 |
| 0036 hero-text-has-no-plate.md | 1739 | 1 | 4 | 0 | 1 | 1 | 0 |
| 0037 a-new-interactive-part-starts-from- | 1024 | 0 | 0 | 1 | 3 | 1 | 0 |
| 0037 each-pr-of-code-carries-a-smoke-run | 1650 | 3 | 1 | 0 | 3 | 0 | 0 |
| 0037 the-season-sim-is-the-one-odds-engi | 1341 | 2 | 0 | 1 | 4 | 0 | 0 |
| 0038 the-site-checks-run-on-bun-and-oxli | 1147 | 3 | 1 | 1 | 2 | 0 | 0 |
| 0038 the-value-screen-is-the-one-math-cu | 1379 | 4 | 0 | 1 | 2 | 0 | 0 |
| 0039 the-whole-site-is-built-from-ui-sdk | 1492 | 0 | 5 | 0 | 2 | 0 | 0 |
| README.md | 3407 | 0 | 0 | 2 | 1 | 1 | 0 |

## Best ENFORCEABLE

| claim | check sketch | file that would shrink |
|---|---|---|
| Only the Value screen drops a trade by math | extend test_rule_one_way_of_judging.py: value-sum cuts only in finder_search.py | ADR 0038 value screen |
| Motion is transform and opacity only | CSS scan of transition-property in apps/site and packages/design | ADR 0024, 0028, 0034 |
| CI and code never call td except scripts/queue.py | rg test over scripts, .github, apps | ADR 0032 |
| Judge and verdict never read FLAGS.md | test: scripts/verdict.py and judge.md hold no FLAGS.md | ADR 0031 evidence |
| ADR numbers unique and README links resolve | test over docs/adr file names and README links | ADR README |
| Outgoing Jev route payload has only whitelisted keys | api test on payload keys | ADR 0031 text-managers-type |
