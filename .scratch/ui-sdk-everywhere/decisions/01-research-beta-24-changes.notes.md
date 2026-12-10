# 01 notes: what changes from beta.2 to beta.24

Summary: no wrapper breaks at the type level. All 8 wrappers type-check against beta.24 with no edit, and no import, prop, data attribute, or CSS variable that they use changed.
The move is a version bump plus a small set of behavior changes to check in tests, and one optional CSS change: `@ui-sdk/core/layer.css`.

## Method and sources

- Registry: `npm view @ui-sdk/react versions --json` and `npm view @ui-sdk/react@0.1.0-beta.24`. beta.11, beta.15, beta.21, and beta.22 were never published.
- Packages: the four tarballs of `@ui-sdk/react` and `@ui-sdk/core` at `0.1.0-beta.2` and `0.1.0-beta.24`, from `https://registry.npmjs.org/@ui-sdk/<pkg>/-/<pkg>-<version>.tgz`. The `shasum` of each tarball matches `npm view <pkg>@<version> dist.shasum`. No script from a package ran.
- The packages ship no `CHANGELOG.md`. The changelog text lives in the GitHub releases of `vercel-labs/ui`, the repository that npm names. Each release entry starts with a short commit id. Below, a commit link cites each claim from a release note.
- Type check: the 8 wrappers, copied into a scratch project with `strict: true` and `skipLibCheck: false`, run through the repo's `typescript@7.0.2`. The result is `EXIT 0` against beta.2 and `EXIT 0` against beta.24. A probe with a bad prop fails, so the check is real. Scratch path: `/private/tmp/claude-503/s/679996682823/scratchpad/uisdk/tc/`.
- A path such as `core@24:dist/foundation/popups/popup.js` means that file inside the published `@ui-sdk/core@0.1.0-beta.24`.

## Wrappers: breaking changes and fixes

The 8 wrappers import from `@ui-sdk/react/{popover,collapsible,button,toggle,segmented-control,scroll-area,drawer,primitive}` and from `@ui-sdk/core`. The react package keeps the same 69 export paths. Core adds one path, `./layer.css`, and removes none (`package.json` `exports` of each version).

| Wrapper | What it uses | Change in beta.24 | Fix |
| --- | --- | --- | --- |
| `bar-chart.tsx` | `definePrimitive`, `createChange`, `createRovingFocus`, `ChangeDetails` from `@ui-sdk/core`, and `createParts` from `@ui-sdk/react/primitive` | No type break. `react@24:dist/primitive.d.ts` has no diff. Behavior: the roving focus ignores an arrow key with Alt, because Alt plus an arrow is a browser shortcut (`core@24:dist/foundation/focus/roving-focus.d.ts`). `stopFor` can now return `null`, and the wrapper does not call it. | None. |
| `collapsible.tsx` | `Collapsible`, `CollapsibleTrigger`, `CollapsiblePanel`, `data-starting-style`, `data-ending-style` | No type break. The internal state field `panel` is now `boolean \| null` (`core@24:dist/components/collapsible/collapsible.d.ts`), and the wrapper does not read it. A panel that closes in the same update that adds content folds from its new height ([e1009a7](https://github.com/vercel-labs/ui/commit/e1009a7)). A panel that mounts open finishes its keyframes before the first paint ([2651c03](https://github.com/vercel-labs/ui/commit/2651c03)). | None. The wrapper animates only opacity and transform. |
| `pending-button.tsx` | `Button`, `aria-busy`, `aria-disabled`, `data-pending` | No type break. `core@24:dist/components/button/button.d.ts` only moves type imports. A Button rendered through another part's `render` shows its pending state again ([32e8817](https://github.com/vercel-labs/ui/commit/32e8817)). Enter and Space press a Button rendered as SVG ([1d3cd49](https://github.com/vercel-labs/ui/commit/1d3cd49)). | None. |
| `scroll-area.tsx` | `ScrollArea`, `ScrollAreaViewport`, `ScrollAreaContent` | No type break. Behavior: a viewport that does not scroll leaves the tab order, so Chromium no longer makes a viewport that overflows by under 1 px a Tab stop ([4a222ce](https://github.com/vercel-labs/ui/commit/4a222ce)). The first measure runs in the first resize observer call ([2e33e6f](https://github.com/vercel-labs/ui/commit/2e33e6f)). | Check each test or e2e step that tabs to a short scroll area. The repo has no such check now. |
| `segmented-control.tsx` | `SegmentedControl`, `SegmentedControlIndicator`, `SegmentedControlItem`, `createSegmentedControlController`, `--segmented-control-indicator-{top,left,width,height}`, `data-checked`, `data-unchecked`, `data-disabled` | No type break. The indicator writes the same CSS variables (`core@24:dist/components/segmented-control/segmented-control.js`, lines 109 to 114). New attributes on the indicator: `data-activation-direction`, `"none"` on its first place ([13a1ae4](https://github.com/vercel-labs/ui/commit/13a1ae4)), and `data-visible` once it has a box ([3280bf1](https://github.com/vercel-labs/ui/commit/3280bf1)). The indicator keeps its last box while an ancestor hides the list ([c78056f](https://github.com/vercel-labs/ui/commit/c78056f)). | None is required. Optional: add `not-data-visible:opacity-0`, or skip the transition when `data-activation-direction="none"`, so the first paint does not slide. |
| `sheet.tsx` | `Drawer`, `DrawerTrigger`, `DrawerBackdrop`, `DrawerContent`, `DrawerTitle`, `DrawerClose`, `data-side`, `--drawer-dim`, `data-slot="drawer-backdrop"` and `"drawer-viewport"` | No type break. `DrawerContentProps` is now `Omit<DialogContentProps, "inline">`, and the wrapper does not pass `inline` (`core@24:dist/components/drawer/drawer.d.ts`). The same four `--drawer-*` variables exist in both versions. Behavior changes: see the list after this table. | Run the sheet, the menu sheet, the team sheet, and the Announcement tests and e2e after the bump. |
| `stop-card.tsx` | `Popover` with `modal`, `presentation="popover"`, `dismissible={false}`, `onDismissAttempt`, and `PopoverContent`, `PopoverTitle`, `PopoverDescription` | No type break. `PopoverOpenChangeReason` adds `"anchor-hidden"` (`core@24:dist/components/popover/popover.d.ts`). That close fires only when the anchor is an element that stops rendering (`core@24:dist/foundation/platform/position.js`, lines 280 to 290). The Tour passes a point, `anchor={{ x: 0, y: 0 }}`, so it never fires. The popover preset still sets no close watcher. `closeWatcher` is `false` in both versions of `dist/foundation/popups/popup-behavior.js`, so the `useBackAttempt` hook stays needed. Escape is handled on the content before it bubbles ([f29cbc4](https://github.com/vercel-labs/ui/commit/f29cbc4)). The hook listens in the capture phase, so it still sees each Escape. | None. |
| `toggle-group.tsx` | `Toggle`, `ToggleGroup`, `aria-pressed`, `data-pressed` | No type break. `ToggleApi.setPressed` changes from a method to a property, and `ToggleGroupApi.register` takes a fifth argument (`core@24:dist/components/toggle/*.d.ts`). The wrapper uses neither. With `deselectable={false}`, `setValue([])` still clears the group. | None. |
| Sheet test helpers: `sheet-jsdom.ts`, `sheet-drag-jsdom.ts` | Stand-ins for `ResizeObserver`, `getAnimations`, `matchMedia`, the popover API, and `Element.animate` | No API that a helper fills is gone. The Drawer code reads the same Animation fields in both versions: `startTime`, `currentTime`, `onfinish`, `pause`, `commitStyles`, `finished`, and `effect`. Each read of `effect` uses `?.` (`core@24:dist/foundation/motion/presence.js`, lines 39 and 75). A `presentation="auto"` popup no longer throws without `matchMedia` ([55d6d72](https://github.com/vercel-labs/ui/commit/55d6d72)). A closed Drawer now sets itself up on first use ([287cab6](https://github.com/vercel-labs/ui/commit/287cab6)). | None is expected. Confirm by a run of the tests. |
| Lint fixtures, `design-rule-ui-sdk-import.test.ts` | Import `Drawer` from `@ui-sdk/react` | The root export `.` of `@ui-sdk/react` is the same. | None. |

### Behavior changes of the Drawer that the sheet sees

Each item is a fix in ui-sdk, but each one can change what a test or a screenshot sees.

1. A popup's content and backdrop keep `data-ending-style` until both exits end ([fda6df7](https://github.com/vercel-labs/ui/commit/fda6df7)).
2. A bottom sheet swiped off the screen closes as soon as it is out of sight, except on iOS ([5609b96](https://github.com/vercel-labs/ui/commit/5609b96)).
3. A sheet on iOS Safari keeps its full dim at rest ([b6cc642](https://github.com/vercel-labs/ui/commit/b6cc642)). A swipe on iOS that stops 1 or 2 px short of closed now closes ([7df40cb](https://github.com/vercel-labs/ui/commit/7df40cb)).
4. A sheet sets `--available-height` and `--available-width` on its content ([8b19d98](https://github.com/vercel-labs/ui/commit/8b19d98)).
5. A closed Drawer, Popover, or Dialog sets itself up on its first use, unless it has `open`, `defaultOpen`, a `controller`, or a `presentation` ([287cab6](https://github.com/vercel-labs/ui/commit/287cab6)).
6. A drawer backdrop covers the page with no `web.css`. The popover reset now adds `inset: 0` to each backdrop in the `ui-sdk` layer (`core@24:dist/foundation/popups/popup.js`, lines 192 to 196, and [b649bca](https://github.com/vercel-labs/ui/commit/b649bca)). `SheetBackdrop` already sets `fixed inset-0`, and the site layer wins.
7. A resting Drawer whose content shrinks stays on its edge ([7b35172](https://github.com/vercel-labs/ui/commit/7b35172)).
8. A controlled drawer settles on the new snap point once `snapPoint` follows `onSnapPointChange` ([39d9924](https://github.com/vercel-labs/ui/commit/39d9924)). The site passes no `snapPoint` now.

## New parts and behaviors that the move can use

The react package adds no new entry point. Each item below is a new prop, part, attribute, or helper.

- `@ui-sdk/core/layer.css`: declares the `ui-sdk` layer first and ships the rules that server HTML needs before hydration ([31b4371](https://github.com/vercel-labs/ui/commit/31b4371)).
- `SelectScrollUpArrow` and `SelectScrollDownArrow`: scroll the list while the pointer rests on them ([e5c01c9](https://github.com/vercel-labs/ui/commit/e5c01c9)). They replace the Base UI scroll buttons in `ui/select.tsx`.
- `inline` on `PopoverContent`, `DialogContent`, and `AlertDialogContent`: renders the content in place, not in the top layer ([fcb4382](https://github.com/vercel-labs/ui/commit/fcb4382)).
- `followHover` on the Tabs, Segmented Control, and Navigation Menu indicators: the indicator follows the pointer ([045ee98](https://github.com/vercel-labs/ui/commit/045ee98)).
- `data-visible` and `data-activation-direction` on the indicators: hide an indicator before it has a place, and skip the first slide ([3280bf1](https://github.com/vercel-labs/ui/commit/3280bf1), [13a1ae4](https://github.com/vercel-labs/ui/commit/13a1ae4)).
- `matchesSheet()` from `@ui-sdk/core`: tells whether `presentation="auto"` shows a sheet now ([b0c2c58](https://github.com/vercel-labs/ui/commit/b0c2c58)).
- `"inline-start"` and `"inline-end"` as a popup or Drawer `side` ([ff41230](https://github.com/vercel-labs/ui/commit/ff41230)).
- `thumbAlignment="edge"` on Slider: keeps each thumb inside the track, with no measure ([2276079](https://github.com/vercel-labs/ui/commit/2276079)).
- `virtualFocus` on Select and Listbox: focus stays on the trigger or the list ([1a04e0d](https://github.com/vercel-labs/ui/commit/1a04e0d), [bf17e93](https://github.com/vercel-labs/ui/commit/bf17e93)).
- `disabled` on Carousel and Pagination, and `canPrevious`, `canNext`, and `subscribe` on the Carousel ([3f1cde1](https://github.com/vercel-labs/ui/commit/3f1cde1), [7e2ebe9](https://github.com/vercel-labs/ui/commit/7e2ebe9), [2433a83](https://github.com/vercel-labs/ui/commit/2433a83)).
- `weekdayFormat="two-letter"` on Calendar and Date Picker ([29dd15f](https://github.com/vercel-labs/ui/commit/29dd15f)).
- `settle` from `@ui-sdk/core/testing`: waits for the work that a component schedules after a render or an event ([b013fba](https://github.com/vercel-labs/ui/commit/b013fba)).
- `BaseSlotProps`, `SlotProps`, `Feature`, `Named`, and `Listener` from `@ui-sdk/core`: a custom primitive, such as `bar-chart`, can name its types with no deep import ([bd24ba4](https://github.com/vercel-labs/ui/commit/bd24ba4)).
- `SelectSharedOptions`, `ComboboxSharedOptions`, and `ListboxSharedOptions`: the props that a wrapper can extend ([a96bc5e](https://github.com/vercel-labs/ui/commit/a96bc5e)).
- `snap` and `onDraftChange` on `createMove` and `createResize` ([9927d10](https://github.com/vercel-labs/ui/commit/9927d10)).
- The agent bridge: many fixes and the `expect` step, `query` with `closed: true`, and `act` with `{ signal }` ([cede51f](https://github.com/vercel-labs/ui/commit/cede51f), [145f4ed](https://github.com/vercel-labs/ui/commit/145f4ed), [8573f8f](https://github.com/vercel-labs/ui/commit/8573f8f)). This serves the later agent spec.

## Peer dependencies, React, SSR, and CSS

- Peer dependencies of `@ui-sdk/react`: the same in both versions, except for the core pin. They are `react >=19`, `react-dom >=19`, an optional `@types/react >=19.2.10`, and `@ui-sdk/core` at `^0.1.0-beta.2` or `^0.1.0-beta.24` (`package.json` of each version). The site pins `react ^19.3.1` and `@types/react ^19.3.0`, so both fit.
- Pin both packages at the exact same version. `@ui-sdk/react@0.1.0-beta.24` asks for `@ui-sdk/core ^0.1.0-beta.24`.
- `@ui-sdk/core` has no peer and no runtime dependency in either version. `sideEffects` stays `["*.css"]`.
- React Server Components: each react entry still starts with `"use client"` (`react@24:dist/drawer.js`). A `render` element from a Server Component no longer throws ([c0a383f](https://github.com/vercel-labs/ui/commit/c0a383f)). A `render` prop takes any React element ([192136c](https://github.com/vercel-labs/ui/commit/192136c)).
- CSS paths: `@ui-sdk/core/web.css` is unchanged. `@ui-sdk/core/layer.css` is new. The docs now tell an app to import `layer.css` above `@import "tailwindcss"`, in place of a bare `@layer ui-sdk;` (`react@24:docs/styling-and-animation.md` and `react@24:docs/installation.md`). The bare line still works where a build cannot import CSS from a package.
- `apps/site/src/app/globals.css` has a bare `@layer ui-sdk;` on line 6. A change to `@import "@ui-sdk/core/layer.css";` adds the rule `:where([data-slot][hidden]:not([hidden="until-found"])) { display: none !important; }` and some RTL rules (`core@24:dist/layer.css`). The site does not load `web.css`.
- The docs now say that a part keeps its own `data-slot` over one that you pass (`react@24:docs/styling-and-animation.md`, line 27). The current ui-sdk wrappers pass no `data-slot` to a part. The Base UI and shadcn wrappers pass many, for example `ui/select.tsx` and `ui/dialog.tsx`. Each test or CSS rule that reads those values breaks when the wrapper moves to ui-sdk. This is a hazard for ticket 02, not for this bump.

## Open questions

1. The type check proves no type break. It does not prove the behavior of the sheet. The first ticket must bump the pin and run `make check-fast` and the e2e specs for the menu sheet, the team sheet, and the Announcement. Is a separate bump ticket, before any part moves, the right shape?
2. Change `globals.css` to import `@ui-sdk/core/layer.css`? It is the documented path and adds the `hidden` rule for server HTML. It can also hide an element that a site class shows while it carries `hidden` and a `data-slot`. A pixel diff catches that.
3. Use `data-visible` on the segmented indicator to stop a first-paint slide? That is a visual change, and the map says the look stays the same. Leave it out unless the pixel diff shows a slide.
4. The release notes mark only beta.17 and beta.24 as "Minor". Each other change is a "Patch", even when it changes behavior. Pin an exact version on each later bump, and read the notes of each version in between.
