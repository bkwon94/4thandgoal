# ui-sdk everywhere: each part of the site comes from one ui-sdk wrapper

Status: ready-for-agent
Date: 2026-12-06
Apps: site. Each part of `apps/site/src` and of each `packages/*/site` moves to its ui-sdk wrapper. The pipeline and the API have no UI and do not change.
Spec branch: `ui-sdk-everywhere`.
Source: the map `.scratch/ui-sdk-everywhere/MAP.md` and decision tickets 01 to 06. ADR 0039, which supersedes one consequence of ADR 0037. ADRs 0028 and 0035.
Tickets: none yet. `4ag:to-tickets` writes them.

## Problem Statement

The site has three sources of parts. Five wrappers sit on `@base-ui/react` or plain markup. Eight wrappers sit on ui-sdk at `0.1.0-beta.2`. About 40 spots are hand-built: tab sets with their own arrow keys, chip rows with `aria-pressed`, disclosures with `aria-expanded`, raw text and password fields, and four raw `motion.button` elements that the lint misses.

A coding agent that builds UI must learn each source and each hand-built pattern. It cannot find the right part by search alone, and a lint error does not always name the fix. A later agent that uses the site, through `createAgent` or WebMCP, finds only ui-sdk parts, so each hand-built part is invisible to it.

Brian wants a site that agents can build and use. This spec serves the coding agent: one source of parts, and lint errors that name the fix.

## Solution

Each part that ui-sdk ships comes from its one Wrapper in the design package, at `@ui-sdk/react` and `@ui-sdk/core` `0.1.0-beta.24`, each pinned at one exact version. `@base-ui/react` leaves the repo. Each hand-built interactive spot moves to a ui-sdk part.

The look stays the same. A pixel diff of each route and each open state, `main` against the branch, proves it at 390x660 WebKit, 810x980, 1080x740, and 1280x800.

The rule `design/no-raw-element` grows. It fails a raw `<button>`, `<input>`, `<select>`, or `<dialog>`, the `motion.` form of each, an import of `@base-ui/react`, and an import of `framer-motion` in a Wrapper. Each error names the Wrapper to use.

`framer-motion` stays for page and scroll motion (ADR 0028). Motion inside a part moves to ui-sdk.

## User Stories

1. As a coding agent, I want each part to come from one Wrapper, so that I find the part to use with one search.
2. As a coding agent, I want a lint error on a raw `<button>` to name `Button`, so that I fix the error with no search.
3. As a coding agent, I want a lint error on a raw `<input>` to name `Input`, so that each field gets the look and the label of the Wrapper.
4. As a coding agent, I want a lint error on a raw `<select>` to name the right Wrapper, so that I do not build a select by hand.
5. As a coding agent, I want a lint error on a raw `<dialog>` to name `Sheet`, so that each modal gets the focus trap and the drag of the sheet.
6. As a coding agent, I want the lint to fail `motion.button` and the `motion.` form of each banned element, so that motion is no way around the rule.
7. As a coding agent, I want the lint to fail an import of `@base-ui/react`, so that the second source of parts cannot come back.
8. As a coding agent, I want the lint to fail an import of `framer-motion` in a Wrapper, so that motion inside a part stays on ui-sdk.
9. As a coding agent, I want one `Button` with a `pending` prop, so that I do not choose between `Button` and `PendingButton`.
10. As a coding agent, I want a `Tabs` Wrapper, so that a view switch gets roving focus and arrow keys with no hand-built key handler.
11. As a coding agent, I want a rule for chip rows, `Tabs` to switch a view and `ToggleGroup` to filter, so that each new chip row picks its part with no question.
12. As a coding agent, I want `Radio` and `Checkbox` Wrappers, so that a pick list and a check list come from ui-sdk.
13. As a coding agent, I want a `Field` Wrapper, so that a label, a field, and an error stay tied together.
14. As a coding agent, I want each disclosure to use `Collapsible`, so that each open and close has one behavior.
15. As a coding agent, I want the Open card to use `Collapsible` with `hiddenUntilFound`, so that find-in-page still opens it and its spring stays.
16. As a coding agent, I want the avatars and headshots on ui-sdk `Avatar`, so that a failed image shows the fallback with no `onError` code.
17. As a coding agent, I want the share bar on ui-sdk `Meter`, so that a value bar has the right role.
18. As a coding agent, I want each Wrapper to pass `aria-*`, `data-agent-*`, `render`, and `ref` through, so that the later agent spec adds tools with no second pass over each file.
19. As a coding agent, I want one test per Wrapper that proves the pass-through, so that a later edit cannot break it unseen.
20. As a coding agent, I want the Wrappers with no user deleted, so that I do not build on a dead part.
21. As a coding agent, I want `sheet-grip` and `sheet-bleed` on `data-name`, so that ui-sdk owns each `data-slot` and no name clashes.
22. As a reader of the site, I want each page to look the same after the move, so that nothing I know moves.
23. As a reader of the site, I want each open state to look the same, the menu sheet, the grade popover, a second tab, and an open disclosure, so that the move changes no interaction I see.
24. As a reader on a phone, I want the menu sheet, the team sheet, and the Announcement to open, drag, and close as before, so that the beta bump breaks no sheet.
25. As a reader on a keyboard, I want arrow keys to move between tabs and chips, so that a chip row is one Tab stop.
26. As a reader on a screen reader, I want each tab, toggle, radio, checkbox, and disclosure to carry its role and state from ui-sdk, so that each one reads right.
27. As a reader on a screen reader, I want an avatar beside a manager name to stay silent, so that the name does not read twice.
28. As a reader on a screen reader, I want an avatar with no name beside it to carry the name, so that I know whose picture it is.
29. As a reader who uses find-in-page, I want text inside a closed Open card to open the card, so that search still works.
30. As a reader with reduced motion, I want the parts to open with no motion, so that the move keeps the reduced-motion rule.
31. As a manager on the front door, I want the passphrase field to look the same, so that the move adds no show toggle I did not ask for.
32. As a manager on the front door, I want the hover hints on the bye grid and the answers to stay native, so that a tap does not hide them behind a tooltip that never opens.
33. As a manager in the analyzer, I want the trade-block toggles to show visible text, so that the later agent can name each one.
34. As a manager in the analyzer, I want the side tabs and the player sheet tabs to work as before, so that a trade build does not change.
35. As a manager in the sim, I want the step bar to slide as before, so that the stage feels the same.
36. As a manager in the Tour, I want the Tour to stay closed to agents, so that an agent does not press through my first visit.
37. As the commissioner, I want one PR with a pixel diff of each route, so that I approve the move from evidence, not from a promise.
38. As the commissioner, I want the beta bump as its own ticket, so that a Drawer break shows up alone.
39. As the commissioner, I want the move to add no paid service and no new dependency other than the bump, so that the project costs the same.
40. As the agent of the later agent spec, I want each part to be a mounted ui-sdk part with an accessible name, so that `createAgent` finds it with no registration.
41. As the Judge, I want each acceptance test to have a command that I can run, so that I give PASS or FAIL from output.

## Implementation Decisions

### The version and the layer

- `@ui-sdk/react` and `@ui-sdk/core` move from `0.1.0-beta.2` to `0.1.0-beta.24`, each pinned at one exact version, with no caret. Decision 01 found no type break.
- The global stylesheet replaces its bare `@layer ui-sdk;` with an import of `@ui-sdk/core/layer.css`.
- The bump is its own ticket, with no part move in it. The risk is the Drawer behavior under `sheet`: the exit state, the swipe close, the iOS dim, and the backdrop inset. The `scroll-area` viewport with no scroll is no longer a Tab stop.
- The segmented control does not set `data-visible`. The spec adds it only if the pixel diff shows a slide on the first paint.
- Before each later bump, read each release note of `vercel-labs/ui`, because the notes mark many behavior changes as "Patch".

### The Wrappers

Each part has one Wrapper (ADR 0035). Each Wrapper is the only file that imports its ui-sdk part. Each Wrapper spreads its props, so `aria-*`, `data-agent-*`, `render`, and `ref` reach the part. No Wrapper gets a new prop for agents (decision 03).

| Wrapper | Today | After |
| --- | --- | --- |
| `button` | Base UI | ui-sdk `Button`. It takes a `pending` prop, and `pending-button` merges into it and goes. cva keeps the default variant for the 4 default buttons of the analyzer form. The `ghost` and `outline` variants go with `dialog`. |
| `input` | Base UI | ui-sdk `Input`. Password fields use it with `type="password"`, not `PasswordInput`. |
| `label` | plain `<label>` | ui-sdk `Label`. |
| `popover` | Base UI | ui-sdk `Popover`. The scale and fade of the grade popover move from `framer-motion` to `data-starting-style` and `data-ending-style`. |
| `select` | Base UI, no user | Deleted. |
| `dialog` | Base UI, no user | Deleted. The lint names `Sheet` for a raw `<dialog>`. |
| `tabs` | none | New, on ui-sdk `Tabs` with `TabsIndicator`. |
| `radio` | none | New, on ui-sdk `Radio` and `RadioGroup`. |
| `checkbox` | none | New, on ui-sdk `Checkbox` and `CheckboxGroup`. |
| `field` | none | New, on ui-sdk `Field`, for the 3 forms with a label and an error. |
| `avatar` | the league `Avatar` and `Headshot`, each an `<img>` with an `onError` swap | ui-sdk `Avatar`, `AvatarImage`, and `AvatarFallback`. The league parts keep their names and call the Wrapper. |
| `meter` | the share bar with `role="meter"` | ui-sdk `Meter`. |
| `collapsible`, `scroll-area`, `segmented-control`, `sheet`, `stop-card`, `toggle-group` | ui-sdk | No change, other than the bump. |
| `bar-chart` | built from `@ui-sdk/core` | No change. ui-sdk ships no chart. |

- `sheet-grip` and `sheet-bleed` move from `data-slot` to `data-name`, with each test read of them. ui-sdk owns `data-slot`.
- A ui-sdk part keeps its own `data-slot` and ignores one that a Wrapper passes. No test or CSS rule reads a Base UI slot today (decision 02).

### The hand-built spots

| Spots | Part |
| --- | --- |
| Tab sets with a hand-built arrow-key handler: the analyzer side tabs and the player sheet tabs | `Tabs` |
| A chip row that switches a view | `Tabs` |
| A chip row that filters | `ToggleGroup` |
| A row that both switches and filters | `Tabs` |
| The two-option switch of the lineup block | `SegmentedControl` |
| The sim step bar, with its `stage-mark` slide | `SegmentedControl`, whose indicator replaces the `layoutId` slide |
| One toggle: the drift field and the finder toggle | `Toggle` |
| The radio of the team picker and the pick list of the team sheet | `RadioGroup`. The check mark of the pick moves to the `Radio` indicator. |
| The check list of the player sheet | `CheckboxGroup` |
| The raw ask field, the raw search field, and the raw password field | `Input` |
| The passphrase forms and the ask form | `Field` with `Label` and `Input` |
| Each disclosure: a trigger with `aria-expanded` and a panel, 13 spots | `Collapsible`. The Paths panel of the finish list and the fact strip and "More" panel of the suggestions move their open motion from `framer-motion` to `Collapsible`. |
| The Open card | `Collapsible` with `hiddenUntilFound`. The CSS keeps the spring and the blur of ADR 0028. |
| The 4 raw `motion.button` spots | `Button` with a `render` prop that gives the motion element |
| The 3 raw avatar images | `Avatar` |

- Each chip row that leaves `aria-pressed` for `ToggleGroup` or `Tabs` gets roving focus: one Tab stop, then arrow keys.
- Each item or tab shows visible text, because the ui-sdk agent ignores `aria-label` on an item. The trade-block toggles keep visible text.
- An avatar gets `aria-hidden` when the manager name sits next to it. Otherwise it gets a name.
- The Tour stop card carries `data-agent-hidden`, so it stays hidden from agents.
- These stay as they are: the 4 native `title` hints, `bar-fill`, `steps`, the sim stage page keys, the Escape handler of the stop card, the Tour spotlight, and each live region with `role="status"`.
- Toast, Progress, Separator, Timeline, Tooltip, and `PasswordInput` get no site code.

### Motion

- Motion inside a part comes from ui-sdk: an open, a close, an indicator, a check mark, or a press.
- Page motion stays on `framer-motion`: a reveal, a stagger, a list reorder, a count-up, a chart, the Broadcast replay, and content motion inside a sheet. ui-sdk owns the open, the close, and the drag of the sheet.
- 2 files hold only motion inside a part, and 3 hold both kinds. The other 54 `framer-motion` files do not change.

### The lint

`design/no-raw-element` keeps its exemption of the ui folder and of test files. It fails each case below with this message shape: "A raw <{{element}}> skips the wrapper of the ui folder. Use {{wrapper}}."

| Case | The wrapper text |
| --- | --- |
| `<button>` or `motion.button` | `Button` from the ui folder. `variant="plain"` keeps your own classes, and `pending` marks an async action. |
| `<input>` or `motion.input` | `Input` from the ui folder. A choice uses `RadioGroup` or `CheckboxGroup`. |
| `<select>` or `motion.select` | `RadioGroup` for a short list, or `Tabs` to switch a view. |
| `<dialog>` or `motion.dialog` | `Sheet` from the ui folder. |
| An import of `@base-ui/react` | "Base UI left the repo. Use the ui-sdk wrapper of the ui folder." |
| An import of `framer-motion` in the ui folder | "Motion inside a part comes from ui-sdk state attributes. Page motion stays outside the ui folder." |

- The lint grows in the last ticket, because each earlier ticket removes one source of its errors.
- `@base-ui/react` leaves the site app and the design package in the same ticket.

### The ticket order

Decision 05 records this order. It puts the smallest risk first. Each part ticket runs the pixel diff before its merge into the Spec branch.

1. The pixel diff harness. It changes no product code, so each later ticket has its guard from the start.
2. The bump to `0.1.0-beta.24` and `layer.css`, alone.
3. The small Wrappers: `label` and `input` move, `select` and `dialog` go, and `sheet-grip` and `sheet-bleed` move to `data-name`.
4. `popover`, with the motion of the grade popover.
5. `avatar` and `meter`, with the 3 raw avatar images.
6. `button`, with the merge of `pending-button` and the 4 `motion.button` spots.
7. The toggles: the filter chip rows, the two-option switch, the single toggles, and the step bar on `SegmentedControl`.
8. `tabs`: the hand-built tab sets and the chip rows that switch a view.
9. The forms: `radio`, `checkbox`, and `field`, the raw fields, and the check mark of the team sheet.
10. The disclosures, with the motion of the finish list and the suggestions.
11. The Open card.
12. Base UI leaves, and the lint grows.

Decision 01 set the bump as the first ticket. This order puts the harness before it, because the harness moves no part and the bump needs the pixel diff as a guard. The bump stays alone.

## Testing Decisions

A good test checks what a reader or an agent sees: a role, a name, a state, a key press, a pixel. It does not check a class name, a slot name of a library, or the inner tree of a ui-sdk part.

The seams, highest first:

1. **The pixel diff.** This is the main seam, and it is new. One Playwright spec with `toHaveScreenshot` runs against two static exports with `CLIENT=cpc` and the same `BUILD_NOW`. The export of `main` writes the base shots, and the export of the branch is compared against them. The base shots are not committed. Settings from decision 04: reduced motion, `animations: "disabled"`, the caret hidden, a wait for `networkidle` and `document.fonts.ready`, an abort of each request that does not go to localhost, `threshold: 0.1`, and `maxDiffPixels: 0`. Each route gets a full-page shot, except `/`, which gets a viewport shot. Each open state of each moved part gets a viewport shot: the menu sheet, the Past weeks menu, the grade popover, a second tab, an open disclosure, the Open card, the team sheet, and the passphrase sheet. The viewports are 390x660 WebKit, 810x980, 1080x740, and 1280x800. The prototype gave 36 of 36 matches on one commit over 3 runs, and one run takes about 25 s.
2. **The e2e flows that exist.** The menu sheet, the team sheet, the Announcement, the Tour, the front door, the trade block, the grade bar, the manager scene, and the Open card specs prove the behavior after each move. The bump ticket runs the sheet and Announcement specs.
3. **The lint fixtures.** The rule test of `design/no-raw-element` and its fixtures prove each new case and each error text. A fixture exists for each banned element, each `motion.` form, the Base UI import, and the `framer-motion` import in the ui folder.
4. **One unit test per Wrapper.** Each test renders the Wrapper with an `aria-label` and a `data-agent-test` attribute, and checks that both reach the element with the role. The tests of the segmented control, the sheet, and the bar chart are the prior art.
5. **The smoke run.** The `verify` skill drives each flow of the flow list in the running app before the Judge.

The ticket check is `make check-fast`. CI runs the full suite. The pixel diff runs as a `make` target in the site app, before each merge of a part ticket and as evidence for the Judge. It does not run in CI, because its base is `main` at the time of the run.

## Out of Scope

- **Agent tools on the site.** WebMCP tools, `createAgent` with the front-door chat, `registerTools` and its `allow` rule, one agent test per page, and `data-review-loc` get their own spec after this one merges. They need the Wrappers first and add a public surface.
- **Marks on the 5 paid call sites.** The agent spec picks the kind of mark. Actions behind the passphrase stay closed to agents, because they call paid models.
- **The 37 raw `<a>` links.** Their move to `Button render={<a />}` waits for the agent spec.
- **A redesign.** The look stays the same so a pixel diff can prove the move.
- **Page and scroll motion on `framer-motion`.** A full move doubles the spec and puts the scrolltide parts at risk (ADR 0028).
- **Tooltip, Toast, Progress, Separator, Timeline, and `PasswordInput`.** The site has no code that fits them, or the look would change.
- **The egg hunt.** The branch `eggs-removal` removed it before this spec. The egg spots of the inventory of decision 02 drop.

## Further Notes

- The inventory with each spot by file and line is in `decisions/02-research-part-inventory.notes.md`. The ticket writer reads it, and drops each egg row.
- The beta.24 changes are in `decisions/01-research-beta-24-changes.notes.md`. The agent needs of each part are in `decisions/03-research-agent-ready-wrappers.notes.md`.
- The agent API of ui-sdk is experimental and changed in most betas. WebMCP runs in no Safari. Both are risks for the later agent spec, not for this one.
- A fresh worktree needs `pnpm install` before its first commit, or the hook fails.
- The `ui-sdk` skill covers each ui-sdk part. Each UI ticket uses the design bar skills.
