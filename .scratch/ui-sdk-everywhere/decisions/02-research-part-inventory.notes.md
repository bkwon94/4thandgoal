# 02 notes: which ui-sdk part replaces each part

Summary: the site has 14 wrappers, 48 hand-built interactive spots in 16 groups, and 30 avatar and headshot images. All of them map to a ui-sdk part at `0.1.0-beta.24`, except 2 that need a build from `@ui-sdk/core`.
Two wrappers, `ui/dialog.tsx` and `ui/select.tsx`, have no user. `ui/input.tsx`, `ui/label.tsx`, and `ui/popover.tsx` have one user each.
`framer-motion` sits in 59 `.tsx` files, not about 70. 2 files hold only motion inside a part, 3 files hold both kinds, and 54 files hold only page motion.
No test or CSS rule outside `packages/design/site/ui/` reads a `data-slot` of a Base UI or shadcn wrapper. Each slot that a test reads now is a ui-sdk slot or a slot on a plain element, so the move breaks no slot read today.
The proposed order has 11 tickets after the bump. The wrappers with no user go first, and the eggs dialogs and the lint go last.

## Method and sources

- Packages: `https://registry.npmjs.org/@ui-sdk/react/-/react-0.1.0-beta.24.tgz` and `.../@ui-sdk/core/-/core-0.1.0-beta.24.tgz`, unpacked to `/private/tmp/claude-503/s/483131749603/scratchpad/uisdk02/`. No package script ran.
- Citation form: `react@24:<path>` and `core@24:<path>` are paths inside the unpacked packages. A repo path is from the worktree root.
- The part list comes from the `exports` map of `react@24:package.json`. It has 66 entry points, such as `./avatar`, `./meter`, `./tabs`, `./radio`, `./checkbox`, `./password-input`, `./field`, `./tooltip`, `./toast`, `./timeline`, `./separator`, and `./progress`.
- The `data-slot` rule: a part sets `data-slot` to the component name for the root and to `<name>-<slot>` for each other part (`core@24:dist/foundation/kernel/part.js:225`). A part keeps its own `data-slot` over one that you pass (`react@24:docs/styling-and-animation.md:27`). Each slot value below comes from the "Data Attributes" section of `react@24:docs/components/<part>.md`, or from the `slots` map in core when the docs list none.
- The scope is `apps/site/src` and `packages/*/site`: 366 `.tsx` files, 235 of them not tests.
  - `rg --files -g '*.tsx' -g '!*.test.tsx' apps/site/src packages/*/site | wc -l` gives 235.
- The site tests run on `bun test` with happy-dom (ADR 0038, `apps/site/AGENTS.md`). No test runs on Vitest. The "vitest" tests of the question are the `bun test` files.
- Counts use rg. Each section gives its command. `G` below stands for `-g '*.tsx' -g '!*.test.tsx' apps/site/src packages/*/site`.
- A count of JSX uses comes from the import list of each file. Each imported name was counted as `<Name` in that file.

## 1. Part inventory and the ui-sdk part for each

### 1a. The wrappers in `packages/design/site/ui/`

Commands:

- Users of a wrapper: `rg -l "ui/<wrapper>['\"]" G`.
- JSX uses: `rg -c "<Button\b" G`, and the same for each name that a file imports.

| Wrapper | Source now | Users, non-test files | JSX uses | ui-sdk part at beta.24 | Notes |
| --- | --- | --- | --- | --- | --- |
| `button.tsx` | Base UI `@base-ui/react/button` (`button.tsx:7`) | 48 | 84: 80 with `variant="plain"`, 4 with the default variant | `Button` (`react@24:docs/components/button.md`) | The 4 default buttons are `passphrase-dialog.tsx:82`, `trade-form.tsx:522`, `analyzer.tsx:183`, and `trade-finder.tsx:512`, all in `packages/analyzer/site/form/`. They need the cva classes. The `ghost` and `outline` variants are used only in `ui/dialog.tsx:76` and `:112`. The slot `button` stays the same. |
| `pending-button.tsx` | ui-sdk `Button` | 3: `grade-bar.tsx`, `trade-form.tsx`, `trade-finder.tsx` | 4 | `Button`, already | It is on ui-sdk now. See open point 2. |
| `collapsible.tsx` | ui-sdk `Collapsible` | 4: `ledger.tsx`, `sim-page.tsx`, `trade-finder.tsx`, `site-answer.tsx` | 12 | `Collapsible`, already | No change. |
| `dialog.tsx` | Base UI `@base-ui/react/dialog` (`dialog.tsx:10`) | 0 | 0 | `Dialog` (`react@24:docs/components/dialog.md`) | The lint names this wrapper for a raw `<dialog>` (`packages/design/lint/rules/no-raw-element.mjs:11`). The eggs cards in 1b become its first users. |
| `input.tsx` | Base UI `@base-ui/react/input` (`input.tsx:8`) | 1: `passphrase-dialog.tsx:10` | 1 | `Input` (`react@24:docs/components/input.md`) | The slot `input` stays the same. |
| `label.tsx` | plain `<label>` (`label.tsx:14`) | 1: `passphrase-dialog.tsx:11` | 1 | `Label` (`core@24:dist/components/label/label.js:138`) | The slot `label` stays the same. |
| `popover.tsx` | Base UI `@base-ui/react/popover` (`popover.tsx:10`) | 1: `packages/managers/site/page/grade-popover.tsx:15` | 5 | `Popover` (`react@24:docs/components/popover.md`) | The CSS variables `--transform-origin` and `--available-height` have the same names in ui-sdk (`popover.md:1298` to `1302`). |
| `scroll-area.tsx` | ui-sdk `ScrollArea` | 1: `packages/analyzer/site/form/trade-block.tsx` | 3 | `ScrollArea`, already | No change. |
| `segmented-control.tsx` | ui-sdk `SegmentedControl` | 3: `goal-switch.tsx`, `trade-finder.tsx`, `mode-switch.tsx` | 11 | `SegmentedControl`, already | No change. |
| `select.tsx` | Base UI `@base-ui/react/select` (`select.tsx:10`) | 0 | 0 | `Select` (`react@24:dist/select.d.ts`), with `SelectScrollUpArrow` and `SelectScrollDownArrow` | Two slots change. See section 3. |
| `sheet.tsx` | ui-sdk `Drawer` | 11 | 57 | `Drawer`, already | Ticket 01 covers the bump risk. |
| `stop-card.tsx` | ui-sdk `Popover` | 1: `apps/site/src/app/front-door/tour.tsx` | 4 | `Popover`, already | No change. |
| `toggle-group.tsx` | ui-sdk `Toggle`, `ToggleGroup` | 4: `analyzer/.../trade-block.tsx`, `week-card.tsx`, `goal-switch.tsx`, `in-playoffs.tsx` | 8 | `Toggle` and `ToggleGroup`, already | No change. |
| `bar-chart.tsx` | built from `@ui-sdk/core` | 2: `league-board.tsx`, `finish-list.tsx` | 4 | Build from `@ui-sdk/core`, already | ui-sdk ships no chart. |

Other sources: no file imports shadcn parts, Radix, cmdk, sonner, or vaul.

- `rg -n "@base-ui|radix|cmdk|sonner|vaul" apps/site/src packages/*/site` hits only the 5 Base UI wrappers above.
- `@base-ui/react` is declared in `apps/site/package.json:38` and in `packages/design/site/package.json:8`.
- `shadcn` is a dev dependency (`apps/site/package.json:75`). `globals.css:9` imports `shadcn/tailwind.css` for the theme variables.

### 1b. Hand-built interactive parts

The lint already fails a raw `<button>`, so no file renders one. `rg -c "<button\b" G` gives nothing. Most hand-built parts are therefore a `Button variant="plain"` that carries the state and the role.

Commands:

- `rg -n 'role="(tab|tablist|tabpanel|checkbox|dialog|meter)"' G`
- `rg -n "aria-pressed|aria-expanded|aria-selected|aria-checked" G`
- `rg -n "<input\b" G`
- `rg -n "motion\.(button|input|select)\b" G`
- `rg -n "onKeyDown|addEventListener\(\"key" G`

| Group | Spots, file:line | Count | ui-sdk part |
| --- | --- | --- | --- |
| H1. Tab set: `role="tab"` with a hand-built arrow-key handler | `packages/analyzer/site/form/side-tabs.tsx:46,70,92` (keys at `:35`). `packages/eggs/site/board/egg-board.tsx:510,521,568` (keys at `:496`). `packages/analyzer/site/form/player-sheet.tsx:82,88` | 3 files | `Tabs` with `TabsIndicator` (`react@24:docs/components/tabs.md:816` to `850`) |
| H2. Chip row with one chosen chip (`aria-pressed`) | `packages/week/site/chapters/position-leaders.tsx:84`. `packages/midseason/site/act-one/top10.tsx:94`. `packages/managers/site/page/index-list.tsx:136`. `packages/waiver/site/war-chest.tsx:125,230`. `packages/rankings/site/chapters/power-rankings.tsx:334`. `packages/eggs/site/hunt/claim-sheet.tsx:364`. `packages/analyzer/site/form/player-sheet.tsx:111` | 8 spots in 7 files | `ToggleGroup` through `ui/toggle-group.tsx`. See open point 4. |
| H3. Switch with two options (`aria-pressed` pair) | `apps/site/src/app/front-door/lineup-block.tsx:343,352` | 1 | `SegmentedControl` through `ui/segmented-control.tsx` |
| H4. Radio list | `packages/analyzer/site/form/team-picker.tsx:89` has a raw `<input type="radio">` that is hidden from view. `apps/site/src/app/front-door/team-sheet.tsx:125` is a pick list with `aria-pressed` and a check mark | 2 | `Radio` and `RadioGroup` (`react@24:docs/components/radio.md:671` to `687`) |
| H5. Checkbox list (`role="checkbox"`) | `packages/analyzer/site/form/player-sheet.tsx:131` | 1 | `Checkbox` and `CheckboxGroup` (`react@24:docs/components/checkbox.md:850` to `872`) |
| H6. One toggle (`aria-pressed`) | `packages/waiver/site/drift-field.tsx:86`. `packages/analyzer/site/form/trade-finder.tsx:234` | 2 | `Toggle` through `ui/toggle-group.tsx` |
| H7. Disclosure: a trigger with `aria-expanded` and a panel | `packages/analyzer/site/form/bullet-rows.tsx:60`. `packages/eggs/site/board/egg-board.tsx:396`. `packages/design/site/shell/menu-sheet.tsx:173,260`. `packages/analyzer/site/form/analyze-result.tsx:316,452`. `packages/midseason/site/report/show-all.tsx:37`. `packages/sim/site/page/finish-list.tsx:106`, on a `BarChartBar`. `apps/site/src/app/front-door/trade-block.tsx:249,344`. `apps/site/src/app/front-door/lineup-block.tsx:263`. `apps/site/src/app/front-door/suggestions.tsx:112,153`. `apps/site/src/app/front-door/trade-answer.tsx:184` | 15 spots in 11 files | `Collapsible` through `ui/collapsible.tsx`. The "read more" buttons at `analyze-result.tsx:316,452` and `trade-answer.tsx:184` only open, and then they leave the page. |
| H8. Open card (ADR 0028): `grid-template-rows` height, `hidden="until-found"` | `packages/design/site/parts/open-card.tsx:142,201`, with CSS at `apps/site/src/app/globals.css:541` to `642` | 1 part | `Collapsible` with `hiddenUntilFound` (`react@24:docs/components/collapsible.md:175`). See open point 9. |
| H9. Modal card built by hand (`role="dialog"`, `aria-modal`) | `packages/eggs/site/hunt/find-card.tsx:69`. `packages/eggs/site/hunt/end-card.tsx:130` | 2 | `Dialog` through `ui/dialog.tsx` |
| H10. Raw text field | `apps/site/src/app/front-door/ask-box.tsx:45` | 1 | `Input` through `ui/input.tsx` |
| H11. Raw password field | `apps/site/src/app/front-door/passphrase-sheet.tsx:82`. `packages/eggs/site/hunt/claim-sheet.tsx:290` | 2 | `Input` with `type="password"`, or `PasswordInput` (`react@24:docs/components/password-input.md:567`). See open point 6. |
| H12. Raw search field | `packages/analyzer/site/form/player-sheet.tsx:97` | 1 | `Input` through `ui/input.tsx` |
| H13. Form with a label and an error | `packages/analyzer/site/form/passphrase-dialog.tsx:64`. `apps/site/src/app/front-door/passphrase-sheet.tsx:74`. `apps/site/src/app/front-door/ask-box.tsx:31` | 3 | `Field` (`react@24:docs/components/field.md:390` to `414`). This is optional. |
| H14. Raw `motion.button`, which the lint misses | `apps/site/src/app/front-door/miss-card.tsx:65`. `apps/site/src/app/front-door/suggestions.tsx:36,202`. `packages/sim/site/stage/sim-stage.tsx:74` | 4 spots in 3 files | `Button` through `ui/button.tsx`, with a `render` prop that gives the motion element. See open point 11. |
| H15. Step bar with a sliding mark (`aria-current="step"`, `layoutId="stage-mark"`) | `packages/sim/site/stage/sim-stage.tsx:74` to `100` | 1 | `Tabs` with `TabsIndicator`, or `SegmentedControl`. See open point 4. |
| H16. Tear of the claim ticket: Enter or Space on a Button starts a custom tear | `packages/eggs/site/hunt/claim-ticket.tsx:160,244` | 1 | Build from `@ui-sdk/core`, or keep it on `Button`. The `./gesture` entry exists in `react@24:package.json`. |

Other hand-built behavior that stays:

- The keyboard shortcuts of the sim stage, `packages/sim/site/stage/sim-stage.tsx:480`, are page keys, not a part.
- The Escape handler at `ui/stop-card.tsx:63` stays. Ticket 01 explains why.
- The Tour spotlight, `apps/site/src/app/front-door/tour.tsx:369` to `390`, is a dim with a hole. It is not interactive, and ui-sdk ships no such part.
- The live lines with `role="status"` or `aria-live`, such as `packages/analyzer/site/form/analyzer.tsx:171`, have no ui-sdk part. They stay plain elements.

### 1c. Non-interactive parts that ui-sdk ships

| ui-sdk part | Site code that moves to it | Count | Command |
| --- | --- | --- | --- |
| `Avatar`, `AvatarImage`, `AvatarFallback` (`react@24:docs/components/avatar.md:181` to `191`) | `packages/league/site/avatar.tsx` and `packages/league/site/headshot.tsx`. Each is an `<img>` with an `onError` swap to a default image, which `AvatarFallback` replaces. There are also 3 raw avatar images: `apps/site/src/app/front-door/team-sheet.tsx:131`, `answer-card.tsx:176`, and `front-door.tsx:536` | 20 `<Avatar` and 10 `<Headshot` in 26 files, plus 3 raw images | `rg -c "<(Avatar\|Headshot)\b" G`. `rg -c "<img\b" G` |
| `Meter` (`react@24:docs/components/meter.md`, slot `meter-indicator` at `:253`) | `packages/week/site/parts/share-bar.tsx:23` has `role="meter"` | 1 part, 2 users | `rg -n 'role="meter"' G` |
| `Tooltip` (`react@24:docs/components/tooltip.md`) | Only native `title` hints: `apps/site/src/app/front-door/bye-grid.tsx:152`, `recap-card.tsx:89`, and `answer-block.tsx:265,285`. A tap on touch does not open a tooltip (`tooltip.md:260`) | 4 spots | `rg -n "title=\{" G`. See open point 5. |
| `Toast` | None. The site shows no toast | 0 | `rg -n "toast\|Toast" G` |
| `Progress` | None. No task-progress bar exists. Bars such as `packages/design/site/parts/bar-fill.tsx` show a data value, not progress | 0 | `rg -n "<progress\|progressbar" G` |
| `Separator` | None. The site has no `<hr>` and no `role="separator"`. Rules are border classes, which are layout | 0 | `rg -n "<hr\b\|role=\"separator\"" G` |
| `Timeline` | No clear fit. Candidates are `apps/site/src/app/front-door/steps.tsx`, the wait steps, and `schedule-strip.tsx`, one row per week | 0 now | See open point 7. |

### 1d. Totals

- 31 rows map to a ui-sdk part: 13 wrappers, H1 to H15, and Avatar, Meter, and Tooltip. Of the 13 wrappers, 8 are on ui-sdk now and 5 are on Base UI or plain markup.
- 2 rows need a build from `@ui-sdk/core`: `bar-chart.tsx`, which is already built, and the tear of the claim ticket (H16).
- 4 ui-sdk parts have no site code to move: `Toast`, `Progress`, `Separator`, and `Timeline`.

## 2. The `framer-motion` files

Commands:

- `rg -l "from ['\"]framer-motion['\"]" G | sort` gives 59 files.
- `rg -l "framer-motion" apps/site/src packages/*/site -g '*.ts' -g '!*.test.ts'` gives 4 helper files: `packages/design/site/lib/motion.ts`, `packages/design/site/hooks/use-motion-off.ts`, `packages/sim/site/replay/pace.ts`, and `apps/site/src/app/front-door/motion.ts`. These stay while any page motion stays.

The rule used here: "motion inside a part" is the motion of a part's own state, such as an open or close, an indicator, a check mark, or a press. A ui-sdk part owns that state through `data-starting-style`, `data-ending-style`, and its indicator variables. "Page motion" is a reveal, a stagger, a list reorder, a count-up, a chart, or the Broadcast replay. Motion of content inside a sheet counts as page motion, because the `Drawer` already owns the sheet motion.

Result: 2 files hold only motion inside a part, 3 files hold both kinds, and 54 files hold only page motion.

### Motion inside a part: moves to ui-sdk (2 files)

| File | Reason |
| --- | --- |
| `packages/managers/site/page/grade-popover.tsx:71` to `86` | A `motion.div` gives the scale and fade of the Base UI `PopoverContent`. ui-sdk `Popover` does this with `data-starting-style` and `data-ending-style`. |
| `packages/sim/site/page/finish-list.tsx:128` to `135` | `AnimatePresence` opens the Paths panel under a `BarChartBar` that carries `aria-expanded`. This is a disclosure panel, so it moves to `Collapsible`. |

### Both kinds (3 files)

| File | Part motion | Page motion |
| --- | --- | --- |
| `apps/site/src/app/front-door/suggestions.tsx` | The fact strip and the "More" panel grow from height 0 under triggers with `aria-expanded` (`:112,153,182` to `192`). This moves to `Collapsible`. | The chips glide, and `layoutId` morphs a chip into its question (`:143` to `150`). |
| `packages/sim/site/stage/sim-stage.tsx` | The `stage-mark` `layoutId` slides under the chosen step (`:94` to `100`). This is an indicator, so it moves to the `Tabs` or `SegmentedControl` indicator. | The screens swap with `AnimatePresence` (`:248`), and the stage rows use `LayoutGroup` (`:395`). |
| `apps/site/src/app/front-door/team-sheet.tsx` | `PickMark` draws the check of the picked row (`:166`). This is the indicator of a radio, so it moves to the `Radio` indicator. | The rows rise in on a stagger (`:115`). |

### Page motion: stays on `framer-motion` (54 files)

| File | Reason |
| --- | --- |
| `apps/site/src/app/front-door/answer-block.tsx` | The data block rises in on a stagger, through `motion[as]` at `:172`. |
| `apps/site/src/app/front-door/answer-card.tsx` | The Answer card reveals in stages with `riseIn`. |
| `apps/site/src/app/front-door/bye-grid.tsx` | The dot matrix and its rows reveal in. |
| `apps/site/src/app/front-door/comparison-block.tsx` | The comparison bars and rows rise in. |
| `apps/site/src/app/front-door/dock.tsx` | The dock cross-fades with `useIsPresent`. This is page layout. |
| `apps/site/src/app/front-door/feed-block.tsx` | The bars of the feed strip grow in. |
| `apps/site/src/app/front-door/free-answer.tsx` | The text sharpens word by word, and the steps and the mark swap. |
| `apps/site/src/app/front-door/front-door.tsx` | The dock swaps with `popLayout`, the content rises in, and the scroll waits on `frame.postRender`. |
| `apps/site/src/app/front-door/ledger-row.tsx` | Ledger rows rise in on a stagger. The opening uses the Open card. |
| `apps/site/src/app/front-door/matchup-card.tsx` | The tug bar and the slot rows rise in. |
| `apps/site/src/app/front-door/miss-card.tsx` | The chips fade in on a stagger. The raw `motion.button` is H14, which is a part question, not a motion question. |
| `apps/site/src/app/front-door/nfl-game-card.tsx` | The bars and the sections rise in. |
| `apps/site/src/app/front-door/personal-answer.tsx` | The data block and the checked text reveal in stages. |
| `apps/site/src/app/front-door/rank-mover-list.tsx` | The rows and the move bars rise in. |
| `apps/site/src/app/front-door/recap-card.tsx` | The marks of the strip and the text rise in. |
| `apps/site/src/app/front-door/schedule-strip.tsx` | An SVG step path draws, and the rows rise in. |
| `apps/site/src/app/front-door/site-answer.tsx` | Rows and tiles rise in. The "All pages" fold is already `Collapsible`. |
| `apps/site/src/app/front-door/slot-rank-bars.tsx` | The rank bars grow in. |
| `apps/site/src/app/front-door/standings-ladder.tsx` | The ladder rows and the odds bars rise in. |
| `apps/site/src/app/front-door/steps.tsx` | The spinner swaps to a check, and the step lines enter. This is a status, not a ui-sdk part. |
| `apps/site/src/app/front-door/thread.tsx` | `MotionConfig` turns motion off for kept Answers. |
| `apps/site/src/app/front-door/tour.tsx` | The spotlight hole and the place of the card glide (`:369` to `390`, `:516`). The Stop card itself is already ui-sdk. |
| `apps/site/src/app/front-door/trade-answer.tsx` | The trade check, the ideas, and the sell rows reveal in stages. |
| `apps/site/src/app/front-door/trade-block.tsx` | The bars of the trade card grow in. |
| `packages/analyzer/site/deadline/deadline-banner.tsx` | The digits of the countdown swap. |
| `packages/analyzer/site/deadline/wire-sheet.tsx` | A new trade row slides in at the top of a list inside the sheet. |
| `packages/analyzer/site/form/analyze-result.tsx` | The analyzer result reveals in stages over the mesh. |
| `packages/analyzer/site/form/get-card.tsx` | Player rows enter and leave with `layout`. |
| `packages/analyzer/site/form/team-picker.tsx` | A pick folds the list to one row. This is list motion around the H4 radio list. |
| `packages/analyzer/site/form/trade-block.tsx` | The block players reorder with `layout="position"`. |
| `packages/analyzer/site/form/trade-finder.tsx` | The Ledger cards land and the live line moves. |
| `packages/analyzer/site/form/trade-form.tsx` | The side cards enter and leave with `layout`. |
| `packages/analyzer/site/form/trade-on-stage.tsx` | The headshot tokens of the stage enter. |
| `packages/design/site/parts/announcement.tsx` | The art and the copy rise in inside the sheet. The `Drawer` owns the sheet motion. |
| `packages/design/site/parts/bar-fill.tsx` | The bar grows once when it enters the view, with `inView`. |
| `packages/design/site/parts/reveal.tsx` | The one reveal of the site when a block enters the view. |
| `packages/managers/site/page/grade-dial.tsx` | `inView` lights the dial blades. |
| `packages/managers/site/page/odds-count.tsx` | The percent counts up. |
| `packages/managers/site/page/points-line.tsx` | The SVG line and its dots draw. |
| `packages/sim/site/announcement/sim-preview.tsx` | The art counts up and its rows enter. |
| `packages/sim/site/page/goal-switch.tsx` | The seed picker fades in under the switch when Seed is chosen. The switch indicator is already ui-sdk. |
| `packages/sim/site/page/league-board.tsx` | The board rows reorder with `LayoutGroup`. |
| `packages/sim/site/page/parts.tsx` | The soft swap of a text that changes. |
| `packages/sim/site/page/sim-page.tsx` | The What-if line grows when a result is set (`:423`). No trigger opens it. |
| `packages/sim/site/page/week-card.tsx` | The root-for list swaps when a result changes (`:232`). |
| `packages/sim/site/replay/bracket.tsx` | The Broadcast bracket: scores count up, and the winner chip flies. |
| `packages/sim/site/replay/champion-card.tsx` | The champion springs, and the rays burst. |
| `packages/sim/site/replay/lower-third.tsx` | The lower third plate and its score crawl. |
| `packages/sim/site/replay/sim-replay.tsx` | The replay header swaps. |
| `packages/sim/site/replay/standings.tsx` | The standings reorder on a spring. |
| `packages/sim/site/stage/bracket.tsx` | The bracket rounds and the crown use `layoutId`. |
| `packages/sim/site/stage/standings.tsx` | Live standings reorder, and scores count up. |
| `packages/waiver/site/drift-field.tsx` | The headshots drift. |
| `packages/waiver/site/player-sheet.tsx` | The card of a new player rises in. This is an inline section, not a sheet part. |

## 3. Reads of `data-slot`

Commands:

- Reads outside the wrappers: `rg -n "data-slot|data-\[slot|\[slot=" apps/site packages -g '!node_modules' -g '!packages/design/site/ui/*.tsx'`. This covers the `bun test` files, `apps/site/e2e/*.spec.ts`, and each `.css` file.
- Slots in the wrappers: `rg -n "data-slot|data-\[slot" packages/design/site/ui`.

### 3a. Reads of a Base UI or shadcn wrapper slot

No test, e2e spec, or CSS rule outside `packages/design/site/ui/` reads a slot of `button.tsx`, `dialog.tsx`, `input.tsx`, `label.tsx`, `popover.tsx`, or `select.tsx`. The only reads are Tailwind selectors inside the wrappers:

| Read | Slot value | Value that ui-sdk sets | Effect |
| --- | --- | --- | --- |
| `packages/design/site/ui/select.tsx:49` `*:data-[slot=select-value]` | `select-value` | `select-value` (`react@24:docs/components/select.md:1692`) | None. |
| `packages/design/site/ui/button.tsx:33,35,39,40` `in-data-[slot=button-group]` | `button-group` | None. ui-sdk ships no button group, and no site element sets the value | The selector is dead now. Drop it in the Button ticket. |

### 3b. Slots that a wrapper sets, and the value of the ui-sdk part

No reader breaks today. A reader that a later ticket adds must use the right-hand column.

| Wrapper slot, file:line | ui-sdk value |
| --- | --- |
| `dialog.tsx:17` `dialog` | `Dialog` is a root with no element. No slot. |
| `dialog.tsx:21` `dialog-trigger` | `dialog-trigger` (`dialog.md:1153`) |
| `dialog.tsx:25` `dialog-portal` | None. ui-sdk has no portal part. |
| `dialog.tsx:29,75` `dialog-close` | `dialog-close` (`dialog.md:1178`) |
| `dialog.tsx:35` `dialog-overlay` | **`dialog-backdrop`** (`dialog.md:1160`) |
| `dialog.tsx:47` `dialog-popup` | **`dialog-content`** (`dialog.md:1168`) |
| `dialog.tsx:65` `dialog-content` | `dialog-content` |
| `dialog.tsx:89,103` `dialog-header`, `dialog-footer` | Plain `div`. They keep the value, or move to `data-name` per `styling-and-animation.md:27`. |
| `dialog.tsx:121,131` `dialog-title`, `dialog-description` | `dialog-title` and `dialog-description` (`core@24:dist/components/dialog/dialog-parts.js:179,180`) |
| `select.tsx:19` `select-group` | `select-group` (`core@24:dist/components/select/select-parts.js:420`) |
| `select.tsx:29,46,91,121` `select-value`, `select-trigger`, `select-content`, `select-item` | The same values (`select.md:1682` to `1715`) |
| `select.tsx:111` `select-label`, the label of a group | **`select-group-label`** (`select-parts.js:421`). In ui-sdk, `select-label` is the label of the whole field (`select.md:1675`). The value stays, but its meaning changes. |
| `select.tsx:145` `select-separator` | `select-separator` (`select-parts.js:422`) |
| `select.tsx:158` `select-scroll-up-button` | **`select-scroll-up-arrow`** (`select-parts.js:440`) |
| `select.tsx:176` `select-scroll-down-button` | **`select-scroll-down-arrow`** (`select-parts.js:441`) |
| `popover.tsx:14` `popover` | A root with no element. No slot. |
| `popover.tsx:18,48` `popover-trigger`, `popover-content` | The same values (`popover.md:1321,1328`) |
| `popover.tsx:61,77,87` `popover-close`, `popover-title`, `popover-description` | The same values (`core@24:dist/components/popover/popover.js:198` to `200`) |
| `popover.tsx:67` `popover-header` | Plain `div` |
| `input.tsx:17` `input` | `input` (`input.md:201`) |
| `label.tsx:15` `label` | `label` (`label.js:138`) |
| `button.tsx:61` `button` | `button` (`button.md:360`) |

### 3c. Reads of slots that are already ui-sdk slots

These need no change. The values exist at beta.24.

- `drawer-viewport`: `apps/site/src/app/globals.css:1769` (`drawer.md:831`).
- `drawer-backdrop`: `globals.css:1773`, `apps/site/src/app/page.test.tsx:150`, `packages/analyzer/site/form/trade-form.test.tsx:437`, `packages/design/site/parts/announcement.test.tsx:108`, and `apps/site/e2e/menu-sheet.spec.ts:31,87` (`drawer.md:821`).
- `scroll-area-viewport`: `packages/analyzer/site/form/trade-block.test.tsx:165,192` and `apps/site/e2e/trade-block.spec.ts:304,474` (`scroll-area.md:759`).
- `collapsible-panel`: `apps/site/src/reduced-motion-site.test.tsx:63` (`collapsible.md:435`).
- `popover-content`: `apps/site/src/app/front-door/tour.test.tsx:44`, `tour-norcal.test.tsx:33`, and `tour-replay.test.tsx:26` (`popover.md:1328`). These target the Stop card. After the Popover ticket, the grade popover sets the same value. Those tests do not render the grade popover, so they still pass.

### 3d. Slots on plain elements, which a later move can break

A plain element keeps the `data-slot` it sets. If a ticket makes one of these elements a ui-sdk part, the part overrides the value, and the test breaks.

- `sheet-grip` and `sheet-bleed` sit on plain `div`s in `packages/design/site/ui/sheet.tsx:86,97`. Readers: `packages/design/site/ui/sheet.test.tsx:49,83,90`, `packages/analyzer/site/form/passphrase-dialog.test.tsx:28`, `packages/analyzer/site/form/sheet.test.tsx:38`, `apps/site/src/app/front-door/passphrase-sheet.test.tsx:38`, and `packages/eggs/site/hunt/claim-sheet.test.tsx:48`. See open point 8.
- The lineup slot names are data. They sit on `matchup-card.tsx:216`, a `motion.li`, and on `lineup-block.tsx:253,259`, an `li`, in `apps/site/src/app/front-door/`. Readers: `apps/site/src/app/page-matchup.test.tsx:84,126` and `page-personal.test.tsx:446`. The rows stay plain list items, so there is no risk unless a row becomes a part.
- The egg state is data on an `svg` at `packages/eggs/site/board/egg-board.tsx:80`. Reader: `packages/eggs/site/board/egg-board.test.tsx:115` to `117`. There is no risk.

### 3e. Other attributes to watch

- The Base UI popover uses tw-animate classes on `data-open` and `data-closed` (`popover.tsx:50`). ui-sdk sets `data-open` and `data-closed` too, plus `data-starting-style` and `data-ending-style`. The grade popover turns the CSS animations off (`grade-popover.tsx:79`), so the Popover ticket must keep them off or move the motion to the state attributes.
- `packages/eggs/site/listener/listener.test.ts:381` reads `data-open-id="popover-grade"` and `data-state`. That is the egg listener, not a slot. The Popover ticket must keep each egg attribute that the grade popover sets.

## 4. Proposed ticket order

Ticket 01, "bump to beta.24", is fixed as first. The order below puts the smallest risk first. The risk depends on the user count, the look change, and the tests that depend on the behavior.

1. **Bump to beta.24.** This is fixed by ticket 01.
2. **Wrappers with no user or one user, and no change to the look.** Move `ui/label.tsx`, `ui/input.tsx`, `ui/select.tsx`, and `ui/dialog.tsx` to ui-sdk. Select and Dialog have 0 users. Input and Label have 1 user, `passphrase-dialog.tsx`. Apply the slot renames of 3b. The risk is low because almost no screen changes.
3. **Popover.** Move `ui/popover.tsx` to ui-sdk `Popover`. Move the motion of `grade-popover.tsx` to the state attributes. There is 1 user, and `grade-popover.test.tsx`, `manager-hero.test.tsx`, and `e2e/manager-scene.spec.ts` check it. Keep the egg attributes of 3e.
4. **Non-interactive parts.** Move `Avatar` and `Headshot` in `packages/league/site/` and the 3 raw avatar images to ui-sdk `Avatar`. Move `share-bar.tsx` to `Meter`. This touches 30 uses, but each is a wrapper swap. The pixel diff guards the look, because a ui-sdk `Avatar` renders a root element around the image.
5. **Button.** Move `ui/button.tsx` to ui-sdk `Button`. Keep cva for the 4 default buttons and the 2 dialog variants. Drop the dead `button-group` selectors. Fold in H14, the raw `motion.button` spots. This touches 48 files and 84 uses, but 80 of them are `plain` and the slot stays the same. Run the full `bun test` and the smoke run.
6. **Toggles.** Move H2, H3, and H6 to the `ToggleGroup`, `Toggle`, and `SegmentedControl` wrappers. This touches 10 files. The keyboard behavior changes: a `ToggleGroup` has roving focus, and the chips have Tab stops now.
7. **Tabs.** Add a `ui/tabs.tsx` wrapper. Move H1, `side-tabs.tsx`, `egg-board.tsx`, and `player-sheet.tsx`, and H15, the sim stage step bar, with its part motion from section 2. ui-sdk replaces the hand-built arrow-key handlers.
8. **Forms.** Add `ui/radio.tsx` and `ui/checkbox.tsx` wrappers, and maybe `ui/field.tsx`. Move H4, H5, H10 to H13, and the check mark motion of `team-sheet.tsx`. This includes the passphrase fields of the front door and the analyzer.
9. **Disclosures.** Move H7 to `ui/collapsible.tsx`, with the part motion of `finish-list.tsx` and `suggestions.tsx`. This touches 13 files. Several of them sit on the front door, which has many e2e flows.
10. **Open card.** Move H8 to `Collapsible` with `hiddenUntilFound`. Keep the motion that ADR 0028 sets. It is one part, but it has the spring curve, the blur, and the frame-rate test of ADR 0028, so its risk is high.
11. **Eggs dialogs.** Move H9, `find-card.tsx` and `end-card.tsx`, to `ui/dialog.tsx`. Decide H16, the tear. The egg hunt has its own Playwright project, `eggs`, and Brian confirms each egg spot.
12. **Remove Base UI and grow the lint.** Remove `@base-ui/react` from `apps/site/package.json:38` and `packages/design/site/package.json:8`. Extend `design/no-raw-element` to `<input>`, `<select>`, and `motion.button`. Make it fail an import of `@base-ui/react` and an import of `framer-motion` in a part file. This must come last, because each earlier ticket removes one source of lint errors.

## Open points for Brian

1. **The motion rule.** The map says about 70 files, but the count is 59 `.tsx` files and 4 `.ts` helpers. This note counts content motion inside a sheet as page motion. That covers `announcement.tsx`, `wire-sheet.tsx`, and the row rise of `team-sheet.tsx`. Is that the right line?
2. **PendingButton.** When `ui/button.tsx` moves to ui-sdk `Button`, both wrappers wrap the same part. Should they merge into one `Button` with a `pending` prop, or stay as two names?
3. **Wrappers with no user.** `ui/select.tsx` and `ui/dialog.tsx` have no user. Should they move to ui-sdk now, or should Select be deleted until a user needs it? Dialog gets users in ticket 11.
4. **Chip rows and step bars.** Should H2 use `ToggleGroup`, which is pressed state, or `RadioGroup` or `Tabs`? `top10.tsx` and the bucket row of `war-chest.tsx:125` switch a view, which is closer to `Tabs`. H15 could be `Tabs` or `SegmentedControl`. The ARIA changes, so this is a judgment call.
5. **Tooltip.** Should the 4 native `title` hints move to `Tooltip`? A ui-sdk tooltip does not open on a tap (`react@24:docs/components/tooltip.md:260`), and the site is mobile first. The proposal is to leave them.
6. **Password fields.** Should they use `PasswordInput`, which adds a toggle to show the text and so changes the look, or `Input` with `type="password"`, which keeps the look?
7. **Toast, Progress, Separator, and Timeline.** No site code fits these parts now. Do they move nothing? Should the data bars (`bar-fill.tsx`) become `Meter`? Should `steps.tsx` become `Timeline`?
8. **Custom slots on plain elements.** `sheet-grip` and `sheet-bleed` use `data-slot` on plain elements. The ui-sdk docs ask for another attribute, such as `data-name` (`styling-and-animation.md:27`). Should they keep the value, or should they be renamed, with their 7 test reads?
9. **Open card.** ADR 0028 owns its spring and blur. Does ui-sdk `Collapsible` take over only the state and `hiddenUntilFound`, while the CSS keeps the motion? Or does the Open card stay hand-built, as a part that ui-sdk does not ship in that form?
10. **Eggs.** Ticket 11 changes the markup of the egg cards. Brian confirms any egg spot that moves.
11. **The lint gap.** `motion.button` gets past `design/no-raw-element` today, at 4 spots. Should the lint growth in ticket 12 cover each `motion.<element>` that the rule bans?
